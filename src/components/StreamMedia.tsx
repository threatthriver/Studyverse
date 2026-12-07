import { useEffect, useRef } from 'react';

export function StreamVideo({
  stream,
  muted = true,
  mirror = false,
  className = '',
}: {
  stream: MediaStream;
  muted?: boolean;
  mirror?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLVideoElement | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (el.srcObject !== stream) el.srcObject = stream;
    const play = () => {
      el.play().catch(() => {});
    };
    play();
    const tracks = stream.getTracks();
    tracks.forEach((t) => t.addEventListener('unmute', play));
    return () => {
      tracks.forEach((t) => t.removeEventListener('unmute', play));
    };
  }, [stream]);
  return (
    <video
      ref={ref}
      autoPlay
      playsInline
      muted={muted}
      className={`${className} ${mirror ? 'scale-x-[-1]' : ''}`}
    />
  );
}

/** Invisible player for a remote microphone. */
export function StreamAudio({ stream }: { stream: MediaStream }) {
  const ref = useRef<HTMLAudioElement | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (el.srcObject !== stream) el.srcObject = stream;
    const play = () => {
      el.play().catch(() => {});
    };
    play();
    const tracks = stream.getTracks();
    tracks.forEach((t) => t.addEventListener('unmute', play));
    return () => {
      tracks.forEach((t) => t.removeEventListener('unmute', play));
    };
  }, [stream]);
  return <audio ref={ref} autoPlay className="hidden" />;
}
