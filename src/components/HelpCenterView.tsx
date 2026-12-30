import { useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, LifeBuoy, Send, ShieldAlert, Sparkles } from "lucide-react";
import { CloudeeAvatar } from "./CloudeeAvatar";
import { apiFetch } from "../utils/apiClient";
import type { AppLanguage, HelpTicket, UserProfile } from "../types/kurdFit";

interface HelpCenterViewProps {
  language: AppLanguage;
  profile: UserProfile;
  tickets: HelpTicket[];
  isAdmin: boolean;
  onCreateTicket: (ticket: HelpTicket, escalateToAdmin: boolean) => void;
  onAdminReplyTicket: (ticketId: string, replyText: string) => void;
  onAdminCloseTicket: (ticketId: string) => void;
}

const CATEGORIES: Array<{
  id: HelpTicket["category"];
  ku: string;
  en: string;
  ar: string;
  needsAdmin: boolean;
}> = [
  { id: "general", ku: "پرسیاری گشتی", en: "General Question", ar: "سؤال عام", needsAdmin: false },
  { id: "keto", ku: "کیتۆ و خۆراک", en: "Keto & Food", ar: "الكيتو والطعام", needsAdmin: false },
  { id: "billing", ku: "پارەدان و پاکێج", en: "Billing & Packages", ar: "الدفع والباقات", needsAdmin: true },
  { id: "account", ku: "کێشەی هەژمار و باند", en: "Account & Access", ar: "الحساب والحظر", needsAdmin: true },
  { id: "bug", ku: "هەڵەی تەکنیکی", en: "Technical Bug", ar: "خطأ تقني", needsAdmin: true },
  { id: "urgent", ku: "کێشەی زۆر بەپەلە", en: "Urgent Issue", ar: "مشكلة عاجلة", needsAdmin: true },
];

