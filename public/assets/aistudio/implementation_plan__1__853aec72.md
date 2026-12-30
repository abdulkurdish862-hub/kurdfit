# پڕۆمتی گشتگیری تەواوی تایبەتمەندییەکانی ئەپی کوردفیت (KurdFit Master Feature Prompt)

ئەم بەڵگەنامەیە وەکو **Master Build Prompt**ێکی تەواو و ئامادە بۆ بەکارهێنان نووسراوە تا هەموو تایبەتمەندی، لۆژیک، بەش، ڕاهێنان، خۆراک، زیرەکی دەستکرد، داتابەیس، ڕێڕەوەکانی سێرڤەر (`API Routes`)، ئاسایش (`Security & RBAC`) و مۆبایل (`PWA / Capacitor Android`)ی ئەپی **کوردفیت (KurdFit)** بێ هیچ باسێکی دیزاین و ڕەنگ و بێ هیچ **API Key** یەک ڕوون بکاتەوە.

> [!IMPORTANT]
> **بڕیارە پشتڕاستکراوەکانی بەکارهێنەر (Confirmed Choices)**
> - **شێواز:** پڕۆمتی تەواو و گشتگیر (Master Prompt) کە هەموو تایبەتمەندییەکانی درێژایی پڕۆژەکە دەگرێتەوە.
> - **سنووری ناوەرۆک:** هەموو بەش و لۆژیک و تەکنیکەکان، بەبێ دیزاین و ڕەنگ و بەبێ هیچ `API Key` / نهێنییەک.
> - **زمان:** کوردیی سۆرانی لەگەڵ زاراوە تەکنیکییە ئینگلیزییەکان (`English Technical Terms`).

---

## پێشەکی و ئامانجی سەرەکیی پلاتفۆرم (Platform Mission)

دروستکردنی پلاتفۆرمی تەندروستی، لەشجوانی، ڕێجیمی کیتۆ (`Ketogenic Diet`)، ڕۆژووی پچڕپچڕ (`Intermittent Fasting`) و ڕاهێنانی دەروونی/جەستەیی بە ناوی **کوردفیت (KurdFit)** بە پاڵپشتیی دوو زاراوەی کوردی: **کوردیی سۆرانی (Sorani)** و **کوردیی بادینی (Badini)**، بە شێوەی `Full-Stack Web + PWA + Capacitor Android APK`، بە هەبوونی `Firebase Auth`، `Cloud Firestore`، `Express Backend Proxy` و `Gemini AI`.

```text
┌────────────────────────────────────────────────────────────────────────────┐
│                              کوردفیت (KurdFit)                             │
├──────────────────────────────┬─────────────────────────────────────────────┤
│ Client App (React + Vite)    │ Backend Proxy (Node.js + Express + server)  │
│  • 14 Navigation Tabs        │  • /api/ai/* (Chat, Stream, Vision, Coach)  │
│  • Auth & Onboarding         │  • /api/security/* (Session, MFA, Payment)  │
│  • Camera Pose AI (MediaPipe)│  • /api/admin/push-notifications/send       │
│  • Offline Queue / PWA       │  • Rate Limiting & Audit Verification       │
│  • Capacitor Android Bridge  │  • Health, Server Time & App Version        │
└──────────────┬───────────────┴──────────────────────┬──────────────────────┘
               │                                      │
               ▼                                      ▼
┌────────────────────────────────────────────────────────────────────────────┐
│                  Firebase Authentication + Cloud Firestore                 │
│  • User Profiles & Isolation      • Payments, Discounts & Referrals        │
│  • Daily Logs, Meals & AI Plans   • Community Posts & Public Leaderboard   │
│  • Goggins State/Photos/Workouts  • Push Tokens, Logs & Security Audit     │
└────────────────────────────────────────────────────────────────────────────┘
```

---

## ١. چوونەژوورەوە، ناسنامە و دەستپێکی بەکارهێنەر (Auth, Gate & Onboarding)

