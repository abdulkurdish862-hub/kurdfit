import { useRef, useState, type ChangeEvent } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Camera, Check, FileImage, RotateCcw, Trash2, User, X } from "lucide-react";
import type { AppLanguage, KurdishDialect, UserProfile } from "../types/kurdFit";
import { t } from "../utils/i18n";

interface ProfileEditModalProps {
  open: boolean;
  language: AppLanguage;
  dialect?: KurdishDialect;
  profile: UserProfile;
  onSave: (patch: Partial<UserProfile>) => void;
  onResetAllRecords: () => void;
  onOpenExportCard?: () => void;
  onClose: () => void;
}

export function ProfileEditModal({
  open,
  language,
  dialect = "sorani",
  profile,
  onSave,
  onResetAllRecords,
  onOpenExportCard,
  onClose,
}: ProfileEditModalProps) {
  const fileRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(profile.name);
  const [bio, setBio] = useState(profile.bio || "");
  const [avatarDataUrl, setAvatarDataUrl] = useState<string | null>(profile.avatarDataUrl || null);
  const [confirmReset, setConfirmReset] = useState(false);

  const handlePhotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setAvatarDataUrl(reader.result.slice(0, 600_000));
      }
    };
    reader.readAsDataURL(file);
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleSave = () => {
    onSave({
      name: name.trim() || profile.name,
      bio: bio.trim().slice(0, 220),
      avatarDataUrl,
    });
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#07110b]/60 backdrop-blur-xl p-4"
          role="dialog"
          aria-modal="true"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 14 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-md rounded-[2.2rem] bg-white/90 backdrop-blur-2xl text-[#0B0D0C] shadow-2xl border border-white/70 p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display-kf text-xl font-extrabold">
                {t(language, dialect, "edit_profile")}
              </h2>
              <button
                type="button"
                onClick={onClose}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-black/8 hover:bg-black/15 cursor-pointer"
                aria-label={t(language, dialect, "close")}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Avatar Photo Uploader */}
            <div className="flex flex-col items-center gap-3">
              <div className="relative h-24 w-24 rounded-full overflow-hidden bg-[#F4F6F4] ring-4 ring-[#6CE52B]/40 flex items-center justify-center">
                {avatarDataUrl ? (
                  <img src={avatarDataUrl} alt={name} className="h-full w-full object-cover" />
                ) : (
                  <User className="h-10 w-10 text-[#0B0D0C]/40" />
                )}
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                className="hidden"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0B0D0C] px-4 py-1.5 text-xs font-bold text-[#6CE52B] cursor-pointer"
                >
                  <Camera className="h-3.5 w-3.5" />
                  <span>{t(language, dialect, "profile_photo_change")}</span>
                </button>
                {avatarDataUrl && (
                  <button
                    type="button"
                    onClick={() => setAvatarDataUrl(null)}
                    className="inline-flex items-center justify-center rounded-full bg-rose-500/15 p-1.5 text-rose-600 cursor-pointer"
                    aria-label="Remove photo"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-3">
              <label className="block space-y-1">
                <span className="text-xs font-bold text-[#0B0D0C]/70">
                  {t(language, dialect, "profile_name_label")}
                </span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={60}
                  className="w-full rounded-2xl bg-[#F4F6F4] px-4 py-2.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#6CE52B]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-bold text-[#0B0D0C]/70">
                  {t(language, dialect, "profile_bio_label")}
                </span>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  maxLength={220}
                  placeholder={t(language, dialect, "profile_bio_placeholder")}
                  className="w-full rounded-2xl bg-[#F4F6F4] px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#6CE52B]"
                />
              </label>
            </div>

            <button
              type="button"
              onClick={handleSave}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#6CE52B] py-3 text-sm font-extrabold text-[#0B0D0C] hover:brightness-95 transition cursor-pointer"
            >
              <Check className="h-4 w-4" />
              <span>{t(language, dialect, "save")}</span>
            </button>

            {onOpenExportCard && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenExportCard();
                }}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#0B0D0C] py-2.5 text-xs font-bold text-[#6CE52B] hover:opacity-90 transition cursor-pointer"
              >
                <FileImage className="h-3.5 w-3.5" />
                <span>{t(language, dialect, "export_report")}</span>
              </button>
            )}

            {/* Reset all personal records to 0 (preserves onboarding & 24h reward lock) */}
            <div className="pt-3 border-t border-black/[0.08] space-y-2">
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-rose-500/12 py-2.5 text-xs font-bold text-rose-600 hover:bg-rose-500/20 transition cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{t(language, dialect, "profile_reset_btn")}</span>
                </button>
              ) : (
                <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3 space-y-2 text-center">
                  <p className="text-xs font-bold text-rose-700 leading-relaxed">
                    {t(language, dialect, "profile_reset_warn")}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onResetAllRecords();
                        setConfirmReset(false);
                        onClose();
                      }}
                      className="rounded-full bg-rose-600 py-2 text-xs font-extrabold text-white cursor-pointer"
                    >
                      {t(language, dialect, "profile_reset_yes")}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="rounded-full bg-black/10 py-2 text-xs font-bold cursor-pointer"
                    >
                      {t(language, dialect, "cancel")}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
