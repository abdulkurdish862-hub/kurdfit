import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";

interface AudioContextValue {
  trackUrl: string | null;
  trackName: string;
  trackKind: "audio" | "video";
  isPlaying: boolean;
  loopEnabled: boolean;
  volume: number;
  currentTime: number;
  duration: number;
  loadFile: (file: File) => void;
  togglePlay: () => Promise<void>;
  setLoopEnabled: (loop: boolean) => void;
  setVolume: (vol: number) => void;
  seek: (time: number) => void;
  stopAndClear: () => void;
  videoPreviewRef: React.RefObject<HTMLVideoElement | null>;
}

const GlobalAudioContext = createContext<AudioContextValue | null>(null);

export function GlobalAudioProvider({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const videoPreviewRef = useRef<HTMLVideoElement | null>(null);
  const [trackUrl, setTrackUrl] = useState<string | null>(null);
  const [trackName, setTrackName] = useState("");
  const [trackKind, setTrackKind] = useState<"audio" | "video">("audio");
  const [isPlaying, setIsPlaying] = useState(false);
  const [loopEnabled, setLoopEnabledState] = useState(true);
  const [volume, setVolumeState] = useState(0.85);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  // Sync Media Session API so playback keeps working & controllable on mobile lock screen!
  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    if (!trackUrl) {
      navigator.mediaSession.metadata = null;
      return;
    }
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: trackName || "Kurd Fit Audio",
        artist: "Kurd Fit · Background Mode",
        album: "Goggins & Focus Studio",
      });
      navigator.mediaSession.setActionHandler("play", () => {
        void audioRef.current?.play();
      });
      navigator.mediaSession.setActionHandler("pause", () => {
        audioRef.current?.pause();
      });
      navigator.mediaSession.setActionHandler("stop", () => {
        if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current.currentTime = 0;
        }
        setIsPlaying(false);
      });
      navigator.mediaSession.setActionHandler("seekto", (details) => {
        if (audioRef.current && typeof details.seekTime === "number") {
          audioRef.current.currentTime = details.seekTime;
          setCurrentTime(details.seekTime);
        }
      });
    } catch {
      // Ignore MediaSession errors on older browsers
    }
  }, [trackUrl, trackName]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
      audioRef.current.loop = loopEnabled;
    }
  }, [volume, loopEnabled, trackUrl]);

  useEffect(() => {
    return () => {
      if (trackUrl) URL.revokeObjectURL(trackUrl);
    };
  }, [trackUrl]);

  const loadFile = (file: File) => {
    if (trackUrl) URL.revokeObjectURL(trackUrl);
    const nextUrl = URL.createObjectURL(file);
    setTrackUrl(nextUrl);
    setTrackName(file.name);
    setTrackKind(file.type.startsWith("video/") ? "video" : "audio");
    setCurrentTime(0);
    setDuration(0);
    setIsPlaying(false);
    window.setTimeout(() => {
      void audioRef.current
        ?.play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }, 60);
  };

  const togglePlay = async () => {
    const el = audioRef.current;
    if (!el || !trackUrl) return;
    if (el.paused) {
      try {
        await el.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    } else {
      el.pause();
      setIsPlaying(false);
    }
  };

  const setLoopEnabled = (loop: boolean) => {
    setLoopEnabledState(loop);
    if (audioRef.current) audioRef.current.loop = loop;
  };

  const setVolume = (vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    setVolumeState(clamped);
    if (audioRef.current) audioRef.current.volume = clamped;
  };

  const seek = (time: number) => {
    if (!audioRef.current) return;
    audioRef.current.currentTime = Math.max(0, Math.min(duration || time, time));
    setCurrentTime(audioRef.current.currentTime);
  };

  const stopAndClear = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (trackUrl) URL.revokeObjectURL(trackUrl);
    setTrackUrl(null);
    setTrackName("");
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
  };

  return (
    <GlobalAudioContext.Provider
      value={{
        trackUrl,
        trackName,
        trackKind,
        isPlaying,
        loopEnabled,
        volume,
        currentTime,
        duration,
        loadFile,
        togglePlay,
        setLoopEnabled,
        setVolume,
        seek,
        stopAndClear,
        videoPreviewRef,
      }}
    >
      {/* Hidden persistent audio element mounted at root so playback survives ALL route/tab changes */}
      {trackUrl && (
        <audio
          ref={audioRef}
          src={trackUrl}
          loop={loopEnabled}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
          onEnded={() => {
            if (!loopEnabled) setIsPlaying(false);
          }}
          className="hidden"
        />
      )}
      {children}
    </GlobalAudioContext.Provider>
  );
}

export function useGlobalAudio() {
  const ctx = useContext(GlobalAudioContext);
  if (!ctx) throw new Error("useGlobalAudio must be used inside GlobalAudioProvider");
  return ctx;
}