1. **پەڕەی پێش چوونەژوورەوە (Pre-Login Scroll Showcase):**
   - پیشاندانی تەواوی ناساندنی ئەپ، دۆخی دەیڤد گۆگێنس، زیرەکی دەستکرد، کیتۆ و پلانی ڕۆژانە، ئامێرەکان و بەشی `VIP` و `About KurdFit` بە شێوەی `Continuous Vertical Scrolling` (بێ پاوەرپۆینت و بێ سلایدی دەستی و بێ پەخشی خۆکار).
   - بوونی فۆڕمی چوونەژوورەوە (`Login`) و دروستکردنی هەژماری نوێ (`Sign Up`) بە `Email/Password` و هەروەها `Google Sign-In` (لەگەڵ `Capacitor Social Login` بۆ Android).
   - گۆڕینی زاراوە (`سۆرانی / بادینی`) و دەستگەیشتن (`Accessibility`) لە پەڕەی پێش چوونەژوورەوەشدا.
2. **ئاگادارکردنەوەی پێشبینینی یەکەمجار (First-Time Onboarding Modal):**
   - کۆکردنەوەی زانیارییە سەرەتاییەکان: ناو، تەمەن، باڵا (`cm`)، کێش (`kg`)، کێشی ئامانج، ئاستی چالاکی (`Activity Level`)، ئامانجی سەرەکی (`keto_cut` / `muscle_gain` / `maintain` / `fasting`)، سەرچاوەی ناسینی ئەپ (`referralSource` / `referralRecommendedBy`).
   - هەژمارکردنی خۆکارانەی ئامانجی ڕۆژانەی کالۆری (`dailyCalorieGoal`)، سنووری کاربی سافی (`dailyNetCarbLimit`) و ئامانجی ئاو (`dailyWaterGoalMl`).
3. **پرسیاری یەکجارەکیی ڕەگەز (One-Time Gender Selection Modal):**
   - تەنها **یەک جار** دوای چوونەژوورەوە پیشان دەدرێت (`male` / `female`) و لە `localStorage` و `Firestore`دا پاشەکەوت دەبێت و دووبارە نابێتەوە.
   - تەنها بۆ وردکردنەوەی هەژمارەکانی کالۆری و ڕاهێنان بەکار دەهێنرێت (بەبێ جیاوازی ڕووکار لە نێوان کوڕ و کچ).
4. **چاودێریی باند و داواکاریی لێبووردن (Ban Lock Screen & One-Time Pledge Appeal):**
   - ئەگەر ئەندام باند کرا (`isBanned = true`)، شاشەی قوفڵکردن پیشان دەدرێت لەگەڵ پەیامی ئەدمین (`banMessage`).
   - ئەگەر مافی داواکاریی یەکجارەکیی هەبوو (`banAppealAllowed`)، فۆڕمی **پەیماننامەی دوا دەرفەت** پڕ دەکرێتەوە (زانیارییە کەسییەکان بە خۆکارانە لە پرۆفایلەوە پڕ دەکرێنەوە و لە `ban_reports`دا تۆمار دەکرێن) بۆ `self-unban`ی یەکجارەکی.

---

## ٢. تابە سەرەکییەکانی ناو ئەپەکە (14 Navigation Tabs)

