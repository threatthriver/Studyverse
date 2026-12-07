import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  Firestore,
  onSnapshot,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';

/**
 * Peer-to-peer media for a study room: one RTCPeerConnection per pair of
 * online members (a full mesh), signalled through Firestore at
 * rooms/{roomId}/signals (and optionally via a Render WebSocket server when
 * VITE_RTC_WS_URL is set).
 *
 * Every connection carries three fixed channels, created once by the side
 * with the smaller uid (the "initiator") in this order:
 *   0 = microphone, 1 = camera, 2 = screen share.
 * Turning a device on or off only swaps the track with replaceTrack(), so no
 * renegotiation is ever needed. Whether a channel is live is published in the
 * room presence entry (cam / mic / screen flags), not inferred from the track.
 *
 * When two users are on different networks and P2P ICE does not connect within
 * RELAY_FALLBACK_MS, camera/screen frames automatically fall back to the
 * WebSocket relay on the Render backend so video still works without TURN.
 */

export type MediaSlot = 'mic' | 'cam' | 'screen';
const SLOTS: MediaSlot[] = ['mic', 'cam', 'screen'];
const STALE_SIGNAL_MS = 120_000;
/** Re-offer if the other side has not answered within this time. */
const ANSWER_TIMEOUT_MS = 15_000;
/** Switch to WebSocket media relay if P2P ICE has not connected by this time. */
const RELAY_FALLBACK_MS = 5_000;
const RELAY_INTERVAL_MS = 80; // ~12 fps

export interface RemoteMedia {
  mic: MediaStream | null;
  cam: MediaStream | null;
  screen: MediaStream | null;
}

export interface MeshPeerInfo {
  uid: string;
  session: string;
}

type LocalTracks = Record<MediaSlot, MediaStreamTrack | null>;

interface RelayReceiver {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D | null;
  stream: MediaStream;
  img: HTMLImageElement;
}

interface Peer {
  pc: RTCPeerConnection;
  remoteSession: string;
  initiator: boolean;
  media: RemoteMedia;
  p2pConnected: boolean;
  usingRelay: boolean;
  retryTimer?: number;
  relayTimer?: number;
  relayReceivers: Partial<Record<'cam' | 'screen', RelayReceiver>>;
}

interface SignalDoc {
  createdAt?: { toMillis: () => number } | null;
  from: string;
  to: string;
  fromSession: string;
  toSession: string;
  type: 'offer' | 'answer';
  sdp: string;
}

interface RelaySenderSlot {
  trackId: string;
  video: HTMLVideoElement;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D | null;
}

function iceServers(): RTCIceServer[] {
  const servers: RTCIceServer[] = [
    { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
  ];
  const env = import.meta.env;
  // Optional TURN relay for strict NATs / corporate networks.
  if (env.VITE_TURN_URL) {
    servers.push({
      urls: String(env.VITE_TURN_URL).split(',').map((u) => u.trim()),
      username: env.VITE_TURN_USERNAME,
      credential: env.VITE_TURN_CREDENTIAL,
    });
  }
  return servers;
}

function waitForIceGathering(pc: RTCPeerConnection, timeoutMs = 3000): Promise<void> {
  if (pc.iceGatheringState === 'complete') return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => {
      pc.removeEventListener('icegatheringstatechange', check);
      window.clearTimeout(timer);
      resolve();
    };
    const check = () => {
      if (pc.iceGatheringState === 'complete') done();
    };
    const timer = window.setTimeout(done, timeoutMs);
    pc.addEventListener('icegatheringstatechange', check);
  });
}

