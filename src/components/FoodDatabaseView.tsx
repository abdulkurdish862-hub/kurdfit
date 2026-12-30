import { useState, useMemo } from "react";
import { Search, Plus, AlertTriangle, CheckCircle2, UtensilsCrossed } from "lucide-react";
import { ALL_KURDISH_FOODS } from "../data/kurdishFoods";
import type { AppLanguage, FoodItem, KurdishDialect, MealEntry } from "../types/kurdFit";

interface FoodDatabaseViewProps {
  language: AppLanguage;
  dialect: KurdishDialect;
  onLogFood: (food: FoodItem, slot: MealEntry["slot"]) => void;
}

export function FoodDatabaseView({
  language,
  dialect,
  onLogFood,
}: FoodDatabaseViewProps) {
  const isKu = language === "ku";
  const isAr = language === "ar";
  const isBadini = isKu && dialect === "badini";
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"all" | FoodItem["category"]>("all");
  const [ketoOnly, setKetoOnly] = useState(false);
  const [slot, setSlot] = useState<MealEntry["slot"]>("lunch");

  const t = (kuS: string, kuB: string, ar: string, en: string) =>
    isKu ? (isBadini ? kuB : kuS) : isAr ? ar : en;

  const filtered = useMemo(() => {
    return ALL_KURDISH_FOODS.filter((item) => {
      if (ketoOnly && !item.isKeto) return false;
      if (category !== "all" && item.category !== category) return false;
      if (!query.trim()) return true;
      const q = query.trim().toLowerCase();
      return (
        item.nameSorani.toLowerCase().includes(q) ||
        item.nameBadini.toLowerCase().includes(q) ||
        item.nameEn.toLowerCase().includes(q) ||
        (item.nameAr || "").toLowerCase().includes(q) ||
        (item.ingredientsKu || "").toLowerCase().includes(q)
      );
    });
  }, [query, category, ketoOnly]);

  const categories: Array<{ id: "all" | FoodItem["category"]; kuS: string; kuB: string; ar: string; en: string }> = [
    { id: "all", kuS: `هەموو (${ALL_KURDISH_FOODS.length})`, kuB: `ھەمی (${ALL_KURDISH_FOODS.length})`, ar: `الكل (${ALL_KURDISH_FOODS.length})`, en: `All (${ALL_KURDISH_FOODS.length})` },
    { id: "stews", kuS: "شۆربا و شلە", kuB: "شۆربا و شلە", ar: "المرق والشوربات", en: "Stews & Soups" },
    { id: "grill", kuS: "برژاو", kuB: "برژاو", ar: "المشاوي", en: "Grill" },
    { id: "protein", kuS: "پڕۆتین و گۆشت", kuB: "پرۆتین و گۆشت", ar: "البروتين واللحوم", en: "Protein" },
    { id: "breakfast", kuS: "نانی بەیانی", kuB: "تێشت", ar: "الفطور", en: "Breakfast" },
    { id: "bread", kuS: "نان و هەویرکاری", kuB: "نان و ھەڤیر", ar: "الخبز والمعجنات", en: "Bread & Dough" },
    { id: "mezze", kuS: "مێزە و دۆڵمە", kuB: "مێزە و دۆڵمە", ar: "المقبلات", en: "Mezze" },
    { id: "dairy", kuS: "شیرەمەنی", kuB: "شیرەمەنی", ar: "الألبان", en: "Dairy" },
    { id: "sweets", kuS: "شیرینی", kuB: "شریناھی", ar: "الحلويات", en: "Sweets" },
    { id: "drinks", kuS: "خواردنەوە", kuB: "ڤەخارن", ar: "المشروبات", en: "Drinks" },
  ];

  return (
    <div className="space-y-6">
      {/* Controls Bar */}
      <div className="rounded-[2rem] bg-white/90 backdrop-blur-xl p-5 border border-black/[0.08] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <UtensilsCrossed className="h-5 w-5 text-[#389E0D]" />
            <h2 className="font-display-kf text-lg font-extrabold text-[#0B0D0C]">
              {t(
                "بنکەی گشتگیری خواردنە کوردییەکان",
                "بنکەی گشتگیرێ خوارنێن کوردی",
                "قاعدة الأطعمة الكردية الشاملة",
                "Traditional Kurdish Food Database"
              )}
            </h2>
          </div>
          <span className="font-mono text-xs font-bold text-[#389E0D] tabular-nums">
            {filtered.length} / {ALL_KURDISH_FOODS.length}
          </span>
        </div>

        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-4 h-4 w-4 text-[#0B0D0C]/45" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t(
                "گەڕان بە ناو یان پێکهاتە: دۆڵمە، کەباب، قۆزی، تەشریب، نیسک...",
                "لێگەڕیان ب ناڤ یان پێکھاتە: دۆڵمە، کەباب، قۆزی، تەشریب...",
                "ابحث بالاسم أو المكونات: دولمة، كباب، قوزي، عدس...",
                "Search dish or ingredient: dolma, kebab, quzi, lentil..."
              )}
              aria-label={t("گەڕان لە خواردنەکان", "لێگەڕیان د خوارنان دا", "البحث في الأطعمة", "Search Kurdish foods")}
              className="w-full rounded-full bg-[#F4F6F4] ps-11 pe-4 py-3 text-sm text-[#0B0D0C] focus:outline-none focus:ring-2 focus:ring-[#6CE52B]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={slot}
              onChange={(e) => setSlot(e.target.value as MealEntry["slot"])}
              aria-label={t("ژەمی هەڵبژێردراو", "ژەمێ ھەڵبژارتی", "الوجبة المحددة", "Meal slot")}
              className="rounded-full bg-[#F4F6F4] px-4 py-3 text-xs font-bold text-[#0B0D0C] focus:outline-none focus:ring-2 focus:ring-[#6CE52B]"
            >
              <option value="breakfast">{t("نانی بەیانی", "تێشت", "الفطور", "Breakfast")}</option>
              <option value="lunch">{t("نانی نیوەڕۆ", "فراڤین", "الغداء", "Lunch")}</option>
              <option value="dinner">{t("نانی ئێوارە", "شیڤ", "العشاء", "Dinner")}</option>
              <option value="snack">{t("سووکەژەم", "سڤکەژەم", "وجبة خفيفة", "Snack")}</option>
              <option value="suhoor">{t("سحور (ڕەمەزان)", "پاشیڤ (رەمەزان)", "السحور", "Suhoor (Ramadan)")}</option>
              <option value="iftar">{t("ئێفتار (ڕەمەزان)", "فتار (رەمەزان)", "الإفطار", "Iftar (Ramadan)")}</option>
            </select>

            <button
              type="button"
              onClick={() => setKetoOnly((v) => !v)}
              className={`rounded-full px-4 py-3 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                ketoOnly
                  ? "bg-[#6CE52B] text-[#0B0D0C]"
                  : "bg-[#F4F6F4] text-[#0B0D0C]/75 hover:bg-black/10"
              }`}
            >
              {t("تەنها کیتۆ", "بتنێ کیتۆ", "كيتو فقط", "Keto only")}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                category === cat.id
                  ? "bg-[#0B0D0C] text-[#6CE52B]"
                  : "bg-[#F4F6F4] text-[#0B0D0C]/70 hover:text-[#0B0D0C]"
              }`}
            >
              {t(cat.kuS, cat.kuB, cat.ar, cat.en)}
            </button>
          ))}
        </div>
      </div>

      {/* Results Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((food) => {
          const displayName = isKu
            ? dialect === "badini"
              ? food.nameBadini
              : food.nameSorani
            : isAr && food.nameAr
              ? food.nameAr
              : food.nameEn;

          return (
            <article
              key={food.id}
              className="flex flex-col justify-between rounded-[1.75rem] bg-white p-5 border border-black/[0.08] hover:border-[#6CE52B] transition-colors shadow-[0_10px_30px_-20px_rgba(0,0,0,0.2)]"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display-kf text-base font-extrabold text-[#0B0D0C]">
                      {displayName}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#0B0D0C]/55">
                      {isKu ? food.servingLabelKu : food.servingLabelEn}
                    </p>
                  </div>
                  {food.isKeto ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#389E0D] whitespace-nowrap">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {t("کیتۆ", "کیتۆ", "كيتو", "Keto")}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 whitespace-nowrap">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      {t("کیتۆ نییە", "کیتۆ نینە", "عالي الكارب", "High carb")}
                    </span>
                  )}
                </div>

                {food.imageUrl && (
                  <img
                    src={food.imageUrl}
                    alt={displayName}
                    referrerPolicy="no-referrer"
                    className="mt-3 h-36 w-full rounded-2xl object-cover"
                  />
                )}

                {food.ingredientsKu && (
                  <p className="mt-2.5 rounded-xl bg-[#F8FAF8] border border-black/[0.04] px-3 py-2 text-[11px] leading-relaxed text-[#0B0D0C]/70">
                    <span className="font-bold text-[#0B0D0C]">
                      {t("پێکهاتەکان: ", "پێکھاتە: ", "المكونات: ", "Ingredients: ")}
                    </span>
                    {food.ingredientsKu}
                  </p>
                )}

                <div className="mt-3.5 grid grid-cols-4 gap-2 text-center rounded-2xl bg-[#F4F6F4] p-2.5 tabular-nums">
                  <div>
                    <p className="text-[10px] text-[#0B0D0C]/55">{t("کالۆری", "کالۆری", "سعرة", "kcal")}</p>
                    <p className="text-sm font-extrabold text-[#0B0D0C]">{food.calories}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-[#0B0D0C]/55">{t("پڕۆتین", "پرۆتین", "بروتين", "Prot")}</p>
                    <p className="text-sm font-extrabold text-[#389E0D]">{food.proteinG}g</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-[#0B0D0C]/55">{t("چەوری", "دوھنی", "دهون", "Fat")}</p>
                    <p className="text-sm font-extrabold text-[#0B0D0C]">{food.fatG}g</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-[#0B0D0C]/55">{t("کارب", "کارب", "كارب", "Net")}</p>
                    <p
                      className={`text-sm font-extrabold ${
                        food.isKeto ? "text-[#389E0D]" : "text-rose-600"
                      }`}
                    >
                      {food.netCarbsG}g
                    </p>
                  </div>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-[#0B0D0C]/70">
                  {isKu ? food.ketoTipKu : food.ketoTipEn}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onLogFood(food, slot)}
                className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#0B0D0C] py-2.5 text-xs font-bold text-[#6CE52B] hover:bg-[#1B211D] transition-colors cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>{t("زیادکردن بۆ ڕۆژانە", "زێدەکرن بۆ رۆژانە", "إضافة لليوم", "Add to Today")}</span>
              </button>
            </article>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="rounded-[2rem] bg-white p-10 text-center border border-black/[0.08]">
          <p className="text-sm font-semibold text-[#0B0D0C]/65">
            {t("هیچ خواردنێک نەدۆزرایەوە.", "چ خوارن نەھاتنە دیتن.", "لم يتم العثور على أطعمة مطابقة.", "No matching foods found.")}
          </p>
        </div>
      )}
    </div>
  );
}
