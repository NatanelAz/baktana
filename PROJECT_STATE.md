# PROJECT_STATE – בקטנה

**עודכן:** 19 בדצמבר 2026 · **גרסה:** 1.0.0
**כתובת:** https://natanelaz.github.io/baktana/ · **קוד:** https://github.com/NatanelAz/baktana

## מצב כללי
האפליקציה בנויה במלואה לפי האפיון ב-`CLAUDE.md`, ונבדקה מקומית בגודל iPhone (390×844): מצב בהיר וכהה, עברית ואנגלית, עם אינטרנט ובלי.

**חסר רק חיבור לשירותים החיצוניים, שתלוי בצעדים ידניים** (ראו `GUIDE.md`):
1. `firebaseConfig` → להדביק ב-`src/firebase-config.ts` (Claude יעשה את זה ברגע שיקבל אותו).
2. כללי אבטחה (`firestore.rules`) → להדביק ב-Firebase console.
3. GitHub Secrets: `FIREBASE_SERVICE_ACCOUNT`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, והמפתח הציבורי גם ב-`src/firebase-config.ts`.
4. לאשר את הדומיין `natanelaz.github.io` ב-Firebase Authentication → Authorized domains.

עד שהשלבים האלה בוצעו, האפליקציה עובדת במצב "מקומי": הכל נשמר בטלפון, בלי סנכרון ובלי התראות.

## טכנולוגיה
| נושא | בחירה |
|---|---|
| Frontend | React 18 + TypeScript + Vite 8 |
| PWA | vite-plugin-pwa (injectManifest) + Workbox. `src/sw.ts` מטמין הכל ומציג Push |
| נתונים | localStorage (מיידי, offline) + Firestore בחלקים (`users/{uid}/chunks/*`), last-write-wins לכל חלק |
| התחברות | Firebase Auth, Google בלבד |
| גרפים | Chart.js |
| פונט | Heebo (מוטמע מקומית, @fontsource) |
| חגים | @hebcal/core בזמן build → `src/data/holidays.json` (2026–2033) |
| תרגילים | free-exercise-db (Unlicense, נחלת הכלל). 49 תרגילים, תמונות ב-`public/ex/` |
| התראות | `.github/workflows/morning-push.yml` + `scripts/send-push.mjs` |
| העלאה | `.github/workflows/deploy.yml` (כל push ל-main) |
| בדיקות | Vitest (`src/logic/logic.test.ts`, 15 בדיקות) רצות גם ב-deploy |

## מבנה הקבצים
```
src/
  App.tsx              ניווט, שערי כניסה (פתיחה → התחברות → התקנה → הגדרה), טאבים
  main.tsx, sw.ts      כניסה ו-Service Worker
  styles.css           Design System (משתני CSS) + רכיבים
  store.ts             מצב האפליקציה, שמירה מקומית, חלוקה לחלקים לסנכרון
  sync.ts              Firebase: התחברות, סנכרון, רשימת קניות משותפת, שמירת push
  push.ts              הרשמה להתראות ותדריכי בוקר ל-14 יום קדימה
  firebase-config.ts   ← כאן מדביקים את firebaseConfig ואת מפתח VAPID הציבורי
  types.ts
  data/  foods.ts (≈85 מאכלים, כשרות, מחלקות) · meals.ts (≈30 ארוחות, חטיפים, "רעבה", אוכל בחוץ, בנה צלחת) · exercises.ts · holidays.json
  logic/ nutrition.ts (BMR, יעדים, מנות) · plan.ts (שלבים, שבועות קלים, תקציב שבועי, תכנון יום) · workouts.ts · kashrut.ts · shopping.ts · summary.ts · dates.ts
  ui/    kit.tsx (רכיבים) · Onboarding · Today · Sheets · PlanScreen (+ תכנון שבועי) · WorkoutPlayer · Progress · Charts · Report · Shop · Settings · EventsEditor · nav.ts
scripts/ gen-holidays.mjs · send-push.mjs
.github/workflows/ deploy.yml · morning-push.yml · keepalive.yml
firestore.rules
```

## החלטות מרכזיות (וסיבה)
- **תקציב שבועי:** ימי חול ×0.95, יום הפינוק ×1.14, שבת גדולה ×1.08, מנורמל לתקציב השבועי. מינימום 1,200/1,500 קק״ל.
- **קצב:** עד 0.5 ק״ג בשבוע. תאריך יעד אגרסיבי → הצעת תאריך בטוח (0.45 ק״ג/שבוע + שבוע קל לכל 12).
- **שבועות קלים:** ברירת מחדל שבוע 7 בכל שלב (או 6 ו-12). חג/חופשה של 5 ימים ומעלה "מושכים" אותו. קצרים → ימים קלים.
- **איזון שקט:** חריגות מקטינות מנות בימים הבאים של אותו שבוע, עד 15% לכל היותר.
- **כשרות:** בשרי/חלבי/פרווה לכל מאכל; ארוחה לא משלבת; אזהרה עם תיקון בלחיצה (קפה שחור / החלפה לפרווה).
- **אימונים:** A/B/C בשלוש גרסאות; התקדמות אוטומטית; ריצה +10% בשבוע בזמן הריצה הכולל; "משהו כואב" מקל לשבועיים.
- **בלי מספרים למשתמשת:** קלוריות מוצגות רק בלחיצה על הטבעת. אין הזנת משקלים באימון.

## מה נבדק
- 15 בדיקות יחידה ללוגיקה (BMR, קצב, תקציב, תפריט, כשרות, ריצה, משך אימונים, רשימת קניות).
- זרימה מלאה ב-Playwright (Chrome, 390×844): פתיחה → הגדרה → תכנון שבועי → היום → סימון ✓ → "אכלתי משהו נוסף" → "רעבה" → בנה צלחת → מספרים → תוכנית (יום/שבוע/חודש/שלב) → התקדמות → קניות → הגדרות → אימון מודרך → "משהו כואב". בהיר + כהה, עברית + אנגלית, ו-offline (טעינה מחדש בלי רשת + שמירת סימון).
- **טרם נבדק (דורש iPhone אמיתי וחיבור Firebase):** התחברות Google מתוך מסך הבית, סנכרון בין מכשירים, רשימה משותפת, התראת בוקר.

## הצעד הבא
1. לקבל `firebaseConfig` → להכניס ל-`src/firebase-config.ts` → push.
2. שלב ב' ב-`GUIDE.md` (כללים, Secrets, VAPID).
3. בדיקה על iPhone לפי הצ׳קליסט ב-`GUIDE.md`.

## אפשרויות עתידיות (לא עכשיו)
- **Garmin:** ה-API מיועד לעסקים.
- **Apple Health:** PWA לא יכולה לקרוא אותו.
- AI: ניתוח ארוחה מתמונה, בניית תפריט אוטומטית.
- סנכרון תמונות (ידרוש Blaze בתשלום).
