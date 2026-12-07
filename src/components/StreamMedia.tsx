import { useEffect, useRef, useState } from 'react';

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
  const [hasFrame, setHasFrame] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    setHasFrame(false);
    if (el.srcObject !== stream) el.srcObject = stream;
    const checkFrame = () => {
      if (el.videoWidth > 0) setHasFrame(true);
    };
    const play = () => {
      el.play().catch(() => {});
      checkFrame();
    };
    play();
    el.addEventListener('loadeddata', checkFrame);
    el.addEventListener('canplay', checkFrame);
    el.addEventListener('playing', checkFrame);
    el.addEventListener('resize', checkFrame);
    const tracks = stream.getTracks();
    tracks.forEach((t) => t.addEventListener('unmute', play));
    return () => {
      el.removeEventListener('loadeddata', checkFrame);
      el.removeEventListener('canplay', checkFrame);
      el.removeEventListener('playing', checkFrame);
      el.removeEventListener('resize', checkFrame);
      tracks.forEach((t) => t.removeEventListener('unmute', play));
    };
  }, [stream]);
  return (
    <video
      ref={ref}
      autoPlay
      playsInline
      muted={muted}
      className={`${className} ${mirror ? 'scale-x-[-1]' : ''} ${hasFrame ? 'opacity-100' : 'opacity-0'} transition-opacity`}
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
