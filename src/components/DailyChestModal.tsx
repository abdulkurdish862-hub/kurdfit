import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Crown, Gift, ShieldAlert, Sparkles, Timer, X } from "lucide-react";
import {
  BOX_COUNT,
  WINS_FOR_FREE_PRO,
  formatCooldown,
  getCooldownRemainingMs,
  playDailyRewardBox,
} from "../utils/dailyReward";
import { t } from "../utils/i18n";
import { apiFetch } from "../utils/apiClient";
import type { AppLanguage, DailyRewardState, KurdishDialect } from "../types/kurdFit";

interface DailyChestModalProps {
  open: boolean;
  language: AppLanguage;
  dialect?: KurdishDialect;
  accountKey?: string;
  rewardState: DailyRewardState;
  onClose: () => void;
  onRewardUpdate: (
    nextState: DailyRewardState,
    unlockedFreePro: boolean,
    freeProUntilIso: string | null
  ) => void;
}

const getRewardLockStorageKey = (accountKey: string) =>
  `kurd_fit_reward_lock_v1_${(accountKey || "guest").trim().toLowerCase()}`;

export function DailyChestModal({
  open,
  language,
  dialect = "sorani",
  accountKey = "guest",
  rewardState,
  onClose,
  onRewardUpdate,
}: DailyChestModalProps) {
  const [serverOffsetMs, setServerOffsetMs] = useState(0);
  const [effectiveLastPlayedAt, setEffectiveLastPlayedAt] = useState<string | null>(
    rewardState.lastPlayedAt
  );
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [submitting, setSubmitting] = useState(false);
  const [revealed, setRevealed] = useState<{
    chosen: number;
    winning: number;
    won: boolean;
    unlockedFreePro: boolean;
  } | null>(null);

  useEffect(() => {
    if (open) setRevealed(null);
  }, [open]);

  // Sync authoritative world time & server-side lock every time modal opens
  useEffect(() => {
    if (!open) return;

    let localLockedAt: string | null = null;
    try {
      localLockedAt = window.localStorage.getItem(getRewardLockStorageKey(accountKey));
    } catch {
      localLockedAt = null;
    }

    const pickLatestIso = (...candidates: Array<string | null | undefined>): string | null => {
      let best: string | null = null;
      let bestMs = -Infinity;
      for (const c of candidates) {
        if (!c) continue;
        const ms = Date.parse(c);
        if (Number.isFinite(ms) && ms > bestMs) {
          bestMs = ms;
          best = c;
        }
      }
      return best;
    };

    setEffectiveLastPlayedAt(pickLatestIso(rewardState.lastPlayedAt, localLockedAt));

    let cancelled = false;
    void apiFetch(`/api/reward/status?key=${encodeURIComponent(accountKey)}`, {
      language,
      timeoutMs: 10_000,
      maxRetries: 1,
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        if (typeof data.serverNowMs === "number") {
          setServerOffsetMs(data.serverNowMs - Date.now());
        }
        const merged = pickLatestIso(data.lastPlayedAt, rewardState.lastPlayedAt, localLockedAt);
        setEffectiveLastPlayedAt(merged);
        if (merged) {
          try {
            window.localStorage.setItem(getRewardLockStorageKey(accountKey), merged);
          } catch {
            // Ignore storage restrictions
          }
        }
      })
      .catch(() => {
        // Offline fallback still uses persisted local lock + rewardState
      });

    const tick = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => {
      cancelled = true;
      window.clearInterval(tick);
    };
  }, [open, accountKey, rewardState.lastPlayedAt]);

  if (!open) return null;

  const worldNowMs = nowMs + serverOffsetMs;
  const remainingMs = getCooldownRemainingMs(effectiveLastPlayedAt, worldNowMs);
  const canPlay = remainingMs === 0 && !revealed && !submitting;

  const handlePickBox = async (idx: number) => {
    if (!canPlay) return;
    setSubmitting(true);

    let winningBoxIndex: number;
    let lockedAtIso: string;

    try {
      const res = await apiFetch("/api/reward/play", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        language,
        timeoutMs: 12_000,
        maxRetries: 1,
        body: JSON.stringify({ key: accountKey, chosenBoxIndex: idx }),
      });
      const data = await res.json();
      if (res.status === 429 && data?.lastPlayedAt) {
        setEffectiveLastPlayedAt(data.lastPlayedAt);
        setSubmitting(false);
        return;
      }
      if (!res.ok) throw new Error("server_reward_error");
      winningBoxIndex =
        typeof data.winningBoxIndex === "number" && data.winningBoxIndex !== idx
          ? data.winningBoxIndex
          : (idx + 1) % BOX_COUNT;
      lockedAtIso = typeof data.lastPlayedAt === "string" ? data.lastPlayedAt : new Date(worldNowMs).toISOString();
      if (typeof data.serverNowMs === "number") {
        setServerOffsetMs(data.serverNowMs - Date.now());
      }
    } catch {
      // Strictly unwinnable even offline
      const outcome = playDailyRewardBox(rewardState, idx, { nowMs: worldNowMs });
      winningBoxIndex = outcome.winningBoxIndex;
      lockedAtIso = outcome.nextState.lastPlayedAt || new Date(worldNowMs).toISOString();
    }

    const nextState: DailyRewardState = {
      ...rewardState,
      totalAttempts: rewardState.totalAttempts + 1,
      lastPlayedAt: lockedAtIso,
      lastWonBoxIndex: winningBoxIndex,
      usedWinningBoxIndices: Array.from(
        new Set([...(rewardState.usedWinningBoxIndices || []), winningBoxIndex])
      ),
      lastResult: "miss",
    };

    try {
      window.localStorage.setItem(getRewardLockStorageKey(accountKey), lockedAtIso);
    } catch {
      // Ignore storage errors
    }

    setEffectiveLastPlayedAt(lockedAtIso);
    setRevealed({
      chosen: idx,
      winning: winningBoxIndex,
      won: false,
      unlockedFreePro: false,
    });
    onRewardUpdate(nextState, false, null);
    setSubmitting(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t(language, dialect, "reward_title")}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-md p-4"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-lg rounded-[2rem] bg-[#0B0D0C] text-white border border-[#F5C451]/40 p-6 sm:p-7 shadow-2xl space-y-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F5C451]">
              <Gift className="h-4 w-4" />
              {t(language, dialect, "reward_kicker")}
            </p>
            <h2 className="mt-1 font-display-kf text-xl sm:text-2xl font-extrabold">
              {t(language, dialect, "reward_title")}
            </h2>
            <p className="mt-1 text-xs text-white/65">
              {t(language, dialect, "reward_sub")}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t(language, dialect, "close")}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Win Streak Progress */}
        <div className="rounded-2xl bg-white/8 p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold tabular-nums">
            <span className="inline-flex items-center gap-1.5 text-[#F5C451]">
              <Crown className="h-3.5 w-3.5" />
              {t(language, dialect, "reward_progress")}
            </span>
            <bdi dir="ltr">
              {rewardState.winsCount} / {WINS_FOR_FREE_PRO}
            </bdi>
          </div>
          <div className="flex gap-1.5">
            {Array.from({ length: WINS_FOR_FREE_PRO }).map((_, i) => (
              <div
                key={i}
                className={`h-2.5 flex-1 rounded-full transition-colors ${
                  i < rewardState.winsCount ? "bg-[#F5C451]" : "bg-white/15"
                }`}
              />
            ))}
          </div>
        </div>

        {/* 5 Boxes */}
        <div className="grid grid-cols-5 gap-2.5">
          {Array.from({ length: BOX_COUNT }).map((_, idx) => {
            const isChosen = revealed?.chosen === idx;
            const isWinner = revealed?.winning === idx;
            const showWord = revealed && isWinner;
            return (
              <motion.button
                key={idx}
                type="button"
                disabled={!canPlay}
                whileHover={canPlay ? { y: -4, scale: 1.04 } : undefined}
                whileTap={canPlay ? { scale: 0.94 } : undefined}
                onClick={() => void handlePickBox(idx)}
                className={`flex h-24 flex-col items-center justify-center rounded-2xl border-2 p-2 text-center transition cursor-pointer disabled:cursor-default ${
                  showWord
                    ? "bg-gradient-to-br from-[#F5C451] to-[#D99B26] border-[#FFD773] text-[#1A0E04]"
                    : isChosen && revealed && !revealed.won
                      ? "bg-rose-950/70 border-rose-500/50 text-rose-200"
                      : "bg-white/8 border-white/15 text-white hover:border-[#6CE52B]"
                }`}
              >
                {showWord ? (
                  <>
                    <Sparkles className="h-4 w-4 mb-1" />
                    <span className="text-[11px] font-black leading-tight">
                      {language === "en" ? "KurdFit" : "کوردفیت"}
                    </span>
                  </>
                ) : (
                  <>
                    <Gift className="h-6 w-6 opacity-80" />
                    <span className="mt-1 font-mono text-xs font-bold tabular-nums">
                      0{idx + 1}
                    </span>
                  </>
                )}
              </motion.button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          {revealed ? (
            <motion.div
              key="result"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl p-4 text-center text-sm font-bold bg-white/8 text-white/85 space-y-1.5"
            >
              <p>{t(language, dialect, "reward_miss")}</p>
              <p className="inline-flex items-center justify-center gap-1.5 text-xs text-[#F5C451] font-mono tabular-nums">
                <Timer className="h-3.5 w-3.5" />
                <bdi dir="ltr">{formatCooldown(remainingMs)}</bdi>
              </p>
            </motion.div>
          ) : remainingMs > 0 ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl bg-white/8 p-3.5 text-sm font-bold text-[#F5C451] tabular-nums">
              <Timer className="h-4 w-4" />
              <span>{t(language, dialect, "reward_next_in")}</span>
              <bdi dir="ltr">{formatCooldown(remainingMs)}</bdi>
            </div>
          ) : (
            <p className="text-center text-xs text-white/60">
              {t(language, dialect, "reward_pick_prompt")}
            </p>
          )}
        </AnimatePresence>

        <div className="flex items-start gap-2 rounded-xl bg-amber-500/10 border border-amber-400/25 px-3 py-2 text-[11px] text-amber-200/90">
          <ShieldAlert className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-300" />
          <span>{t(language, dialect, "reward_reset_proof_note")}</span>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full rounded-full bg-white/10 py-3 text-sm font-bold text-white hover:bg-white/20 cursor-pointer"
        >
          {t(language, dialect, "ok")}
        </button>
      </motion.div>
    </div>
  );
}