export function newMeshSession(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

export class RoomMesh {
  private peers = new Map<string, Peer>();
  private local: LocalTracks = { mic: null, cam: null, screen: null };
  private sentSignalIds = new Set<string>();
  private unsubSignals: () => void;
  private disposed = false;

  // Optional Render WebSocket backend for fast signalling + NAT media relay fallback
  private wsUrl: string = (import.meta.env.VITE_RTC_WS_URL as string | undefined)?.trim() || '';
  private ws: WebSocket | null = null;
  private wsPingTimer?: number;
  private wsReconnectTimer?: number;
  private relaySendTimer?: number;
  private relaySenders: Partial<Record<'cam' | 'screen', RelaySenderSlot>> = {};

  constructor(
    private db: Firestore,
    private roomId: string,
    private myUid: string,
    private mySession: string,
    private onRemoteChange: (uid: string, media: RemoteMedia | null) => void,
  ) {
    const q = query(
      collection(this.db, 'rooms', this.roomId, 'signals'),
      where('to', '==', this.myUid),
    );
    this.unsubSignals = onSnapshot(
      q,
      (snap) => {
        for (const change of snap.docChanges()) {
          if (change.type !== 'added') continue;
          const data = change.doc.data() as SignalDoc;
          if (data.toSession !== this.mySession) {
            // Another tab of this user may own it; only sweep clearly dead ones.
            const at = data.createdAt?.toMillis?.();
            if (at && Date.now() - at > STALE_SIGNAL_MS) deleteDoc(change.doc.ref).catch(() => {});
            continue;
          }
          deleteDoc(change.doc.ref).catch(() => {});
          this.handleSignal(data).catch((err) => console.error('[rtcMesh] handleSignal failed', err));
        }
      },
      (err) => {
        console.error('[rtcMesh] signals snapshot error', err);
      },
    );

    if (this.wsUrl) {
      this.connectWs();
    }
  }

  /** Update what this user is sending. Pass null to stop a channel. */
  setLocalTrack(slot: MediaSlot, track: MediaStreamTrack | null) {
    this.local[slot] = track;
    for (const peer of this.peers.values()) {
      const sender = this.senderFor(peer.pc, slot);
      sender?.replaceTrack(track).catch(() => {});
    }
    if (slot === 'cam' || slot === 'screen') {
      if (!track) this.cleanupRelaySender(slot);
      this.syncRelayLoop();
    }
  }

  /** Reconcile connections with the room's current online members. */
  syncPeers(online: MeshPeerInfo[]) {
    if (this.disposed) return;
    const wanted = new Map(online.filter((p) => p.uid !== this.myUid).map((p) => [p.uid, p]));
    for (const [uid, peer] of this.peers) {
      const info = wanted.get(uid);
      if (!info || info.session !== peer.remoteSession) this.closePeer(uid);
    }
    for (const info of wanted.values()) {
      if (this.peers.has(info.uid)) continue;
      // Exactly one side of each pair makes the offer.
      if (this.myUid < info.uid) this.startAsInitiator(info).catch(() => {});
    }
  }

  dispose() {
    this.disposed = true;
    this.unsubSignals();
    window.clearInterval(this.wsPingTimer);
    window.clearTimeout(this.wsReconnectTimer);
    window.clearInterval(this.relaySendTimer);
    this.cleanupRelaySender('cam');
    this.cleanupRelaySender('screen');
    if (this.ws) {
      this.ws.onopen = null;
      this.ws.onmessage = null;
      this.ws.onclose = null;
      this.ws.onerror = null;
      this.ws.close();
      this.ws = null;
    }
    for (const uid of [...this.peers.keys()]) this.closePeer(uid);
    // Remove offers/answers nobody consumed.
    for (const id of this.sentSignalIds) {
      deleteDoc(doc(this.db, 'rooms', this.roomId, 'signals', id)).catch(() => {});
    }
    this.sentSignalIds.clear();
  }

  // ---------------------------------------------------------------------

  private connectWs() {
    if (this.disposed || !this.wsUrl) return;
    try {
      const ws = new WebSocket(this.wsUrl);
      this.ws = ws;
      ws.onopen = () => {
        if (this.disposed) return;
        ws.send(
          JSON.stringify({
            type: 'join',
            roomId: this.roomId,
            uid: this.myUid,
            session: this.mySession,
          }),
        );
        window.clearInterval(this.wsPingTimer);
        this.wsPingTimer = window.setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'ping' }));
          }
        }, 20_000);
      };
      ws.onmessage = (ev) => {
        if (this.disposed) return;
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(String(ev.data));
        } catch {
          return;
        }
        if (msg.type === 'signal' && msg.toSession === this.mySession) {
          const s: SignalDoc = {
            from: String(msg.from),
            to: String(msg.to),
            fromSession: String(msg.fromSession),
            toSession: String(msg.toSession),
            type: msg.signalType === 'answer' ? 'answer' : 'offer',
            sdp: String(msg.sdp),
          };
          this.handleSignal(s).catch((err) => console.error('[rtcMesh] ws handleSignal failed', err));
        } else if (
          msg.type === 'frame' &&
          (msg.slot === 'cam' || msg.slot === 'screen') &&
          typeof msg.data === 'string'
        ) {
          this.handleRelayFrame(String(msg.from), msg.slot, msg.data);
        }
      };
      ws.onclose = () => {
        window.clearInterval(this.wsPingTimer);
        if (this.ws === ws) this.ws = null;
        if (!this.disposed) {
          window.clearTimeout(this.wsReconnectTimer);
          this.wsReconnectTimer = window.setTimeout(() => this.connectWs(), 2000);
        }
      };
      ws.onerror = () => {
        // onclose handles reconnect
      };
    } catch {
      // ignore invalid WS URL
    }
  }

  private handleRelayFrame(fromUid: string, slot: 'cam' | 'screen', dataUrl: string) {
    const peer = this.peers.get(fromUid);
    if (!peer || peer.p2pConnected) return;
    let rec = peer.relayReceivers[slot];
    if (!rec) {
      const canvas = document.createElement('canvas');
      canvas.width = slot === 'screen' ? 640 : 320;
      canvas.height = slot === 'screen' ? 360 : 240;
      const ctx = canvas.getContext('2d');
      const stream = canvas.captureStream(15);
      const img = new Image();
      rec = { canvas, ctx, stream, img };
      peer.relayReceivers[slot] = rec;
      peer.media = { ...peer.media, [slot]: stream };
      this.onRemoteChange(fromUid, peer.media);
    }
    const target = rec;
    const img = new Image();
    img.onload = () => {
      if (this.peers.get(fromUid) !== peer || peer.p2pConnected) return;
      if (
        img.width > 0 &&
        img.height > 0 &&
        (target.canvas.width !== img.width || target.canvas.height !== img.height)
      ) {
        target.canvas.width = img.width;
        target.canvas.height = img.height;
      }
      target.ctx?.drawImage(img, 0, 0, target.canvas.width, target.canvas.height);
    };
    img.src = dataUrl;
  }

  private cleanupRelaySender(slot: 'cam' | 'screen') {
    const s = this.relaySenders[slot];
    if (!s) return;
    s.video.srcObject = null;
    delete this.relaySenders[slot];
  }

  private syncRelayLoop() {
    const needsRelay =
      Boolean(this.wsUrl) &&
      !this.disposed &&
      [...this.peers.values()].some((p) => p.usingRelay) &&
      (Boolean(this.local.cam) || Boolean(this.local.screen));

    if (!needsRelay) {
      if (this.relaySendTimer) {
        window.clearInterval(this.relaySendTimer);
        this.relaySendTimer = undefined;
      }
      return;
    }

    if (this.relaySendTimer) return;
    this.relaySendTimer = window.setInterval(() => {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
      // Avoid queueing stale frames if the upload link is congested.
      if (this.ws.bufferedAmount > 128_000) return;
      const relayPeers = [...this.peers.entries()].filter(([, p]) => p.usingRelay && !p.p2pConnected);
      if (relayPeers.length === 0) return;

      for (const slot of ['cam', 'screen'] as const) {
        const track = this.local[slot];
        if (!track || track.readyState !== 'live') {
          this.cleanupRelaySender(slot);
          continue;
        }
        let sender = this.relaySenders[slot];
        if (!sender || sender.trackId !== track.id) {
          this.cleanupRelaySender(slot);
          const video = document.createElement('video');
          video.muted = true;
          video.playsInline = true;
          video.srcObject = new MediaStream([track]);
          video.play().catch(() => {});
          const canvas = document.createElement('canvas');
          sender = { trackId: track.id, video, canvas, ctx: canvas.getContext('2d') };
          this.relaySenders[slot] = sender;
        }
        if (sender.video.videoWidth === 0 || sender.video.videoHeight === 0) continue;
        const maxW = slot === 'screen' ? 640 : 320;
        const scale = Math.min(1, maxW / sender.video.videoWidth);
        const w = Math.max(1, Math.round(sender.video.videoWidth * scale));
        const h = Math.max(1, Math.round(sender.video.videoHeight * scale));
        if (sender.canvas.width !== w || sender.canvas.height !== h) {
          sender.canvas.width = w;
          sender.canvas.height = h;
        }
        sender.ctx?.drawImage(sender.video, 0, 0, w, h);
        const data = sender.canvas.toDataURL('image/jpeg', 0.6);
        for (const [uid, p] of relayPeers) {
          this.ws.send(
            JSON.stringify({
              type: 'frame',
              to: uid,
              toSession: p.remoteSession,
              slot,
              data,
            }),
          );
        }
      }
    }, RELAY_INTERVAL_MS);
  }

  private senderFor(pc: RTCPeerConnection, slot: MediaSlot): RTCRtpSender | null {
    const t = pc.getTransceivers()[SLOTS.indexOf(slot)];
    return t ? t.sender : null;
  }

  private createPeer(uid: string, remoteSession: string, initiator: boolean): Peer {
    const pc = new RTCPeerConnection({ iceServers: iceServers() });
    const peer: Peer = {
      pc,
      remoteSession,
      initiator,
      media: { mic: null, cam: null, screen: null },
      p2pConnected: false,
      usingRelay: false,
      relayReceivers: {},
    };
    pc.ontrack = (e) => {
      const idx = pc.getTransceivers().indexOf(e.transceiver);
      const slot = SLOTS[idx];
      if (!slot) return;
      if (peer.usingRelay && (slot === 'cam' || slot === 'screen') && peer.relayReceivers[slot]) {
        return;
      }
      peer.media = { ...peer.media, [slot]: new MediaStream([e.track]) };
      this.onRemoteChange(uid, peer.media);
    };
    const enableRelayFallback = () => {
      if (this.disposed || this.peers.get(uid) !== peer || peer.p2pConnected) return;
      if (this.wsUrl && !peer.usingRelay) {
        peer.usingRelay = true;
        this.syncRelayLoop();
      }
    };
    if (this.wsUrl) {
      peer.relayTimer = window.setTimeout(enableRelayFallback, RELAY_FALLBACK_MS);
    }
    const onConnected = () => {
      peer.p2pConnected = true;
      peer.usingRelay = false;
      window.clearTimeout(peer.relayTimer);
      this.syncRelayLoop();
    };
    const scheduleRetry = (delayMs: number) => {
      enableRelayFallback();
      // Once the WebSocket relay is active for this peer, keep it stable instead
      // of tearing down the peer and recreating it in a loop.
      if (peer.usingRelay || !peer.initiator || this.disposed) return;
      window.clearTimeout(peer.retryTimer);
      peer.retryTimer = window.setTimeout(() => {
        if (this.peers.get(uid) !== peer || peer.usingRelay || this.disposed) return;
        this.closePeer(uid);
        this.startAsInitiator({ uid, session: remoteSession }).catch(() => {});
      }, delayMs);
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') onConnected();
      else if (pc.connectionState === 'failed') scheduleRetry(2000);
    };
    pc.oniceconnectionstatechange = () => {
      if (pc.iceConnectionState === 'connected' || pc.iceConnectionState === 'completed') onConnected();
      else if (pc.iceConnectionState === 'failed') scheduleRetry(2000);
    };
    this.peers.set(uid, peer);
    return peer;
  }

  private closePeer(uid: string) {
    const peer = this.peers.get(uid);
    if (!peer) return;
    window.clearTimeout(peer.retryTimer);
    window.clearTimeout(peer.relayTimer);
    for (const rec of Object.values(peer.relayReceivers)) {
      rec?.stream.getTracks().forEach((t) => t.stop());
    }
    peer.pc.ontrack = null;
    peer.pc.onconnectionstatechange = null;
    peer.pc.oniceconnectionstatechange = null;
    peer.pc.close();
    this.peers.delete(uid);
    this.syncRelayLoop();
    this.onRemoteChange(uid, null);
  }

  private async startAsInitiator(info: MeshPeerInfo) {
    const peer = this.createPeer(info.uid, info.session, true);
    const { pc } = peer;
    try {
      for (const slot of SLOTS) {
        const kind = slot === 'mic' ? 'audio' : 'video';
        const t = pc.addTransceiver(kind, { direction: 'sendrecv' });
        const track = this.local[slot];
        if (track) await t.sender.replaceTrack(track);
      }
      await pc.setLocalDescription(await pc.createOffer());
      await waitForIceGathering(pc);
      if (this.peers.get(info.uid) !== peer || !pc.localDescription) return;
      await this.send(info.uid, info.session, 'offer', pc.localDescription.sdp);
      peer.retryTimer = window.setTimeout(() => {
        if (this.disposed || this.peers.get(info.uid) !== peer) return;
        if (pc.signalingState === 'have-local-offer') {
          this.closePeer(info.uid);
          this.startAsInitiator(info).catch(() => {});
        }
      }, ANSWER_TIMEOUT_MS);
    } catch (err) {
      console.error('[rtcMesh] startAsInitiator failed', err);
      if (this.disposed || this.peers.get(info.uid) !== peer) return;
      // Retry if signalling failed transiently (e.g. membership write still in flight).
      peer.retryTimer = window.setTimeout(() => {
        if (this.disposed || this.peers.get(info.uid) !== peer) return;
        this.closePeer(info.uid);
        this.startAsInitiator(info).catch(() => {});
      }, 2000);
    }
  }

  private async handleSignal(s: SignalDoc) {
    if (this.disposed) return;
    if (s.type === 'offer') {
      // A fresh offer always replaces whatever connection we had with them.
      this.closePeer(s.from);
      const peer = this.createPeer(s.from, s.fromSession, false);
      const { pc } = peer;
      try {
        await pc.setRemoteDescription({ type: 'offer', sdp: s.sdp });
        const transceivers = pc.getTransceivers();
        for (let i = 0; i < SLOTS.length && i < transceivers.length; i++) {
          transceivers[i].direction = 'sendrecv';
          const track = this.local[SLOTS[i]];
          if (track) await transceivers[i].sender.replaceTrack(track);
        }
        await pc.setLocalDescription(await pc.createAnswer());
        await waitForIceGathering(pc);
        if (this.peers.get(s.from) !== peer || !pc.localDescription) return;
        await this.send(s.from, s.fromSession, 'answer', pc.localDescription.sdp);
      } catch (err) {
        console.error('[rtcMesh] handleSignal offer failed', err);
        if (this.peers.get(s.from) === peer) this.closePeer(s.from);
      }
      return;
    }
    const peer = this.peers.get(s.from);
    if (!peer || !peer.initiator || peer.remoteSession !== s.fromSession) return;
    if (peer.pc.signalingState !== 'have-local-offer') return;
    window.clearTimeout(peer.retryTimer);
    await peer.pc.setRemoteDescription({ type: 'answer', sdp: s.sdp });
  }

  private async send(to: string, toSession: string, type: 'offer' | 'answer', sdp: string) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(
        JSON.stringify({
          type: 'signal',
          to,
          toSession,
          signalType: type,
          sdp,
        }),
      );
      return;
    }
    const ref = await addDoc(collection(this.db, 'rooms', this.roomId, 'signals'), {
      from: this.myUid,
      to,
      fromSession: this.mySession,
      toSession,
      type,
      sdp,
      createdAt: serverTimestamp(),
    });
    this.sentSignalIds.add(ref.id);
  }
}
