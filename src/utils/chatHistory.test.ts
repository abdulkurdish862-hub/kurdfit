import test from "node:test";
import assert from "node:assert/strict";
import {
  createChatThread,
  deleteChatThread,
  deriveThreadTitle,
  makeHistoryStorageKey,
  upsertThreadMessages,
} from "./chatHistory";

test("makeHistoryStorageKey normalizes account identifiers safely", () => {
  assert.equal(makeHistoryStorageKey("User@Test.com"), "kurd_fit_doctor_history_v1_user@test.com");
  assert.equal(makeHistoryStorageKey(null), "kurd_fit_doctor_history_v1_guest");
});

test("deriveThreadTitle uses first user message and truncates cleanly", () => {
  const longText = "سڵاو دکتۆر ئەمڕۆ قاپێک کەبابم خوارد بە زەڵاتەوە و پێپسییەکی زیرۆشم خواردەوە";
  const title = deriveThreadTitle(
    [
      { id: "w", role: "assistant", text: "Hi", timestamp: "now" },
      { id: "u", role: "user", text: longText, timestamp: "now" },
    ],
    "ku"
  );
  assert.ok(title.endsWith("…"));
  assert.ok(title.length <= 44);
});

test("upsertThreadMessages moves updated thread to top and deleteChatThread removes it", () => {
  const t1 = createChatThread("ku", "coach", "2026-12-30T10:00:00Z");
  const t2 = createChatThread("ku", "coach", "2026-12-30T11:00:00Z");
  const merged = upsertThreadMessages(
    [t2, t1],
    t1.id,
    [...t1.messages, { id: "u1", role: "user", text: "چۆنیت دکتۆر؟", timestamp: "12:00" }],
    "coach",
    "ku",
    "2026-12-30T12:00:00Z"
  );
  assert.equal(merged[0].id, t1.id);
  assert.equal(merged[0].title, "چۆنیت دکتۆر؟");
  assert.equal(deleteChatThread(merged, t1.id).length, 1);
});
