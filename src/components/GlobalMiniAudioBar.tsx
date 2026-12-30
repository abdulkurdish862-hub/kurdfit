import { motion, AnimatePresence } from "framer-motion";
import { Headphones, Pause, Play, Repeat, X } from "lucide-react";
import { useGlobalAudio } from "../contexts/AudioPlayerContext";
import type { AppLanguage } from "../types/kurdFit";

function formatSec(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function GlobalMiniAudioBar({ language }: { language: AppLanguage }) {
  const audio = useGlobalAudio();
  const labelPlaying =
    language === "en" ? "Now playing" : language === "ar" ? "يعمل الآن" : "ئێستا لێ دەدرێت";

  return (
    <AnimatePresence>
      {audio.trackUrl && (
        <motion.div
          initial={{ height: 0, opacity: 0, y: -12 }}
          animate={{ height: "auto", opacity: 1, y: 0 }}
          exit={{ height: 0, opacity: 0, y: -12 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="relative z-40 overflow-hidden bg-gradient-to-r from-[#0B0D0C]/95 via-[#132919]/95 to-[#0B0D0C]/95 text-white border-b border-[#6CE52B]/40 backdrop-blur-2xl"
        >
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2 text-xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#6CE52B]/20 text-[#6CE52B] ${
                  audio.isPlaying ? "animate-pulse" : ""
                }`}
              >
                <Headphones className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <p className="truncate font-bold max-w-[200px] sm:max-w-[340px]">
                  {audio.trackName || labelPlaying}
                </p>
                <p className="font-mono text-[10px] text-[#6CE52B] tabular-nums" dir="ltr">
                  {formatSec(audio.currentTime)} / {formatSec(audio.duration)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <input
                type="range"
                min={0}
                max={Math.max(1, audio.duration)}
                step={0.5}
                value={audio.currentTime}
                onChange={(e) => audio.seek(Number(e.target.value))}
                aria-label="Seek audio"
                className="hidden sm:block w-28 accent-[#6CE52B] cursor-pointer"
              />
              <button
                type="button"
                onClick={() => audio.setLoopEnabled(!audio.loopEnabled)}
                aria-label="Toggle loop"
                className={`rounded-full p-1.5 transition cursor-pointer ${
                  audio.loopEnabled
                    ? "bg-[#6CE52B]/25 text-[#6CE52B]"
                    : "bg-white/10 text-white/60"
                }`}
              >
                <Repeat className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => void audio.togglePlay()}
                aria-label={audio.isPlaying ? "Pause" : "Play"}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#6CE52B] text-[#0B0D0C] hover:scale-105 transition cursor-pointer"
              >
                {audio.isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={audio.stopAndClear}
                aria-label="Stop and close audio bar"
                className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white/75 hover:bg-rose-500 hover:text-white transition cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
