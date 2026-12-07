/**
 * Native browser background timer utilities:
 * - Dedicated Web Worker ticker (resists main-thread background tab throttling)
 * - visibilitychange + window focus listeners for instant resync
 * - Web Audio completion chime & native Notification API
 */

export function createBackgroundTicker(onTick: () => void): () => void {
  let worker: Worker | null = null;
  let workerUrl: string | null = null;
  let fallbackId: number | null = null;

  const handleVisibilityOrFocus = () => {
    onTick();
  };

  document.addEventListener('visibilitychange', handleVisibilityOrFocus);
  window.addEventListener('focus', handleVisibilityOrFocus);

  try {
    const workerCode = `
      let timerId = null;
      self.onmessage = function(e) {
        if (e.data === 'start') {
          if (timerId !== null) clearInterval(timerId);
          timerId = setInterval(() => self.postMessage('tick'), 500);
        } else if (e.data === 'stop') {
          if (timerId !== null) clearInterval(timerId);
          timerId = null;
        }
      };
    `;
    const blob = new Blob([workerCode], { type: 'application/javascript' });
    workerUrl = URL.createObjectURL(blob);
    worker = new Worker(workerUrl);
    worker.onmessage = () => onTick();
    worker.postMessage('start');
  } catch {
    fallbackId = window.setInterval(onTick, 500);
  }

  return () => {
    document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    window.removeEventListener('focus', handleVisibilityOrFocus);
    if (worker) {
      worker.postMessage('stop');
      worker.terminate();
    }
    if (workerUrl) {
      URL.revokeObjectURL(workerUrl);
    }
    if (fallbackId !== null) {
      window.clearInterval(fallbackId);
    }
  };
}

export function requestTimerNotificationPermission(): void {
  if (typeof Notification === 'undefined') return;
  if (Notification.permission === 'default') {
    Notification.requestPermission().catch(() => {});
  }
}

export function notifyTimerComplete(title: string, body: string): void {
  if (typeof Notification === 'undefined') return;
  if (Notification.permission === 'granted') {
    try {
      new Notification(title, { body });
    } catch {
      // ignore notification errors in restricted contexts
    }
  }
}

export function playTimerChime(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.18, now + idx * 0.14 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.5);
    });
    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 1500);
  } catch {
    // ignore audio context failures
  }
}

export function computeContinuousTimerState(params: {
  timerRunning?: boolean;
  timerPhase?: 'focus' | 'break';
  timerRemainingSec?: number;
  timerUpdatedAt?: string;
  workMinutes: number;
  breakMinutes: number;
}): { running: boolean; phase: 'focus' | 'break'; remainingSec: number } {
  const focusSec = Math.max(60, (params.workMinutes || 50) * 60);
  const breakSec = Math.max(60, (params.breakMinutes || 10) * 60);
  const startPhase: 'focus' | 'break' = params.timerPhase ?? 'focus';
  const baseRem =
    typeof params.timerRemainingSec === 'number'
      ? Math.max(0, params.timerRemainingSec)
      : startPhase === 'focus'
        ? focusSec
        : breakSec;

  if (!params.timerRunning || !params.timerUpdatedAt) {
    return { running: Boolean(params.timerRunning), phase: startPhase, remainingSec: baseRem };
  }

  const updatedMs = Date.parse(params.timerUpdatedAt);
  if (Number.isNaN(updatedMs)) {
    return { running: true, phase: startPhase, remainingSec: baseRem };
  }

  const elapsed = Math.max(0, Math.floor((Date.now() - updatedMs) / 1000));
  if (elapsed < baseRem) {
    return { running: true, phase: startPhase, remainingSec: Math.max(1, baseRem - elapsed) };
  }

  const extra = elapsed - baseRem;
  const remInCycle = extra % (focusSec + breakSec);

  if (startPhase === 'focus') {
    if (remInCycle < breakSec) {
      return { running: true, phase: 'break', remainingSec: Math.max(1, breakSec - remInCycle) };
    }
    return {
      running: true,
      phase: 'focus',
      remainingSec: Math.max(1, focusSec - (remInCycle - breakSec)),
    };
  }

  if (remInCycle < focusSec) {
    return { running: true, phase: 'focus', remainingSec: Math.max(1, focusSec - remInCycle) };
  }
  return {
    running: true,
    phase: 'break',
    remainingSec: Math.max(1, breakSec - (remInCycle - focusSec)),
  };
}