| ژمارە | `NavTab` ID | ناوی بەش | ئەرکی سەرەکی |
|---:|---|---|---|
| ١ | `dashboard` | سەرەکی (`Dashboard`) | کارتی XP و ئاست، کورتەی کالۆری/پڕۆتین/چەوری/کارب/ئاو/خەو/کیتۆن، چالاکی خێرای +250ml ئاو، کارتی ئامۆژگاریی پاندا، مێشکی تاکتیکی و مینی-ویجێتی وەرزی. |
| ٢ | `gym_guide` | فێرکاریی جیم (`Gym Beginner Guide`) | ڕێنمایی سەرەتاییانی جیم (`beginnerExercises.ts`) بە ١٩+ ڕاهێنان، ئەنیمەیشنی شێوازی دروستی ئەنجامدان (`ExerciseFormAnimator` بە پێوانەی جومگە و چوارچێوەی ڕاستەقینە)، هەڵە باوەکان، ماسولکەی بەشدار و پلان. |
| ٣ | `goggins` | دەیڤد گۆگینز (`Goggins Mode`) | ١٠٠ تایبەتمەندیی `goggins100Features.ts` لە ٤+ پۆلدا، ئامێری `Cookie Jar`، دەفتەری ترس (`Fear Journal`)، ئاوێنەی لێپرسینەوە (`Accountability Mirror`)، گرێبەستی خۆیی، سزای شناو، چالنجی `4x4x48`، `Bootcamp`، ژماردنی ٤,٠٠٠ بارفیکس و چیرۆکەکانی بەرگەگرتن (`goggins_stories`). |
| ٤ | `tactical` | ستۆدیۆی تاکتیکی (`Tactical Studio`) | ١٠٧ ئامرازی `tactical107Features.ts`: نەخشەی ٢D و تەلیمێتری، بەرگەگرتن و جەستە، شەڕی دەروونی (`Mind Warfare`)، پلاندانەری ڕۆتین، کۆمەڵگای تاکتیکی و دەرکردنی ڕاپۆرتی PDF (`tacticalPdfReport.ts`). |
| ٥ | `planner` | پلاندانەری ڕۆژانە (`Daily Planner`) | خشتەی ڕۆژانەی ژەمەکان (`breakfast`, `lunch`, `dinner`, `snack`, `suhoor`, `iftar`)، ڕۆژووی پچڕپچڕ، دۆخی ڕەمەزان (`ramadanMode`)، کاتی ئاو و خەو و ڕاهێنان. |
| ٦ | `analytics` | شیکاری (`Analytics Studio`) | گرافەکانی گۆڕانی کێش، کالۆری، ماکرۆ، ئاو، خەو، کیتۆن، گلۆکۆز و ڕاهێنانەکان بە بەراوردی ڕۆژانە و هەفتانە و ئامادەکردنی ڕاپۆرتی چاپ و `PDF` (`PrintableProgressReport`). |
| ٧ | `pro_tools` | ئامرازەکانی پرۆ (`Pro Logic Studio`) | هەژمارکەری پێشکەوتووی `BMR / TDEE`، `1RM`، `GKI`، مەتەڵ و هاوکێشەی کیتۆ و ئامرازی بایۆمیتری بۆ بەکارهێنەرانی `Pro / VIP`. |
| ٨ | `ai` | یارمەتیدەری زیرەک (`AI Assistant`) | چاتی استریمینگ، سکان و شیکردنەوەی وێنەی خواردن بە `JSON`ی کیتۆ، سیستەمی **پشتڕاستکردنەوەی فەرمانەکان (`Confirmation-Gated AI Commands`)** و پرسیاری وردتر بۆ تۆماری ڕۆژانە. |
| ٩ | `foods` | بنکەی خواردنە کوردییەکان (`Food Database`) | گەڕان و فلتەر لە ناو سەدان خواردنی کوردی و کیتۆ (`kurdishFoods.ts` بە ناوی سۆرانی و بادینی)، کالۆری، پڕۆتین، چەوری، کاربی سافی، نیشانەی `isKeto`، ئامۆژگاریی گۆڕین بۆ کیتۆ (`ketoTipKu`) و زیادکردنی خێرا بۆ ڕۆژانە. |
| ١٠ | `fasting_gym` | جیم و ڕۆژوو (`Fasting & Gym Bio`) | تایمەری ڕاستەوخۆی ڕۆژووی پچڕپچڕ (`16:8`, `18:6`, `20:4`, `OMAD`، ڕەمەزان)، قۆناغە بایۆلۆجییەکانی جەستە، ئامرازی ئێلێکترۆلایت و پلانی وەرزش لە کاتی ڕۆژوودا. |
| ١١ | `features_100` | ١٠٠ تایبەتمەندییەکە (`All 100 Features Hub`) | مۆدیوولەکانی `features100.ts`: (١) ژیریی خۆراک و سکانەری کیتۆ (١–١٥)، (٢) کیتۆ و ڕۆژووی پچڕپچڕ (١٦–٢٥)، (٣) ڕاهێنەری زیرەکی جیم (٢٦–٤٠)، (٤) تەندروستی، پشوو و بایۆهاکینگ (٤١–٥٥)، و ئامرازە زیادەکانی تر (٥٦–١٠٠) بە پەنجەرەی ئامرازی کارا (`Feature100ToolModal`). |
| ١٢ | `community` | کۆمەڵگا (`Community & Gamification`) | پۆستی چیرۆکی سەرکەوتن و پرسیار (`story` / `question`)، لایک، ڕیزبەندیی هەفتانەی `XP` (`Leaderboard`) بە پاراستنی تایبەتمەندی (`hideProfileFromOthers`)، و پشکنینی پرۆفایلی گشتیی ئەندامان بێ ئیمەیڵ و زانیاریی نهێنی. |
| ١٣ | `vip` | بەشداریکردن و پارەدان (`VIP Hub & Payments`) | پاکێجەکان (`monthly_lite`, `quarterly_pro`, `yearly_vip`, `goggins_monthly`, `goggins_quarterly`)، تاقیکردنەوەی ٧ ڕۆژە، کۆدی داشکاندن (`DiscountCode`)، کۆدی بانگهێشت (`ReferralCode` بە داشکاندنی دوولایەنە)، و ناردنی وەسڵی پارەدان بە شێوازە عێراقی/کوردستانییەکان (`fastpay`, `fib`, `zaincash`, `asiahawala`, `bank_transfer`, `card`, `digital_link`). |
| ١٤ | `admin` | پانێڵی ئەدمین (`Admin Panel`) | تەنها بۆ `role === 'admin'`، ٧ بەشی تەواو: `overview` (ئامار)، `users_onboarding` (ئەندامان و پلە و VIP/باند)، `referrals` (بانگهێشت)، `payments_packages` (پەسەندکردن/ڕەتکردنەوەی پارەدان، نرخی گۆگێنس، ڕێگاکانی پارەدان، کۆدی داشکاندن)، `apk_connectivity` (وەشان و نۆتیفیکەیشنی دەرەکی `FCM`)، `bans_broadcast` (باند و پەخشی گشتی)، و `showcase` (بەڕێوەبردنی لینکە کۆمەڵایەتییەکان و پڕۆژەکان). |

