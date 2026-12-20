// Meals: simple, everyday home cooking with ingredients available in any Israeli supermarket.
// Items are [foodId, grams] for a "regular" portion; the planner scales portions to the daily budget.

export type Slot = 'breakfast' | 'lunch' | 'dinner';
export type MealKind = 'home' | 'plate' | 'family' | 'shabbat' | 'out';
export interface Meal {
  id: string; he: string; en: string; slots: Slot[];
  items: [string, number][];
  prep?: string[];       // components that can be cooked in a batch (meal prep)
  quick?: boolean;       // under ~5 minutes
  kind?: MealKind;
  fixed?: { kcal: number; p: number; c: number; f: number; fib: number; fs: number; kosher: 'meat' | 'dairy' | 'parve' }; // estimates for non-itemised meals
  custom?: boolean;
}

export const MEALS: Meal[] = [
  // ── Breakfast (small & quick) ──
  { id: 'b_omelet', he: 'חביתה וירקות', en: 'Omelette & veggies', slots: ['breakfast', 'dinner'], quick: true,
    items: [['egg', 110], ['olive_oil', 3], ['cucumber', 120], ['tomato', 100]] },
  { id: 'b_toast_cheese', he: 'טוסט מלא עם גבינה לבנה וירקות', en: 'Whole-wheat toast, white cheese & veggies', slots: ['breakfast'], quick: true,
    items: [['bread_light', 50], ['white_cheese', 60], ['cucumber', 120]] },
  { id: 'b_greek_bowl', he: 'יוגורט יווני עם פירות ושיבולת שועל', en: 'Greek yogurt, fruit & oats', slots: ['breakfast'], quick: true,
    items: [['greek_yogurt', 150], ['strawberries', 100], ['oats', 20]] },
  { id: 'b_cottage_cakes', he: "קוטג' עם פריכיות ועגבנייה", en: 'Cottage cheese, rice cakes & tomato', slots: ['breakfast'], quick: true,
    items: [['cottage', 125], ['rice_cakes', 27], ['tomato', 120]] },
  { id: 'b_eggs_fruit', he: 'שתי ביצים קשות ופרי', en: 'Two boiled eggs & a fruit', slots: ['breakfast'], quick: true,
    items: [['egg', 110], ['apple', 180]] },
  { id: 'b_oatmeal', he: 'דייסת שיבולת שועל עם בננה', en: 'Oatmeal with banana', slots: ['breakfast'], quick: true,
    items: [['oats', 40], ['milk_low', 200], ['banana', 60]] },
  { id: 'b_turkey_sandwich', he: 'כריך פסטרמה הודו וירקות', en: 'Turkey sandwich & veggies', slots: ['breakfast'], quick: true,
    items: [['bread_light', 50], ['turkey_deli', 60], ['cucumber', 120]] },
  { id: 'b_protein_yogurt', he: 'יוגורט חלבון וקלמנטינה', en: 'Protein yogurt & a clementine', slots: ['breakfast'], quick: true,
    items: [['protein_yogurt', 150], ['clementine', 75]] },

  // ── Dinner / home meals (simple) ──
  { id: 'd_omelet_salad', he: 'חביתה, סלט ישראלי ולחם', en: 'Omelette, Israeli salad & bread', slots: ['dinner'], quick: true,
    items: [['egg', 110], ['olive_oil', 8], ['cucumber', 120], ['tomato', 120], ['pepper', 75], ['bread_whole', 30], ['white_cheese', 30]] },
  { id: 'd_shakshuka', he: 'שקשוקה עם לחם', en: 'Shakshuka with bread', slots: ['dinner', 'lunch'],
    items: [['egg', 110], ['tomato_sauce', 200], ['pepper', 75], ['onion', 55], ['olive_oil', 5], ['bread_whole', 30]] },
  { id: 'd_chicken_rice', he: 'חזה עוף, אורז וברוקולי', en: 'Chicken breast, rice & broccoli', slots: ['dinner', 'lunch'], prep: ['chicken_breast', 'rice'],
    items: [['chicken_breast', 120], ['rice', 130], ['broccoli', 150], ['olive_oil', 5]] },
  { id: 'd_chicken_sweetpotato', he: 'פרגיות בתנור, בטטה וסלט', en: 'Baked chicken thighs, sweet potato & salad', slots: ['dinner', 'lunch'], prep: ['chicken_thigh', 'sweet_potato'],
    items: [['chicken_thigh', 120], ['sweet_potato', 150], ['cucumber', 120], ['tomato', 120]] },
  { id: 'd_meatballs_ptitim', he: 'קציצות ברוטב עגבניות ופתיתים', en: 'Meatballs in tomato sauce with ptitim', slots: ['dinner', 'lunch'], prep: ['ground_beef', 'ptitim'],
    items: [['ground_beef', 100], ['tomato_sauce', 100], ['onion', 30], ['ptitim', 120], ['cucumber', 120]] },
  { id: 'd_fish_potatoes', he: 'דג בתנור, תפוחי אדמה ושעועית ירוקה', en: 'Baked fish, potatoes & green beans', slots: ['dinner', 'lunch'], prep: ['potato'],
    items: [['white_fish', 150], ['potato', 150], ['green_beans', 150], ['olive_oil', 5]] },
  { id: 'd_salmon_rice', he: 'סלמון, אורז מלא וסלט', en: 'Salmon, brown rice & salad', slots: ['dinner', 'lunch'], prep: ['brown_rice'],
    items: [['salmon', 120], ['brown_rice', 120], ['lettuce', 60], ['cucumber', 120]] },
  { id: 'd_tuna_salad', he: 'סלט טונה גדול עם פיתה', en: 'Big tuna salad with pita', slots: ['dinner', 'lunch'], quick: true,
    items: [['tuna_can', 110], ['cucumber', 120], ['tomato', 120], ['lettuce', 60], ['olive_oil', 5], ['pita', 45]] },
  { id: 'd_lentil_soup', he: 'מרק עדשים ולחם', en: 'Lentil soup & bread', slots: ['dinner', 'lunch'], prep: ['lentil_soup'],
    items: [['lentil_soup', 400], ['bread_whole', 30], ['white_cheese', 30]] },
  { id: 'd_pasta_cheese', he: 'פסטה ברוטב עגבניות עם גבינה', en: 'Pasta in tomato sauce with cheese', slots: ['dinner', 'lunch'],
    items: [['pasta', 180], ['tomato_sauce', 120], ['yellow_cheese', 20], ['zucchini', 100]] },
  { id: 'd_cottage_salad', he: "קוטג', סלט גדול ולחם", en: 'Cottage cheese, big salad & bread', slots: ['dinner'], quick: true,
    items: [['cottage', 200], ['cucumber', 120], ['tomato', 120], ['pepper', 75], ['bread_light', 50]] },
  { id: 'd_chicken_soup', he: 'מרק עוף עם ירקות ופתיתים', en: 'Chicken soup with veggies & ptitim', slots: ['dinner'], prep: ['chicken_soup'],
    items: [['chicken_soup', 400], ['chicken_breast', 80], ['carrot', 70], ['ptitim', 60]] },
  { id: 'd_tofu_stirfry', he: 'מוקפץ טופו, ירקות ואורז', en: 'Tofu & veggie stir-fry with rice', slots: ['dinner', 'lunch'], prep: ['rice'],
    items: [['tofu', 150], ['mixed_veg', 150], ['rice', 120], ['olive_oil', 5]] },
  { id: 'd_quinoa_bowl', he: 'קערת קינואה, חומוס וטחינה', en: 'Quinoa, chickpea & tahini bowl', slots: ['dinner', 'lunch'], prep: ['quinoa'],
    items: [['quinoa', 120], ['chickpeas', 80], ['cucumber', 120], ['tomato', 100], ['tahini', 15]] },
  { id: 'd_turkey_wrap', he: 'טורטייה עם הודו וירקות', en: 'Turkey & veggie wrap', slots: ['dinner', 'lunch'], quick: true,
    items: [['tortilla', 60], ['turkey_deli', 75], ['lettuce', 40], ['tomato', 60], ['hummus', 15]] },
  { id: 'd_chicken_mash', he: 'חזה עוף, פירה וסלט', en: 'Chicken breast, mashed potato & salad', slots: ['dinner', 'lunch'], prep: ['chicken_breast', 'potato'],
    items: [['chicken_breast', 120], ['potato', 200], ['olive_oil', 5], ['cucumber', 120], ['tomato', 100]] },
  { id: 'd_veg_soup_egg', he: 'מרק ירקות, ביצה קשה ולחם', en: 'Vegetable soup, boiled egg & bread', slots: ['dinner'], prep: ['veg_soup'],
    items: [['veg_soup', 450], ['egg', 55], ['bread_whole', 30]] },
  { id: 'd_cauli_schnitzel', he: 'שניצל בתנור עם ירקות קלויים', en: 'Oven schnitzel & roasted veggies', slots: ['dinner', 'lunch'],
    items: [['schnitzel', 110], ['cauliflower', 150], ['zucchini', 100], ['olive_oil', 5]] },

  // ── v1.2: more simple everyday meals ──
  // Breakfast
  { id: 'b_avocado_egg_toast', he: 'טוסט מלא עם אבוקדו וביצה', en: 'Whole-wheat toast with avocado & egg', slots: ['breakfast'], quick: true,
    items: [['bread_whole', 30], ['avocado', 40], ['egg', 55], ['tomato', 60]] },
  { id: 'b_overnight_oats', he: 'שיבולת שועל לילית עם יוגורט ותותים', en: 'Overnight oats with yogurt & strawberries', slots: ['breakfast'], quick: true,
    items: [['oats', 35], ['greek_yogurt', 150], ['strawberries', 80]] },
  { id: 'b_cheese_sandwich', he: 'כריך גבינה צהובה וירקות', en: 'Cheese & veggie sandwich', slots: ['breakfast'], quick: true,
    items: [['bread_light', 50], ['yellow_cheese', 30], ['cucumber', 120], ['tomato', 60]] },
  { id: 'b_banana_pancake', he: 'פנקייק בננה (ביצה, בננה ושיבולת)', en: 'Banana pancake (egg, banana & oats)', slots: ['breakfast'],
    items: [['egg', 110], ['banana', 60], ['oats', 20], ['olive_oil', 3]] },
  { id: 'b_tofu_scramble', he: 'טופו מקושקש עם ירקות', en: 'Tofu scramble with veggies', slots: ['breakfast', 'dinner'], quick: true,
    items: [['tofu', 150], ['pepper', 75], ['onion', 30], ['olive_oil', 4], ['bread_whole', 30]] },
  { id: 'b_tuna_sandwich', he: 'כריך טונה וירקות', en: 'Tuna & veggie sandwich', slots: ['breakfast'], quick: true,
    items: [['bread_light', 50], ['tuna_can', 80], ['cucumber', 120], ['lettuce', 20]] },
  { id: 'b_cottage_avocado', he: "פריכיות עם קוטג' ואבוקדו", en: 'Rice cakes with cottage & avocado', slots: ['breakfast'], quick: true,
    items: [['rice_cakes', 27], ['cottage', 100], ['avocado', 30], ['tomato', 60]] },
  { id: 'b_egg_salad', he: 'סלט ביצים על לחם מלא', en: 'Egg salad on whole-wheat bread', slots: ['breakfast'], quick: true,
    items: [['egg', 110], ['bread_whole', 30], ['pickles', 40], ['lettuce', 20]] },
  // Lunch / dinner – Israeli classics, simple
  { id: 'd_majadra', he: 'מג׳דרה עם סלט ויוגורט', en: 'Mujadara with salad & yogurt', slots: ['dinner', 'lunch'], prep: ['lentils', 'rice'],
    items: [['lentils', 120], ['rice', 100], ['onion', 50], ['olive_oil', 5], ['israeli_salad', 150], ['yogurt', 100]] },
  { id: 'd_sabich_plate', he: 'צלחת סביח (חציל, ביצה, טחינה וסלט)', en: 'Sabich plate (eggplant, egg, tahini & salad)', slots: ['dinner', 'lunch'],
    items: [['eggplant', 150], ['olive_oil', 5], ['egg', 110], ['tahini', 20], ['israeli_salad', 150], ['pita', 45]] },
  { id: 'd_green_shakshuka', he: 'שקשוקה ירוקה עם בולגרית', en: 'Green shakshuka with feta', slots: ['dinner', 'lunch'], quick: true,
    items: [['egg', 110], ['spinach', 150], ['onion', 40], ['feta', 30], ['olive_oil', 5], ['bread_whole', 30]] },
  { id: 'd_kebab_salad', he: 'קבבונים בתנור, סלט ופיתה', en: 'Baked kebabs, salad & pita', slots: ['dinner', 'lunch'], prep: ['ground_beef'],
    items: [['ground_beef', 110], ['onion', 30], ['israeli_salad', 200], ['tahini', 15], ['pita', 45]] },
  { id: 'd_chicken_pita', he: 'פיתה עם חזה עוף, סלט וטחינה', en: 'Chicken pita with salad & tahini', slots: ['dinner', 'lunch'], prep: ['chicken_breast'], quick: true,
    items: [['chicken_breast', 110], ['pita', 85], ['israeli_salad', 150], ['tahini', 15]] },
  { id: 'd_hummus_plate', he: 'צלחת חומוס עם ביצה וסלט', en: 'Hummus plate with egg & salad', slots: ['dinner', 'lunch'], quick: true,
    items: [['hummus', 80], ['egg', 55], ['israeli_salad', 200], ['pita', 45], ['pickles', 40]] },
  { id: 'd_chickpea_curry', he: 'תבשיל חומוס בעגבניות עם אורז', en: 'Chickpea tomato stew with rice', slots: ['dinner', 'lunch'], prep: ['rice'],
    items: [['chickpeas', 130], ['tomato_sauce', 150], ['onion', 40], ['spinach', 80], ['rice', 110], ['olive_oil', 5]] },
  { id: 'd_lentil_stew', he: 'תבשיל עדשים וירקות', en: 'Lentil & vegetable stew', slots: ['dinner', 'lunch'], prep: ['lentils'],
    items: [['lentils', 180], ['carrot', 70], ['zucchini', 100], ['tomato_sauce', 100], ['olive_oil', 5], ['bread_whole', 30]] },
  { id: 'd_ptitim_veg_cheese', he: 'פתיתים עם ירקות וגבינה', en: 'Ptitim with veggies & cheese', slots: ['dinner', 'lunch'],
    items: [['ptitim', 140], ['zucchini', 100], ['carrot', 50], ['yellow_cheese', 25], ['cucumber', 120]] },
  { id: 'd_baked_potato_cottage', he: "תפוח אדמה אפוי עם קוטג' וסלט", en: 'Baked potato with cottage & salad', slots: ['dinner'],
    items: [['potato', 250], ['cottage', 150], ['israeli_salad', 200]] },
  { id: 'd_tuna_pasta', he: 'פסטה עם טונה ועגבניות', en: 'Tuna & tomato pasta', slots: ['dinner', 'lunch'], quick: true,
    items: [['pasta', 160], ['tuna_can', 110], ['tomato_sauce', 120], ['olive_oil', 4], ['cucumber', 120]] },
  { id: 'd_greek_salad', he: 'סלט יווני עם בולגרית ופיתה', en: 'Greek salad with feta & pita', slots: ['dinner'], quick: true,
    items: [['israeli_salad', 250], ['feta', 60], ['olives', 15], ['olive_oil', 5], ['pita', 45], ['egg', 55]] },
  { id: 'd_fish_tortilla', he: 'טורטייה עם דג וכרוב', en: 'Fish tortilla with cabbage', slots: ['dinner', 'lunch'],
    items: [['white_fish', 130], ['tortilla', 60], ['cabbage', 80], ['avocado', 30], ['tomato', 60]] },
  { id: 'd_salmon_sweetpotato', he: 'סלמון בתנור עם בטטה וירוקים', en: 'Baked salmon, sweet potato & greens', slots: ['dinner', 'lunch'], prep: ['sweet_potato'],
    items: [['salmon', 120], ['sweet_potato', 150], ['green_beans', 150]] },
  { id: 'd_chicken_quinoa_salad', he: 'סלט קינואה עם עוף וירקות', en: 'Quinoa salad with chicken & veggies', slots: ['dinner', 'lunch'], prep: ['chicken_breast', 'quinoa'],
    items: [['chicken_breast', 100], ['quinoa', 110], ['israeli_salad', 200], ['olive_oil', 5]] },
  { id: 'd_mushroom_omelet', he: 'חביתת פטריות, סלט ולחם', en: 'Mushroom omelette, salad & bread', slots: ['dinner'], quick: true,
    items: [['egg', 110], ['mushrooms', 100], ['olive_oil', 5], ['israeli_salad', 200], ['bread_whole', 30]] },
  { id: 'd_zucchini_frittata', he: 'פריטטת קישואים ובולגרית', en: 'Zucchini & feta frittata', slots: ['dinner', 'lunch'],
    items: [['egg', 110], ['zucchini', 200], ['feta', 30], ['olive_oil', 4], ['bread_whole', 30]] },
  { id: 'd_cauli_egg_stirfry', he: 'מוקפץ כרובית, ביצה ואורז', en: 'Cauliflower, egg & rice stir-fry', slots: ['dinner'], prep: ['rice'],
    items: [['cauliflower', 200], ['egg', 110], ['rice', 100], ['olive_oil', 5], ['onion', 30]] },
  { id: 'd_turkey_rice_veg', he: 'חזה הודו בתנור, אורז מלא וירקות', en: 'Baked turkey breast, brown rice & veggies', slots: ['dinner', 'lunch'], prep: ['turkey_breast', 'brown_rice'],
    items: [['turkey_breast', 120], ['brown_rice', 120], ['mixed_veg', 150], ['olive_oil', 4]] },
  { id: 'd_chicken_couscous', he: 'עוף עם קוסקוס וירקות מבושלים', en: 'Chicken with couscous & cooked veggies', slots: ['dinner', 'lunch'], prep: ['chicken_thigh'],
    items: [['chicken_thigh', 110], ['couscous', 120], ['carrot', 70], ['zucchini', 100], ['pumpkin', 80]] },
  { id: 'd_bulgur_salad_eggs', he: 'סלט בורגול עם ביצים קשות', en: 'Bulgur salad with boiled eggs', slots: ['dinner', 'lunch'], quick: true,
    items: [['bulgur', 140], ['israeli_salad', 200], ['egg', 110], ['olive_oil', 5]] },
  { id: 'd_tofu_noodles', he: 'נודלס עם טופו וירקות מוקפצים', en: 'Noodles with tofu & stir-fried veggies', slots: ['dinner', 'lunch'],
    items: [['pasta', 130], ['tofu', 130], ['mixed_veg', 150], ['olive_oil', 5]] },
  { id: 'd_pumpkin_soup', he: 'מרק דלעת, ביצה קשה ולחם', en: 'Pumpkin soup, boiled egg & bread', slots: ['dinner'], prep: ['pumpkin'],
    items: [['pumpkin', 300], ['onion', 40], ['olive_oil', 4], ['egg', 110], ['bread_whole', 30], ['white_cheese', 60]] },

  // ── Special meals (estimates) ──
  { id: 'plate', he: 'בנה צלחת', en: 'Build a plate', slots: ['lunch'], kind: 'plate', items: [] },
  { id: 'family_friday', he: 'ארוחה משפחתית של שישי', en: 'Friday family dinner', slots: ['dinner'], kind: 'family', items: [],
    fixed: { kcal: 1050, p: 45, c: 110, f: 45, fib: 8, fs: 25, kosher: 'meat' } },
  { id: 'shabbat_lunch', he: 'ארוחת צהריים של שבת', en: 'Shabbat lunch', slots: ['lunch'], kind: 'shabbat', items: [],
    fixed: { kcal: 850, p: 45, c: 85, f: 35, fib: 7, fs: 6, kosher: 'meat' } },
  { id: 'shabbat_light', he: 'ארוחת צהריים רגילה בשבת', en: 'Regular Saturday lunch', slots: ['lunch'], kind: 'shabbat', items: [],
    fixed: { kcal: 600, p: 35, c: 60, f: 22, fib: 6, fs: 3, kosher: 'meat' } },
  { id: 'family_light', he: 'ארוחה משפחתית (בלי פינוק)', en: 'Family dinner (no treat)', slots: ['dinner'], kind: 'family', items: [],
    fixed: { kcal: 750, p: 40, c: 75, f: 30, fib: 7, fs: 5, kosher: 'meat' } },
  { id: 'treat_event', he: 'ארוחת פינוק / אירוע', en: 'Treat meal / event', slots: ['dinner', 'lunch'], kind: 'family', items: [],
    fixed: { kcal: 1050, p: 40, c: 110, f: 48, fib: 6, fs: 30, kosher: 'meat' } },
  { id: 'eat_out', he: 'אוכל בחוץ', en: 'Eating out', slots: ['dinner', 'lunch', 'breakfast'], kind: 'out', items: [],
    fixed: { kcal: 750, p: 30, c: 80, f: 32, fib: 5, fs: 10, kosher: 'parve' } },
  { id: 'sat_cake', he: 'נשנוש עוגה עם קפה', en: 'A slice of cake with coffee', slots: ['breakfast'], kind: 'shabbat', quick: true,
    items: [['cake', 50]] },
  { id: 'skip', he: 'מדלגת על הארוחה', en: 'Skipping this meal', slots: ['breakfast'], items: [] },
];
export const SPECIAL_MEALS = new Set(['plate', 'family_friday', 'shabbat_lunch', 'shabbat_light', 'family_light', 'treat_event', 'eat_out', 'sat_cake', 'skip']);