export function HelpCenterView({
  language,
  profile,
  tickets,
  isAdmin,
  onCreateTicket,
  onAdminReplyTicket,
  onAdminCloseTicket,
}: HelpCenterViewProps) {
  const isKu = language === "ku";
  const isAr = language === "ar";
  const [category, setCategory] = useState<HelpTicket["category"]>("general");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const visibleTickets = isAdmin
    ? tickets
    : tickets.filter((t) => t.userEmail === profile.email);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || busy) return;
    setBusy(true);

    const meta = CATEGORIES.find((c) => c.id === category)!;
    const isUrgentText = /پارە|پسوولە|باند|فڕۆشتن|کێشە|ئادمین|admin|payment|ban|refund|scam|bug/i.test(
      message + " " + subject
    );
    const escalateToAdmin = meta.needsAdmin || isUrgentText;
    const nowIso = new Date().toISOString();

    let doctorReply = "";
    if (!escalateToAdmin) {
      // Doctor answers routine questions automatically
      try {
        const res = await apiFetch("/api/ai/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          language,
          timeoutMs: 18_000,
          maxRetries: 1,
          body: JSON.stringify({
            message: message.trim(),
            language: isAr ? "en" : language,
            dialect: "sorani",
            mode: "coach",
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (typeof data.reply === "string" && data.reply.trim()) {
            doctorReply = data.reply.trim();
          }
        }
      } catch {
        // Fallback below
      }
      if (!doctorReply) {
        doctorReply = isKu
          ? "دکتۆر وەڵامی دایەوە: بۆ پرسیاری گشتی کیتۆ و خۆراک دەتوانیت لە بەشی خۆراک یان چاتی دکتۆر AI وردتر پرسیار بکەیت. ئەگەر پێویستیت بە ئادمینە، جۆری پرسیارەکەت بکە بە «پارەدان» یان «بەپەلە»."
          : isAr
            ? "دكتور أجاب: يمكنك طرح أسئلة الكيتو اليومية مباشرة في دردشة دكتور AI. إذا كنت بحاجة إلى المشرف، اختر فئة الدفع أو مشكلة عاجلة."
            : "Doctor answered: For everyday keto and workout questions, chat directly in Doctor AI. If you need Admin assistance, select Billing or Urgent Issue.";
      }
    }

    const ticket: HelpTicket = {
      id: `hlp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userEmail: profile.email || "user@kurdfit.app",
      userName: profile.name || "ئەندام",
      category,
      subject: subject.trim() || (isKu ? meta.ku : isAr ? meta.ar : meta.en),
      status: escalateToAdmin ? "pending_admin" : "answered_by_doctor",
      messages: [
        { id: `msg-${Date.now()}-u`, sender: "user", text: message.trim(), timestamp: nowIso },
        ...(escalateToAdmin
          ? [
              {
                id: `msg-${Date.now()}-sys`,
                sender: "doctor" as const,
                text: isKu
                  ? "ئەم پرسیارە گرنگە و ڕاستەوخۆ ڕەوانەی ئادمین کرا. تەنها ئادمین دەتوانێت ئەم چاتە کۆتایی پێ بهێنێت."
                  : isAr
                    ? "تم تصعيد هذه الرسالة مباشرة للمشرف. فقط المشرف يمكنه إغلاق المحادثة."
                    : "This issue was escalated directly to Admin. Only Admin can close this ticket.",
                timestamp: nowIso,
              },
            ]
          : [
              {
                id: `msg-${Date.now()}-d`,
                sender: "doctor" as const,
                text: doctorReply,
                timestamp: nowIso,
              },
            ]),
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    onCreateTicket(ticket, escalateToAdmin);
    setSubject("");
    setMessage("");
    setBusy(false);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-[2rem] bg-gradient-to-br from-[#0B0D0C] to-[#132919] text-white p-6 flex flex-wrap items-center justify-between gap-4 border border-[#6CE52B]/25">
        <div className="space-y-1">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6CE52B]">
            <LifeBuoy className="h-4 w-4" />
            <span>{isKu ? "ناوەندی یارمەتیدان" : isAr ? "مركز المساعدة" : "Smart Help Center"}</span>
          </p>
          <h2 className="font-display-kf text-2xl font-extrabold">
            {isKu
              ? "پرسیارەکەت بنووسە — دکتۆر یان ئادمین وەڵامت دەداتەوە"
              : isAr
                ? "اكتب سؤالك — دكتور أو المشرف سيرد عليك"
                : "Ask anything — Doctor resolves or escalates to Admin"}
          </h2>
          <p className="text-xs text-white/65">
            {isKu
              ? "پرسیارە سادەکان دکتۆر وەڵام دەداتەوە، کێشە گرنگەکان بە ئاگادارکردنەوە دەچن بۆ ئادمین."
              : "Routine questions are answered by Doctor. Urgent/billing/account issues notify Admin directly."}
          </p>
        </div>
        <CloudeeAvatar mood={busy ? "thinking" : "listening"} size={84} interactive={false} />
      </div>

      {/* Submit Ticket Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-[2rem] bg-white border border-black/[0.08] p-6 space-y-4 shadow-sm"
      >
        <div>
          <p className="text-xs font-bold text-[#0B0D0C]/70 mb-2">
            {isKu ? "چ جۆرە پرسیارێک دەکەیت؟" : isAr ? "ما نوع سؤالك؟" : "What type of question is this?"}
          </p>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => {
              const active = category === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategory(c.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                    active
                      ? c.needsAdmin
                        ? "bg-amber-500 text-white"
                        : "bg-[#0B0D0C] text-[#6CE52B]"
                      : "bg-[#F4F6F4] text-[#0B0D0C]/75 hover:bg-black/10"
                  }`}
                >
                  {c.needsAdmin ? <ShieldAlert className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
                  <span>{isKu ? c.ku : isAr ? c.ar : c.en}</span>
                </button>
              );
            })}
          </div>
        </div>

        <input
          type="text"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder={isKu ? "سەردێڕی پرسیار (ئارەزوومەندانە)" : "Subject (optional)"}
          className="w-full rounded-2xl bg-[#F4F6F4] px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#6CE52B]"
        />
        <textarea
          rows={3}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={isKu ? "پرسیار یان کێشەکەت بە وردی بنووسە..." : "Describe your question or issue..."}
          className="w-full rounded-2xl bg-[#F4F6F4] px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#6CE52B]"
        />
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-full bg-[#0B0D0C] px-6 py-3 text-sm font-extrabold text-[#6CE52B] hover:scale-[1.02] transition cursor-pointer disabled:opacity-60"
        >
          <Send className="h-4 w-4" />
          <span>{busy ? "..." : isKu ? "ناردنی پرسیار" : isAr ? "إرسال" : "Send Request"}</span>
        </button>
      </form>

      {/* Tickets List */}
      <div className="space-y-4">
        <h3 className="font-display-kf text-lg font-extrabold">
          {isAdmin
            ? isKu
              ? `هەموو داواکارییەکانی یارمەتی (${visibleTickets.length})`
              : `All Support Tickets (${visibleTickets.length})`
            : isKu
              ? "پرسیارە نێردراوەکانی تۆ"
              : "Your Support Tickets"}
        </h3>

        {visibleTickets.length === 0 ? (
          <div className="rounded-3xl bg-white border border-black/[0.06] p-8 text-center text-sm text-[#0B0D0C]/55">
            {isKu ? "هێشتا هیچ پرسیارێکت نەناردووە." : "No support tickets yet."}
          </div>
        ) : (
          visibleTickets.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-3xl bg-white border border-black/[0.08] p-5 space-y-3 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="font-bold text-sm">{t.subject}</h4>
                  <p className="text-[11px] text-[#0B0D0C]/50">
                    {t.userName} · {t.userEmail}
                  </p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-[10px] font-black ${
                    t.status === "closed_by_admin"
                      ? "bg-black/10 text-[#0B0D0C]/65"
                      : t.status === "pending_admin"
                        ? "bg-amber-500 text-white"
                        : "bg-[#6CE52B]/25 text-[#0B0D0C]"
                  }`}
                >
                  {t.status === "closed_by_admin"
                    ? isKu
                      ? "داخراوە لەلایەن ئادمین"
                      : "Closed by Admin"
                    : t.status === "pending_admin"
                      ? isKu
                        ? "چاوەڕوانی ئادمین"
                        : "Pending Admin"
                      : isKu
                        ? "دکتۆر وەڵامی دایەوە"
                        : "Answered by Doctor"}
                </span>
              </div>

              <div className="space-y-2">
                {t.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-2xl px-4 py-2.5 text-xs leading-relaxed ${
                      m.sender === "user"
                        ? "bg-[#F4F6F4] text-[#0B0D0C]"
                        : m.sender === "admin"
                          ? "bg-amber-50 border border-amber-300 text-[#0B0D0C]"
                          : "bg-[#F0FDF4] border border-[#6CE52B]/40 text-[#0B0D0C]"
                    }`}
                  >
                    <p className="text-[10px] font-black opacity-60 mb-0.5">
                      {m.sender === "user"
                        ? t.userName
                        : m.sender === "admin"
                          ? isKu
                            ? "ئادمین"
                            : "Admin"
                          : isKu
                            ? "دکتۆر AI"
                            : "Doctor AI"}
                    </p>
                    <p>{m.text}</p>
                  </div>
                ))}
              </div>

              {/* Admin-only reply & close controls */}
              {isAdmin && t.status !== "closed_by_admin" && (
                <div className="pt-2 border-t border-black/[0.06] flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={replyDrafts[t.id] || ""}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))
                    }
                    placeholder={isKu ? "وەڵامی ئادمین بنووسە..." : "Write Admin reply..."}
                    className="flex-1 min-w-[200px] rounded-full bg-[#F4F6F4] px-4 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const txt = (replyDrafts[t.id] || "").trim();
                      if (!txt) return;
                      onAdminReplyTicket(t.id, txt);
                      setReplyDrafts((prev) => ({ ...prev, [t.id]: "" }));
                    }}
                    className="rounded-full bg-[#0B0D0C] px-4 py-2 text-xs font-bold text-[#6CE52B] cursor-pointer"
                  >
                    {isKu ? "ناردنی وەڵام" : "Reply"}
                  </button>
                  <button
                    type="button"
                    onClick={() => onAdminCloseTicket(t.id)}
                    className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-4 py-2 text-xs font-bold text-white cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{isKu ? "کۆتایی پێ بهێنە" : "Close Chat"}</span>
                  </button>
                </div>
              )}
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