---

## ٣. تایبەتمەندییەکانی زیرەکیی دەستکرد (AI Intelligence & Action Engine)

### أ) کۆنتڕۆڵی گشتیی ئەپ بە فەرمان و پشتڕاستکردنەوە (`Confirmation-Gated AI Commands`)
- هەموو فەرمانێکی بەکارهێنەر لە چاتدا لە ڕێگەی `sanitizeAiActions()` دەپشکنرێت و لە **کارتێکی پشتڕاستکردنەوەی ١-کلیک**دا پیشان دەدرێت پێش ئەوەی جێبەجێ بکرێت (هیچ گۆڕانکارییەک بێ ڕەزامەندیی بەکارهێنەر ناکرێت).
- جۆرەکانی فەرمان (`AiActionType`):
  1. `log_meal`: تۆمارکردنی خواردن/خواردنەوە (نموونە: ئەگەر بەکارهێنەر بڵێت *«قوتویەک پێپسیم خواردەوە»*، AI پرسیاری وردتر دەکات و کارتی پشتڕاستکردنەوە دەهێنێت بۆ هەژمارکردن لە ڕۆژانەدا بە کالۆری/پڕۆتین/چەوری/کاربی سافی/کیتۆ).
  2. `update_daily_log`: زیادکردنی ئاو (`addWaterMl`/`waterMl`)، خەو، کێش، کیتۆن، گلۆکۆز، کاژێری ڕۆژوو، ژمارەی ڕاهێنان و خۆشحاڵی (`moodScore`).
  3. `update_profile`: گۆڕینی ناو، ئامانجی کالۆری، سنووری کارب، ئامانجی ئاو، کێش، کێشی ئامانج، باڵا، تەمەن، ئامانج (`goal`)، دۆخی ڕەمەزان، ڕەگەز، بایۆ و شاردنەوەی پرۆفایل (`hideProfileFromOthers`).
  4. `set_dialect`: گۆڕینی زاراوەی ئەپ (`sorani` / `badini`).
  5. `set_gender_theme`: گۆڕینی ڕەگەزی پڕۆفایل و تۆمارکردنی.
  6. `set_accessibility`: گۆڕینی قەبارەی فۆنت (`normal`, `large`, `xlarge`, `xxlarge`)، کۆنتراستی بەرز (`highContrast`)، نووسینی تۆخ (`boldText`) یان `reset`.
  7. `navigate_tab`: گواستنەوە بۆ هەر یەک لە تابەکانی ئەپ.
  8. `open_profile` / `open_print_report` / `open_accessibility`: کردنەوەی پەنجەرە و ڕاپۆرتەکان.