// Eating-out presets: one tap, estimate included in the weekly budget.
export interface OutPreset { id: string; he: string; en: string; kcal: number; p: number; c: number; f: number; fib?: number; fs?: number; kosher: 'meat' | 'dairy' | 'parve' }
export const EAT_OUT: OutPreset[] = [
  { id: 'cafe_breakfast', he: 'ארוחת בוקר בבית קפה', en: 'Café breakfast', kcal: 750, p: 30, c: 70, f: 38, kosher: 'dairy' },
  { id: 'cafe_salad', he: 'סלט גדול בבית קפה', en: 'Café big salad', kcal: 550, p: 25, c: 30, f: 36, kosher: 'dairy' },
  { id: 'sushi', he: 'סושי (כ-12 יחידות)', en: 'Sushi (~12 pieces)', kcal: 600, p: 25, c: 95, f: 12, kosher: 'parve' },
  { id: 'pizza', he: 'פיצה (2 משולשים)', en: 'Pizza (2 slices)', kcal: 600, p: 26, c: 70, f: 22, kosher: 'dairy' },
  { id: 'pasta_rest', he: 'פסטה במסעדה', en: 'Restaurant pasta', kcal: 850, p: 25, c: 100, f: 35, kosher: 'dairy' },
  { id: 'shawarma', he: 'שווארמה בפיתה', en: 'Shawarma in pita', kcal: 750, p: 40, c: 70, f: 32, kosher: 'meat' },
  { id: 'falafel', he: 'פלאפל בפיתה', en: 'Falafel in pita', kcal: 650, p: 18, c: 80, f: 28, kosher: 'parve' },
  { id: 'burger', he: 'המבורגר וצ\'יפס', en: 'Burger & fries', kcal: 1100, p: 45, c: 100, f: 55, kosher: 'meat' },
  { id: 'grill', he: 'מסעדה בשרית / גריל', en: 'Grill restaurant', kcal: 1000, p: 60, c: 70, f: 50, kosher: 'meat' },
  { id: 'asian', he: 'מוקפץ / אסייתי', en: 'Asian stir-fry', kcal: 800, p: 35, c: 100, f: 26, kosher: 'meat' },
];

