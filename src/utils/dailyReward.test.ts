import { test } from "node:test";
import assert from "node:assert/strict";
import {
  BOX_COUNT,
  DEFAULT_REWARD_STATE,
  REWARD_COOLDOWN_MS,
  canPlayDailyReward,
  formatCooldown,
  getCooldownRemainingMs,
  pickNonRepeatingBoxIndex,
  playDailyRewardBox,
} from "./dailyReward.ts";

test("daily reward enforces 24-hour cooldown", () => {
  const now = 1_700_000_000_000;
  assert.equal(canPlayDailyReward(DEFAULT_REWARD_STATE, now), true);

  const outcome = playDailyRewardBox(DEFAULT_REWARD_STATE, 2, {
    forcedWinningBoxIndex: 2,
    nowMs: now,
  });
  assert.equal(outcome.won, true);
  assert.equal(outcome.nextState.winsCount, 1);
  assert.equal(canPlayDailyReward(outcome.nextState, now + 1000), false);
  assert.equal(getCooldownRemainingMs(outcome.nextState.lastPlayedAt, now + 1000), REWARD_COOLDOWN_MS - 1000);
  assert.equal(canPlayDailyReward(outcome.nextState, now + REWARD_COOLDOWN_MS + 10), true);
});

test("7th win unlocks 7 days of free PRO and resets win counter", () => {
  const now = 1_700_000_000_000;
  const nearWin = {
    ...DEFAULT_REWARD_STATE,
    winsCount: 6,
    totalAttempts: 10,
  };
  const outcome = playDailyRewardBox(nearWin, 4, {
    forcedWinningBoxIndex: 4,
    nowMs: now,
  });
  assert.equal(outcome.unlockedFreePro, true);
  assert.equal(outcome.nextState.winsCount, 0);
  assert.equal(outcome.nextState.freeProUnlockedCount, 1);
  assert.ok(outcome.freeProUntilIso !== null);
});

test("pickNonRepeatingBoxIndex cycles all 5 boxes with zero repeats and never repeats consecutively", () => {
  let used: number[] = [];
  let last: number | null = null;
  for (let round = 0; round < 3; round++) {
    const seen = new Set<number>();
    for (let i = 0; i < BOX_COUNT; i++) {
      const picked = pickNonRepeatingBoxIndex(used, last);
      if (last !== null) {
        assert.notEqual(picked.index, last, "Must never repeat winning box consecutively");
      }
      assert.equal(seen.has(picked.index), false, "Must cover all 5 boxes before repeating");
      seen.add(picked.index);
      last = picked.index;
      used = picked.nextUsed;
    }
    assert.equal(seen.size, BOX_COUNT);
  }
});

test("default daily reward is strictly unwinnable across every box", () => {
  const now = 1_700_000_000_000;
  for (let round = 0; round < 10; round++) {
    for (let box = 0; box < BOX_COUNT; box++) {
      const outcome = playDailyRewardBox(DEFAULT_REWARD_STATE, box, { nowMs: now + round * 1000 });
      assert.equal(outcome.won, false, `Box ${box} must never win in default mode`);
      assert.notEqual(outcome.winningBoxIndex, box, "Winning slot must always be a different box");
      assert.equal(outcome.nextState.winsCount, 0);
      assert.equal(outcome.nextState.lastResult, "miss");
      assert.equal(outcome.unlockedFreePro, false);
    }
  }
});

test("formatCooldown formats HH:MM:SS cleanly", () => {
  assert.equal(formatCooldown(3_661_000), "01:01:01");
  assert.equal(formatCooldown(0), "00:00:00");
});