- هەموو `AI Request`ەکان دەبێت `AiCurrentStateSnapshot`ی ئێستای بەکارهێنەر وەربگرن تا وەڵام و فەرمانەکان ورد و کەسی بن.

### ب) شیکردنەوەی وێنەی خواردن بە `Vision AI` (`/api/ai/food-analyze`)
- شیکردنەوەی وێنەی قاپ یان خواردنەوە بە شێوەی `Structured JSON`: ناوی کوردی، کالۆری، پڕۆتین، چەوری، کاربی سافی، گونجان بۆ کیتۆ (`isKeto`) و پێشنیاری گۆڕانکاری بۆ کیتۆ، لەگەڵ دوگمەی تۆمارکردنی خێرا لە ڕۆژانەدا.

### ج) ڕاهێنەری سەربازی، هاندان و کامێرا
- **Drill Sergeant AI** (`/api/ai/drill-sergeant`): هاندانی تووند بە ستایلی دەیڤد گۆگینز.
- **Motivation Support AI** (`/api/ai/motivation-support`): پاڵپشتیی دەروونی و پەیوەندیدار بە ڕۆژانە.
- **Workout Form Check & Summary AI** (`/api/ai/workout-form-check`, `/api/ai/workout-summary`): هەڵسەنگاندنی ڕاهێنان و پوختەی پێشکەوتن.

### د) سیستەمی کۆتای بەکارهێنانی AI (`AI Quota Management`)
- بەکارهێنەرانی خۆڕایی (`non-PRO`): سنووری تەواوی ژیان (`Lifetime cap = 5` پرسیاری خۆڕایی).
- بەکارهێنەرانی `PRO / Trial / Admin`: سنووری ڕۆژانە **٣٠ داواکاری/ڕۆژ** بۆ هەر یەک لە ٥ ئامرازە زیرەکەکان (`ai_assistant`, `food_analyze`, `motivation_help`, `drill_sergeant`, `workout_ai`) لە ناو `users/{uid}/aiDailyQuotas/{dateKey}`.

---

## ٤. کامێرای ژماردنی وەرزش و نهێنیپارێزیی وێنە (Camera AI & Transformation Vault)

1. **پشکنینی جومگە و جووڵە (`MediaPipe Tasks Vision` — `poseWorkoutEngine.ts`):**
   - کاردەکات بە شێوەی `on-device` لە ناو `GogginsCameraWorkoutModal`: ژماردنی خۆکارانەی **شناو (`Pushups`)**، **سکوات (`Squats`)** و جووڵەکانی تر، لەگەڵ پێوانەی وردی (`accuracyPct`)، دۆخی `No Half Reps` (`strictMode`) و پاداشتی کاتی `Pro` بۆ تەواوکردنی وەرزشی تەواو.