// Daily snack (~100 kcal), part of the plan.
export interface Snack { id: string; he: string; en: string; items: [string, number][] }
export const SNACKS: Snack[] = [
  { id: 's_choc', he: '2 קוביות שוקולד מריר', en: '2 squares dark chocolate', items: [['dark_choc', 10]] },
  { id: 's_choc_milk', he: '2 קוביות שוקולד חלב', en: '2 squares milk chocolate', items: [['milk_choc', 10]] },
  { id: 's_apple', he: 'תפוח', en: 'An apple', items: [['apple', 180]] },
  { id: 's_popcorn', he: '2 כוסות פופקורן', en: '2 cups popcorn', items: [['popcorn', 16]] },
  { id: 's_ice_pop', he: 'קרטיב פירות', en: 'Fruit ice pop', items: [['ice_pop', 70]] },
  { id: 's_protein_yog', he: 'יוגורט חלבון', en: 'Protein yogurt', items: [['protein_yogurt', 150]] },
  { id: 's_dates', he: '3 תמרים קטנים', en: '3 small dates', items: [['dates', 24]] },
  { id: 's_pretzels', he: 'שקית קטנה בייגלה', en: 'Small bag of pretzels', items: [['pretzels', 25]] },
  { id: 's_bar', he: 'חטיף דגנים קטן', en: 'Small cereal bar', items: [['granola_bar', 20]] },
  { id: 's_almonds', he: 'חופן קטן שקדים', en: 'Small handful of almonds', items: [['almonds', 15]] },
  { id: 's_clementines', he: '2 קלמנטינות', en: '2 clementines', items: [['clementine', 150]] },
  { id: 's_cakes_cottage', he: "2 פריכיות עם קוטג'", en: '2 rice cakes with cottage', items: [['rice_cakes', 18], ['cottage', 30]] },
];

