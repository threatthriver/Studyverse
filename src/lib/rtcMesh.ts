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
 * rooms/{roomId}/signals.
 *
 * Every connection carries three fixed channels, created once by the side
 * with the smaller uid (the "initiator") in this order:
 *   0 = microphone, 1 = camera, 2 = screen share.
 * Turning a device on or off only swaps the track with replaceTrack(), so no
 * renegotiation is ever needed. Whether a channel is live is published in the
 * room presence entry (cam / mic / screen flags), not inferred from the track.
 *
 * Signalling is non-trickle: each side waits for ICE gathering to finish and
 * sends one offer or answer document. Each client tags itself with a random
 * session id so a reload or a second tab replaces the old connection.
 */

export type MediaSlot = 'mic' | 'cam' | 'screen';
const SLOTS: MediaSlot[] = ['mic', 'cam', 'screen'];
const STALE_SIGNAL_MS = 120_000;
/** Re-offer if the other side has not answered within this time. */
const ANSWER_TIMEOUT_MS = 15_000;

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

interface Peer {
  pc: RTCPeerConnection;
  remoteSession: string;
  initiator: boolean;
  media: RemoteMedia;
  retryTimer?: number;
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
  }

  /** Update what this user is sending. Pass null to stop a channel. */
  setLocalTrack(slot: MediaSlot, track: MediaStreamTrack | null) {
    this.local[slot] = track;
    for (const peer of this.peers.values()) {
      const sender = this.senderFor(peer.pc, slot);
      sender?.replaceTrack(track).catch(() => {});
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
    for (const uid of [...this.peers.keys()]) this.closePeer(uid);
    // Remove offers/answers nobody consumed.
    for (const id of this.sentSignalIds) {
      deleteDoc(doc(this.db, 'rooms', this.roomId, 'signals', id)).catch(() => {});
    }
    this.sentSignalIds.clear();
  }

  // ---------------------------------------------------------------------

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
    };
    pc.ontrack = (e) => {
      const idx = pc.getTransceivers().indexOf(e.transceiver);
      const slot = SLOTS[idx];
      if (!slot) return;
      peer.media = { ...peer.media, [slot]: new MediaStream([e.track]) };
      this.onRemoteChange(uid, peer.media);
    };
    const scheduleRetry = (delayMs: number) => {
      if (!peer.initiator || this.disposed) return;
      window.clearTimeout(peer.retryTimer);
      peer.retryTimer = window.setTimeout(() => {
        if (this.peers.get(uid) !== peer || this.disposed) return;
        this.closePeer(uid);
        this.startAsInitiator({ uid, session: remoteSession }).catch(() => {});
      }, delayMs);
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed') scheduleRetry(2000);
    };
    pc.oniceconnectionstatechange = () => {
      if (pc.iceConnectionState === 'failed') scheduleRetry(2000);
    };
    this.peers.set(uid, peer);
    return peer;
  }

  private closePeer(uid: string) {
    const peer = this.peers.get(uid);
    if (!peer) return;
    window.clearTimeout(peer.retryTimer);
    peer.pc.ontrack = null;
    peer.pc.onconnectionstatechange = null;
    peer.pc.oniceconnectionstatechange = null;
    peer.pc.close();
    this.peers.delete(uid);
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