2. **ئالبومی نهێنیی گۆڕانی جەستە (`GogginsMediaVault`):**
   - تۆمارکردنی وێنەی بنەڕەتی (`baseline`) و وێنەی پێشکەوتن (`progress`) بە تێبینی، کێش و بەروار.
   - **تەنها خاوەنی هەژمار** مافی خوێندنەوە و دەستکاریکردنی هەیە (`owner-only privacy` لە `Firestore Rules`).

---

## ٥. چاودێریی وەرزەکان و ڕووداوە کارلێککارەکان (Interactive Features & Gamification)

- **یاری و چالنجە کارلێککارەکان:** `PandaCompanionCard` بە ئامۆژگاریی وەرزی بەپێی کالۆری/ئاو/زنجیرە، `SnowballFightTrack`، شەختەی شکاو بە کلیک (`SnowFrostOverlay` بە شکانی ١٢–١٦ پارچە)، و ١٠ ئاژەڵی پێکسڵ (`PixelCrittersOverlay` بە ٢ دانە لە هەر پەڕەیەک و ٤ دەربڕین و ٤ یاری کە لەسەر مۆداڵ و چاپ دەشاردرێنەوە).
- **زنجیرە و یادەوەرییەکانی ساڵ (`YearInReviewModal`):** دروستکردنی پوختەی ساڵانەی `XP`، `Streak`، ڕاهێنان و بەدەستهێنانی کۆدی بانگهێشت و دیاری (`ReferralCode`).
- **سیستەمی بانگهێشت (`Referrals`):** کۆدی بێوێنە بۆ هەر بەکارهێنەر، تۆماری ئەتۆمی (`referral_redemptions`) بە داشکاندنی دوولایەنە (`15%–25%`)، و پاراستن لە هەوڵی هەڵەی دووبارە (`referralFailedAttempts` / `referralLockedPermanently`).

---

## ٦. ڕووکاری دەستگەیشتن (Accessibility) و پاڵپشتیی مۆبایل (PWA & Android)

1. **گەورەکردنی نووسین و دۆخی بینینی ئاسان (`AccessibilityContext` & Modal):**
   - ٤ ئاستی قەبارەی فۆنت (`100%`, `115%`, `130%`, `145%`).
   - بژاردەی نووسینی تۆختر (`boldText`).
   - دۆخی `highContrast` (بە شێوەی `localStorage` پاشەکەوت دەبێت و لە هەموو پەڕەکاندا بە یەکجار کار دەکات).
2. **ئامادەکاریی `PWA` و `Capacitor Android`:**
   - `manifest.webmanifest`، پاڵپشتیی ئامێری بێئینتەرنێت و پشکنینی بەستنەوە (`connectivity.ts`)، و پشکنینی وەشانی نوێ (`liveUpdate.ts`).
   - پلەکینی Capacitor: `@capacitor/android`, `@capacitor/app`, `@capacitor/push-notifications`, `@capgo/capacitor-social-login`.
   - نۆتیفیکەیشنی ناوخۆیی (`NotificationsDrawer`) + نۆتیفیکەیشنی دەرەکیی `FCM` بە تۆمارکردنی تۆکنی ئامێرەکان لە `push_tokens`.

---

## ٧. پێکهاتەی ڕێڕەوەکانی سێرڤەر (`Express Backend Routes`)

*(هەموو کلیلە نهێنییەکان و `API Key`ەکان تەنها لە `server-side environment` هەڵدەگیرێن و هیچ کلیلێک لە کلاینتدا نابێت.)*