// "I'm hungry": filling, high-volume, low-calorie ideas.
export const HUNGRY: Snack[] = [
  { id: 'h_veg_sticks', he: 'מלפפון וגזר חתוכים', en: 'Cucumber & carrot sticks', items: [['cucumber', 120], ['carrot', 70]] },
  { id: 'h_soup', he: 'קערת מרק ירקות', en: 'Bowl of vegetable soup', items: [['veg_soup', 300]] },
  { id: 'h_greek', he: 'יוגורט יווני 0%', en: 'Greek yogurt 0%', items: [['greek_yogurt', 150]] },
  { id: 'h_cottage_veg', he: "חצי קוטג' עם מלפפון", en: 'Half a cottage cheese tub with cucumber', items: [['cottage', 125], ['cucumber', 120]] },
  { id: 'h_popcorn', he: '2 כוסות פופקורן', en: '2 cups popcorn', items: [['popcorn', 16]] },
  { id: 'h_fruit', he: 'תפוח או 2 קלמנטינות', en: 'An apple or 2 clementines', items: [['apple', 180]] },
  { id: 'h_egg', he: 'ביצה קשה ועגבנייה', en: 'Boiled egg & tomato', items: [['egg', 55], ['tomato', 120]] },
  { id: 'h_pickles', he: 'מלפפונים חמוצים', en: 'Pickles', items: [['pickles', 120]] },
];

