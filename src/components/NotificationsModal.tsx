import { motion, AnimatePresence } from "framer-motion";
import { Check, CheckCheck, Bell, X, Sparkles, ShieldAlert } from "lucide-react";
import type { AppLanguage, AppNotificationItem } from "../types/kurdFit";

interface NotificationsModalProps {
  open: boolean;
  language: AppLanguage;
  notifications: AppNotificationItem[];
  readIds: string[];
  isAdmin?: boolean;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onClose: () => void;
}

export function NotificationsModal({
  open,
  language,
  notifications,
  readIds,
  isAdmin = false,
  onMarkRead,
  onMarkAllRead,
  onClose,
}: NotificationsModalProps) {
  const isKu = language === "ku";
  const isAr = language === "ar";
  const visibleNotifications = notifications.filter(
    (n) => n.targetUid !== "admin" || isAdmin
  );
  const readSet = new Set(readIds);
  const unreadCount = visibleNotifications.filter((n) => !readSet.has(n.id)).length;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#07110b]/55 backdrop-blur-xl p-4"
          role="dialog"
          aria-modal="true"
          aria-label={isKu ? "ئاگادارکردنەوەکان" : isAr ? "الإشعارات" : "Notifications"}
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 16 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-lg max-h-[82vh] flex flex-col rounded-[2.2rem] bg-white/80 backdrop-blur-3xl text-[#0B0D0C] shadow-[0_32px_90px_rgba(0,0,0,0.35)] border border-white/70 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Subtle luminous glass sheen */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#6CE52B]/18 via-white/30 to-transparent"
            />

            <div className="relative z-10 flex items-center justify-between border-b border-black/[0.07] px-6 py-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#0B0D0C] text-[#6CE52B] shadow-md">
                  <Bell className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display-kf text-lg font-extrabold flex items-center gap-2">
                    <span>
                      {isKu ? "ئاگادارکردنەوەکان" : isAr ? "الإشعارات" : "Notifications"}
                    </span>
                    {unreadCount > 0 && (
                      <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-black text-white tabular-nums">
                        {unreadCount}
                      </span>
                    )}
                  </h2>
                  <p className="text-[11px] text-[#0B0D0C]/55">
                    {isKu
                      ? "هەموو ئاگادارکردنەوە و نامە نوێیەکانت"
                      : isAr
                        ? "جميع إشعاراتك ورسائلك الحديثة"
                        : "Your real-time alerts and updates"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={onMarkAllRead}
                    className="inline-flex items-center gap-1 rounded-full bg-[#6CE52B]/25 border border-[#6CE52B]/50 px-3 py-1.5 text-[11px] font-bold text-[#0B0D0C] hover:bg-[#6CE52B]/40 transition cursor-pointer"
                  >
                    <CheckCheck className="h-3.5 w-3.5 text-[#389E0D]" />
                    <span>{isKu ? "هەمووی" : isAr ? "قراءة الكل" : "All read"}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={isKu ? "داخستن" : "Close"}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-black/8 hover:bg-black/15 transition cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="relative z-10 flex-1 overflow-y-auto p-5 space-y-3">
              {visibleNotifications.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <Sparkles className="h-7 w-7 mx-auto text-[#389E0D]/50" />
                  <p className="text-sm font-semibold text-[#0B0D0C]/55">
                    {isKu
                      ? "هیچ ئاگادارکردنەوەیەک نییە."
                      : isAr
                        ? "لا توجد إشعارات حالياً."
                        : "You're all caught up."}
                  </p>
                </div>
              ) : (
                visibleNotifications.map((n, idx) => {
                  const isRead = readSet.has(n.id);
                  const isAdminAlert = n.targetUid === "admin" || n.kind === "admin_alert";
                  return (
                    <motion.div
                      key={n.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(idx * 0.03, 0.2) }}
                      className={`rounded-3xl border p-4 backdrop-blur-xl transition-all ${
                        isRead
                          ? "bg-white/45 border-black/[0.06] opacity-72"
                          : isAdminAlert
                            ? "bg-amber-50/90 border-amber-400/70 shadow-md"
                            : "bg-gradient-to-br from-[#F0FDF4]/95 to-white/85 border-[#6CE52B]/65 shadow-md"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            {isAdminAlert ? (
                              <ShieldAlert className="h-4 w-4 text-amber-600 shrink-0" />
                            ) : !isRead ? (
                              <span
                                className="h-2.5 w-2.5 rounded-full bg-[#389E0D] shrink-0 animate-pulse"
                                aria-hidden="true"
                              />
                            ) : null}
                            <h3 className="text-sm font-extrabold">{n.title}</h3>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                isRead
                                  ? "bg-black/8 text-[#0B0D0C]/65"
                                  : isAdminAlert
                                    ? "bg-amber-500 text-white"
                                    : "bg-[#0B0D0C] text-[#6CE52B]"
                              }`}
                            >
                              {isRead
                                ? isKu
                                  ? "خوێندراوە"
                                  : isAr
                                    ? "مقروء"
                                    : "Read"
                                : isKu
                                  ? "نوێ"
                                  : isAr
                                    ? "جديد"
                                    : "New"}
                            </span>
                          </div>
                          <p className="text-xs text-[#0B0D0C]/80 leading-relaxed">{n.body}</p>
                          <p className="font-mono text-[10px] text-[#0B0D0C]/45" dir="ltr">
                            {n.createdAt.slice(0, 16).replace("T", " ")}
                          </p>
                        </div>
                        {!isRead && (
                          <button
                            type="button"
                            onClick={() => onMarkRead(n.id)}
                            className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[#0B0D0C] px-3 py-1.5 text-[11px] font-bold text-[#6CE52B] hover:scale-105 transition cursor-pointer"
                          >
                            <Check className="h-3 w-3" />
                            <span>{isKu ? "خوێندمەوە" : isAr ? "تمت القراءة" : "Read"}</span>
                          </button>
                        )}
                      </div>
                    </motion.div>
                  );
                })
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