| کۆمەڵە | Method & Path | ئەرک |
|---|---|---|
| **System** | `GET /api/server-time` | کاتی باوەڕپێکراوی سێرڤەر بۆ کێشەکانی `trial/expiry`. |
| **System** | `GET /api/health` | پشکنینی تەندروستیی سێرڤەر. |
| **System** | `GET /api/app-version` | وەشانی ئێستای ئەپ و پشکنینی ئەپدەیت. |
| **Security** | `GET /api/security/status` | دۆخی ئاسایشی سێرڤەر و سێشن. |
| **Security** | `GET /api/security/audit-logs` | خوێندنەوەی تۆمارە ئەمنییەکان (تەنها ئەدمین). |
| **Security** | `POST /api/security/session/issue` / `rotate` / `revoke` | دەرکردن، نوێکردنەوە و هەڵوەشاندنەوەی سێشنی بەستراو بە ئامێر (`Device-Bound Session`). |
| **Security** | `GET /api/security/mfa/status` · `POST enroll / verify / disable` | پشتڕاستکردنەوەی دوو قۆناغی (`MFA / TOTP`) بە `Rate Limiting`. |
| **Payment** | `POST /api/security/validate-payment` | پشکنینی سێرڤەر-سایدی بڕی پارە، کۆدی داشکاندن، `idempotencyKey` و ڕێگری لە دووبارەبوونەوە. |
| **Admin Push** | `POST /api/admin/push-notifications/send` | ناردنی نۆتیفیکەیشنی دەرەکی بۆ `push_tokens` و تۆمارکردنی دەرئەنجام لە `push_notification_logs`. |
| **AI** | `GET /api/ai/quota` | پشکنینی کۆتای ماوەی AI بۆ بەکارهێنەر. |
| **AI** | `POST /api/ai/chat` | چاتی JSON بە فەرمانە پشتڕاستکراوەکان (`AiCommandAction[]`). |
| **AI** | `POST /api/ai/chat-stream` | چاتی استریمینگی خێرا. |
| **AI** | `POST /api/ai/food-analyze` | شیکردنەوەی وێنەی خواردن/خواردنەوە بە `JSON`. |
| **AI** | `POST /api/ai/workout-form-check` | پشکنینی فۆرمی وەرزش بە AI. |
| **AI** | `POST /api/ai/workout-summary` | پوختەکردنی کۆبوونەوەی وەرزش. |
| **AI** | `POST /api/ai/drill-sergeant` | ڕاهێنەری سەربازیی گۆگینز. |
| **AI** | `POST /api/ai/motivation-support` | پاڵپشتیی دەروونیی کەسی. |

---

## ٨. مۆدێلی داتابەیس و جیاکردنەوەی مافەکان (`Cloud Firestore Collections & RBAC`)

1. **کۆلێکشنەکانی بەکارهێنەر (Isolated to Owner + Admin):**
   - `/users/{userId}` (پرۆفایل، ئامانجەکان، `VIP`, `Goggins VIP`, `Ban`, `Referral`, `Free AI Quota`)
   - `/users/{userId}/dailyLogs/{logId}` (کالۆری، ماکرۆ، ئاو، کێش، خەو، کیتۆن، گلۆکۆز، ڕۆژوو، ڕاهێنان، میزاج)
   - `/users/{userId}/meals/{mealId}` (تۆماری ژەمەکان)
   - `/users/{userId}/aiPlans/{planId}` (پاشەکەوتی پلان و سکان و چاتەکانی AI)
   - `/users/{userId}/readNotifications/{notifId}` (خوێندنەوەی نۆتیفیکەیشنەکان)
   - `/users/{userId}/gogginsState/{stateId}` (حیساب و ڕێکخستنەکانی گۆگینز)
   - `/users/{userId}/gogginsPhotos/{photoId}` (وێنە تایبەتییەکانی گۆڕانی جەستە — `Strictly Owner-Only`)
   - `/users/{userId}/gogginsWorkouts/{workoutId}` (تۆماری وەرزشەکانی کامێرا و چالنج)
   - `/users/{userId}/aiDailyQuotas/{dateKey}` (ژماردنی ڕۆژانەی داواکارییەکانی AI)
   - `/users/{userId}/deviceSessions/{sessionId}` (سێشنە چالاکەکانی ئامێرەکان)