// Build-a-plate options (buffet lunch). Hand portions: palm ≈ 110 g cooked protein, fist ≈ 150 g cooked carb, 2 fists veg.
export interface PlateOpt { id: string; he: string; en: string; food: string; grams: number } // grams per hand portion
export const PLATE_PROTEIN: PlateOpt[] = [
  { id: 'chicken', he: 'עוף', en: 'Chicken', food: 'chicken_breast', grams: 110 },
  { id: 'thigh', he: 'פרגית', en: 'Chicken thigh', food: 'chicken_thigh', grams: 100 },
  { id: 'turkey', he: 'הודו', en: 'Turkey', food: 'turkey_breast', grams: 110 },
  { id: 'beef', he: 'בשר / קציצות', en: 'Beef / meatballs', food: 'ground_beef', grams: 100 },
  { id: 'schnitzel', he: 'שניצל', en: 'Schnitzel', food: 'schnitzel', grams: 100 },
  { id: 'fish', he: 'דג', en: 'Fish', food: 'white_fish', grams: 120 },
  { id: 'salmon', he: 'סלמון', en: 'Salmon', food: 'salmon', grams: 100 },
  { id: 'eggs', he: 'ביצים', en: 'Eggs', food: 'egg', grams: 110 },
  { id: 'tofu', he: 'טופו', en: 'Tofu', food: 'tofu', grams: 150 },
  { id: 'legumes', he: 'קטניות', en: 'Legumes', food: 'chickpeas', grams: 120 },
];
export const PLATE_CARB: PlateOpt[] = [
  { id: 'rice', he: 'אורז', en: 'Rice', food: 'rice', grams: 150 },
  { id: 'pasta', he: 'פסטה', en: 'Pasta', food: 'pasta', grams: 140 },
  { id: 'potato', he: 'תפוחי אדמה', en: 'Potatoes', food: 'potato', grams: 170 },
  { id: 'sweet_potato', he: 'בטטה', en: 'Sweet potato', food: 'sweet_potato', grams: 170 },
  { id: 'couscous', he: 'קוסקוס', en: 'Couscous', food: 'couscous', grams: 150 },
  { id: 'bulgur', he: 'בורגול', en: 'Bulgur', food: 'bulgur', grams: 160 },
  { id: 'quinoa', he: 'קינואה', en: 'Quinoa', food: 'quinoa', grams: 150 },
  { id: 'bread', he: 'לחם', en: 'Bread', food: 'bread_whole', grams: 60 },
  { id: 'none', he: 'בלי פחמימה', en: 'No carb', food: '', grams: 0 },
];
export const PLATE_VEG: PlateOpt[] = [
  { id: 'salad', he: 'סלט ירקות', en: 'Salad', food: 'israeli_salad', grams: 250 },
  { id: 'cooked', he: 'ירקות מבושלים', en: 'Cooked veggies', food: 'mixed_veg', grams: 180 },
  { id: 'soup', he: 'מרק ירקות', en: 'Vegetable soup', food: 'veg_soup', grams: 300 },
];