2. **کۆلێکشنە هاوبەش و بازرگانییەکان:**
   - `/payment_requests/{requestId}` (داواکاریی پارەدان + وەسڵ + `idempotencyKey`)
   - `/discount_codes/{codeId}` (کۆدەکانی داشکاندنی ئەدمین)
   - `/package_configs/{planId}` (نرخ و داشکاندنی گۆگێنس)
   - `/payment_methods/{methodId}` (چالاک/ناچالاککردنی شێوازەکانی پارەدان)
   - `/referral_codes/{codeId}` و `/referral_redemptions/{redemptionId}` (کۆد و تۆماری بانگهێشتی ئەتۆمی)
   - `/notifications/{notifId}` (ئاگاداریی گشتی و تاکەکەسی)
   - `/community_posts/{postId}` و `/leaderboard/{userId}` (کۆمەڵگا و ڕیزبەندی بێ `PII`)
   - `/goggins_stories/{storyId}` (چیرۆکەکانی بەرگەگرتن)
   - `/ban_reports/{reportId}` (ڕاپۆرتی باند و پەیماننامە)
   - `/push_tokens/{tokenId}` و `/push_notification_logs/{logId}` (نۆتیفیکەیشنی دەرەکی)
   - `/security_audit_logs/{logId}` و `/idempotency_keys/{keyId}` (تۆماری ئەمنی و پاراستن لە دووبارەبوونەوە — `Append-Only / Immutable`)
   - `/site_social_links/{linkId}` و `/site_projects/{projectId}` (لینکە کۆمەڵایەتییەکان و پڕۆژە گشتییەکان)
3. **پشتبەستن بە جێگیریی `Firestore`:**
   - بەکارهێنانی `memoryLocalCache()` لەگەڵ `experimentalForceLongPolling: true` و پاککردنەوەی خۆکارانەی کاشی کۆنی `firestore/*` لە `IndexedDB` (بەبێ دەستدان لە `firebaseLocalStorageDb`ی Auth) بۆ ڕێگری لە کێشەی `INTERNAL ASSERTION FAILED (ID: ca9/b815)`.

---

## ٩. سنوور و بنەما ئەمنییەکان (Security & Privacy Requirements)

- جێبەجێکردنی `RBAC` لە `Firestore Rules`: جیاکردنەوەی مافی `Owner` و `Admin`، ڕێگری لە بەرزکردنەوەی دەسەڵات (`role` / `vipStatus` / `isBanned` ناتوانرێت لە لایەن بەکارهێنەرەوە دەستکاری بکرێت).
- جێبەجێکردنی `Rate Limiting` لەسەر ڕێڕەوەکانی AI، Security و MFA.
- بەکارهێنانی `Idempotency Keys` بۆ هەموو مامەڵە دارایی و پاداشتەکان.
- بەستنەوەی سێشن بە ئامێر و دابینکردنی `SecurityCenterCard` بۆ بەکارهێنەر (چاودێریی سێشن و چالاککردنی MFA).
- هیچ `API Key` یان نهێنییەکی تایبەت لە ناو کۆدی کلاینت یان UIدا بوونی نییە.

---

> [!NOTE]
> ئەم بەڵگەنامەیە تەواوی تایبەتمەندییەکانی **کوردفیت (KurdFit)**ی بەبێ باسکردنی دیزاین، ڕەنگ یان `API Key` کۆکردووەتەوە و وەکو **Master Prompt**ێکی سەربەخۆ ئامادەیە. ئەگەر دەتەوێت هەر گۆڕانکارییەک، زیادکردنێکی بەشێکی تر، یان داگرتنی وەکو فایل لە ناو پڕۆژەکەدا جێبەجێ بکرێت، ئاگادارم بکەرەوە.
