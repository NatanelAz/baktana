// Food database. Values per 100 g (cooked/ready-to-eat where relevant),
// based on USDA FoodData Central reference values and typical Israeli products.
// kosher: meat | dairy | parve. dept: supermarket department for the shopping list.

export type Kosher = 'meat' | 'dairy' | 'parve';
export type Dept = 'veg' | 'fruit' | 'meat' | 'fish' | 'dairy' | 'eggs' | 'bakery' | 'dry' | 'canned' | 'frozen' | 'oils' | 'snacks' | 'other';
export type Role = 'protein' | 'carb' | 'veg' | 'fat' | 'fruit' | 'treat' | 'other';

export interface Unit { g: number; he: [string, string]; en: [string, string] } // [singular, plural]
export interface Food {
  id: string; he: string; en: string; kosher: Kosher; dept: Dept; role: Role;
  kcal: number; p: number; c: number; f: number; // per 100 g
  fib?: number; fs?: number;                        // dietary fibre, free (added) sugar – g per 100 g
  unit?: Unit; custom?: boolean;
  tags?: import('./restrictions').Tags;             // custom foods carry their own allergen / animal tags
}

const u = (g: number, he1: string, heN: string, en1: string, enN: string): Unit => ({ g, he: [he1, heN], en: [en1, enN] });
const TBSP = (g: number) => u(g, 'כף', 'כפות', 'tbsp', 'tbsp');
const TSP = (g: number) => u(g, 'כפית', 'כפיות', 'tsp', 'tsp');
const SLICE = (g: number) => u(g, 'פרוסה', 'פרוסות', 'slice', 'slices');
const CUP = (g: number) => u(g, 'כוס', 'כוסות', 'cup', 'cups');

const F = (id: string, he: string, en: string, kosher: Kosher, dept: Dept, role: Role, kcal: number, p: number, c: number, f: number, unit?: Unit): Food =>
  ({ id, he, en, kosher, dept, role, kcal, p, c, f, unit });

export const FOODS: Food[] = [
  // Protein – meat
  F('chicken_breast', 'חזה עוף', 'Chicken breast', 'meat', 'meat', 'protein', 165, 31, 0, 3.6),
  F('chicken_thigh', 'פרגית / ירכיים בלי עור', 'Chicken thigh, skinless', 'meat', 'meat', 'protein', 209, 26, 0, 10.9),
  F('turkey_breast', 'חזה הודו', 'Turkey breast', 'meat', 'meat', 'protein', 135, 30, 0, 1),
  F('ground_beef', 'בשר טחון (15% שומן)', 'Ground beef 15%', 'meat', 'meat', 'protein', 250, 26, 0, 15),
  F('schnitzel', 'שניצל עוף', 'Chicken schnitzel', 'meat', 'meat', 'protein', 260, 18, 14, 15, u(110, 'שניצל', 'שניצלים', 'schnitzel', 'schnitzels')),
  F('turkey_deli', 'פסטרמה הודו', 'Turkey deli slices', 'meat', 'meat', 'protein', 100, 18, 3, 1.5, SLICE(15)),
  F('chicken_soup', 'מרק עוף', 'Chicken soup', 'meat', 'meat', 'veg', 40, 3, 4, 1.3, u(300, 'קערה', 'קערות', 'bowl', 'bowls')),
  // Protein – fish (parve)
  F('salmon', 'סלמון', 'Salmon', 'parve', 'fish', 'protein', 206, 22, 0, 12),
  F('white_fish', 'פילה דג לבן (מושט/אמנון)', 'White fish fillet', 'parve', 'fish', 'protein', 128, 26, 0, 2.7),
  F('tuna_can', 'טונה במים', 'Canned tuna in water', 'parve', 'canned', 'protein', 116, 26, 0, 1, u(110, 'קופסה', 'קופסאות', 'can', 'cans')),
  // Protein – eggs / dairy / plant
  F('egg', 'ביצה', 'Egg', 'parve', 'eggs', 'protein', 143, 12.6, 0.7, 9.5, u(55, 'ביצה', 'ביצים', 'egg', 'eggs')),
  F('cottage', "קוטג' 5%", 'Cottage cheese 5%', 'dairy', 'dairy', 'protein', 97, 11, 1.5, 5, TBSP(30)),
  F('white_cheese', 'גבינה לבנה 5%', 'Quark / white cheese 5%', 'dairy', 'dairy', 'protein', 95, 9.5, 3.5, 5, TBSP(30)),
  F('yellow_cheese', 'גבינה צהובה 9%', 'Light yellow cheese 9%', 'dairy', 'dairy', 'protein', 215, 30, 1, 9, SLICE(20)),
  F('feta', 'בולגרית 5%', 'Light feta 5%', 'dairy', 'dairy', 'protein', 130, 16, 2, 5, TBSP(25)),
  F('greek_yogurt', 'יוגורט יווני 0%', 'Greek yogurt 0%', 'dairy', 'dairy', 'protein', 57, 10, 3.6, 0.4, u(150, 'גביע', 'גביעים', 'cup', 'cups')),
  F('yogurt', 'יוגורט טבעי 3%', 'Plain yogurt 3%', 'dairy', 'dairy', 'protein', 61, 3.5, 4.7, 3.3, u(200, 'גביע', 'גביעים', 'cup', 'cups')),
  F('protein_yogurt', 'יוגורט חלבון', 'High-protein yogurt', 'dairy', 'dairy', 'protein', 60, 10, 4, 0.5, u(150, 'גביע', 'גביעים', 'cup', 'cups')),
  F('milk', 'חלב 3%', 'Milk 3%', 'dairy', 'dairy', 'other', 60, 3.3, 4.7, 3, CUP(240)),
  F('milk_low', 'חלב 1%', 'Milk 1%', 'dairy', 'dairy', 'other', 42, 3.4, 5, 1, CUP(240)),
  F('tofu', 'טופו', 'Tofu', 'parve', 'other', 'protein', 76, 8, 1.9, 4.8),
  F('lentils', 'עדשים מבושלות', 'Cooked lentils', 'parve', 'dry', 'protein', 116, 9, 20, 0.4, CUP(200)),
  F('chickpeas', 'גרגרי חומוס מבושלים', 'Cooked chickpeas', 'parve', 'canned', 'protein', 164, 8.9, 27, 2.6, TBSP(20)),
  F('hummus', 'חומוס (ממרח)', 'Hummus spread', 'parve', 'other', 'fat', 250, 7, 12, 19, TBSP(30)),
  F('tahini', 'טחינה מוכנה', 'Prepared tahini', 'parve', 'oils', 'fat', 280, 8, 8, 25, TBSP(25)),
  // Carbs
  F('rice', 'אורז לבן מבושל', 'Cooked white rice', 'parve', 'dry', 'carb', 130, 2.7, 28, 0.3),
  F('brown_rice', 'אורז מלא מבושל', 'Cooked brown rice', 'parve', 'dry', 'carb', 123, 2.7, 25.6, 1),
  F('pasta', 'פסטה מבושלת', 'Cooked pasta', 'parve', 'dry', 'carb', 158, 5.8, 31, 0.9),
  F('ptitim', 'פתיתים מבושלים', 'Cooked ptitim', 'parve', 'dry', 'carb', 160, 5.5, 32, 0.6),
  F('couscous', 'קוסקוס מבושל', 'Cooked couscous', 'parve', 'dry', 'carb', 112, 3.8, 23, 0.2),
  F('bulgur', 'בורגול מבושל', 'Cooked bulgur', 'parve', 'dry', 'carb', 83, 3.1, 18.6, 0.2),
  F('quinoa', 'קינואה מבושלת', 'Cooked quinoa', 'parve', 'dry', 'carb', 120, 4.4, 21.3, 1.9),
  F('potato', 'תפוח אדמה', 'Potato', 'parve', 'veg', 'carb', 87, 1.9, 20, 0.1, u(150, 'תפוח אדמה', 'תפוחי אדמה', 'potato', 'potatoes')),
  F('sweet_potato', 'בטטה', 'Sweet potato', 'parve', 'veg', 'carb', 90, 2, 20.7, 0.2, u(200, 'בטטה', 'בטטות', 'sweet potato', 'sweet potatoes')),
  F('bread_whole', 'לחם מלא', 'Whole-wheat bread', 'parve', 'bakery', 'carb', 245, 10, 41, 3.5, SLICE(30)),
  F('bread_light', 'לחם קל', 'Light bread', 'parve', 'bakery', 'carb', 190, 9, 33, 2, SLICE(25)),
  F('pita', 'פיתה', 'Pita', 'parve', 'bakery', 'carb', 275, 9, 55, 1.2, u(85, 'פיתה', 'פיתות', 'pita', 'pitas')),
  F('tortilla', 'טורטייה', 'Tortilla wrap', 'parve', 'bakery', 'carb', 300, 8, 50, 8, u(60, 'טורטייה', 'טורטיות', 'wrap', 'wraps')),
  F('challah', 'חלה', 'Challah', 'parve', 'bakery', 'carb', 290, 9, 50, 6, SLICE(40)),
  F('oats', 'שיבולת שועל', 'Rolled oats', 'parve', 'dry', 'carb', 389, 17, 66, 7, TBSP(10)),
  F('rice_cakes', 'פריכיות אורז', 'Rice cakes', 'parve', 'snacks', 'carb', 387, 8, 81, 2.8, u(9, 'פריכייה', 'פריכיות', 'rice cake', 'rice cakes')),
  // Vegetables
  F('cucumber', 'מלפפון', 'Cucumber', 'parve', 'veg', 'veg', 15, 0.7, 3.6, 0.1, u(120, 'מלפפון', 'מלפפונים', 'cucumber', 'cucumbers')),
  F('tomato', 'עגבנייה', 'Tomato', 'parve', 'veg', 'veg', 18, 0.9, 3.9, 0.2, u(120, 'עגבנייה', 'עגבניות', 'tomato', 'tomatoes')),
  F('pepper', 'פלפל', 'Bell pepper', 'parve', 'veg', 'veg', 26, 1, 6, 0.3, u(150, 'פלפל', 'פלפלים', 'pepper', 'peppers')),
  F('lettuce', 'חסה', 'Lettuce', 'parve', 'veg', 'veg', 15, 1.4, 2.9, 0.2),
  F('carrot', 'גזר', 'Carrot', 'parve', 'veg', 'veg', 41, 0.9, 9.6, 0.2, u(70, 'גזר', 'גזרים', 'carrot', 'carrots')),
  F('broccoli', 'ברוקולי', 'Broccoli', 'parve', 'frozen', 'veg', 35, 2.4, 7.2, 0.4),
  F('cauliflower', 'כרובית', 'Cauliflower', 'parve', 'frozen', 'veg', 25, 1.9, 5, 0.3),
  F('zucchini', 'קישוא', 'Zucchini', 'parve', 'veg', 'veg', 17, 1.2, 3.1, 0.3, u(200, 'קישוא', 'קישואים', 'zucchini', 'zucchinis')),
  F('onion', 'בצל', 'Onion', 'parve', 'veg', 'veg', 40, 1.1, 9.3, 0.1, u(110, 'בצל', 'בצלים', 'onion', 'onions')),
  F('mushrooms', 'פטריות', 'Mushrooms', 'parve', 'veg', 'veg', 22, 3.1, 3.3, 0.3),
  F('eggplant', 'חציל', 'Eggplant', 'parve', 'veg', 'veg', 25, 1, 6, 0.2),
  F('green_beans', 'שעועית ירוקה', 'Green beans', 'parve', 'frozen', 'veg', 31, 1.8, 7, 0.2),
  F('mixed_veg', 'תערובת ירקות קפואים', 'Frozen mixed vegetables', 'parve', 'frozen', 'veg', 60, 3, 12, 0.5),
  F('cabbage', 'כרוב', 'Cabbage', 'parve', 'veg', 'veg', 25, 1.3, 5.8, 0.1),
  F('pumpkin', 'דלעת', 'Pumpkin / squash', 'parve', 'veg', 'veg', 45, 1, 12, 0.1),
  F('tomato_sauce', 'רסק / רוטב עגבניות', 'Tomato sauce', 'parve', 'canned', 'veg', 30, 1.4, 6, 0.2),
  F('veg_soup', 'מרק ירקות', 'Vegetable soup', 'parve', 'veg', 'veg', 35, 1.2, 6, 0.8, u(300, 'קערה', 'קערות', 'bowl', 'bowls')),
  F('lentil_soup', 'מרק עדשים', 'Lentil soup', 'parve', 'dry', 'protein', 80, 5, 12, 1.5, u(350, 'קערה', 'קערות', 'bowl', 'bowls')),
  F('israeli_salad', 'סלט ירקות קצוץ', 'Chopped vegetable salad', 'parve', 'veg', 'veg', 22, 1, 4.5, 0.2),
  F('spinach', 'תרד', 'Spinach', 'parve', 'frozen', 'veg', 23, 2.9, 3.6, 0.4),
  F('pickles', 'מלפפון חמוץ', 'Pickles', 'parve', 'canned', 'veg', 12, 0.5, 2, 0.2, u(40, 'מלפפון', 'מלפפונים', 'pickle', 'pickles')),
  // Fruit
  F('apple', 'תפוח', 'Apple', 'parve', 'fruit', 'fruit', 52, 0.3, 14, 0.2, u(180, 'תפוח', 'תפוחים', 'apple', 'apples')),
  F('banana', 'בננה', 'Banana', 'parve', 'fruit', 'fruit', 89, 1.1, 23, 0.3, u(120, 'בננה', 'בננות', 'banana', 'bananas')),
  F('orange', 'תפוז', 'Orange', 'parve', 'fruit', 'fruit', 47, 0.9, 12, 0.1, u(150, 'תפוז', 'תפוזים', 'orange', 'oranges')),
  F('clementine', 'קלמנטינה', 'Clementine', 'parve', 'fruit', 'fruit', 53, 0.8, 13, 0.2, u(75, 'קלמנטינה', 'קלמנטינות', 'clementine', 'clementines')),
  F('strawberries', 'תותים', 'Strawberries', 'parve', 'fruit', 'fruit', 32, 0.7, 7.7, 0.3, CUP(150)),
  F('grapes', 'ענבים', 'Grapes', 'parve', 'fruit', 'fruit', 69, 0.7, 18, 0.2, CUP(150)),
  F('watermelon', 'אבטיח', 'Watermelon', 'parve', 'fruit', 'fruit', 30, 0.6, 7.6, 0.2, SLICE(300)),
  F('dates', 'תמר', 'Dates', 'parve', 'fruit', 'fruit', 277, 1.8, 75, 0.2, u(8, 'תמר', 'תמרים', 'date', 'dates')),
  // Fats
  F('olive_oil', 'שמן זית', 'Olive oil', 'parve', 'oils', 'fat', 884, 0, 0, 100, TSP(5)),
  F('avocado', 'אבוקדו', 'Avocado', 'parve', 'fruit', 'fat', 160, 2, 8.5, 14.7, u(40, 'רבע אבוקדו', 'רבעי אבוקדו', 'quarter avocado', 'quarter avocados')),
  F('almonds', 'שקדים', 'Almonds', 'parve', 'snacks', 'fat', 579, 21, 22, 50, u(15, 'חופן', 'חופנים', 'handful', 'handfuls')),
  F('peanut_butter', 'חמאת בוטנים', 'Peanut butter', 'parve', 'dry', 'fat', 588, 25, 20, 50, TBSP(16)),
  F('olives', 'זיתים', 'Olives', 'parve', 'canned', 'fat', 115, 0.8, 6, 10.7, u(3, 'זית', 'זיתים', 'olive', 'olives')),
  // Treats & snacks
  F('dark_choc', 'שוקולד מריר', 'Dark chocolate', 'parve', 'snacks', 'treat', 550, 6, 46, 35, u(5, 'קובייה', 'קוביות', 'square', 'squares')),
  F('milk_choc', 'שוקולד חלב', 'Milk chocolate', 'dairy', 'snacks', 'treat', 535, 7.6, 59, 30, u(5, 'קובייה', 'קוביות', 'square', 'squares')),
  F('popcorn', 'פופקורן (ללא חמאה)', 'Air-popped popcorn', 'parve', 'snacks', 'treat', 387, 13, 78, 4.5, CUP(8)),
  F('ice_pop', 'קרטיב פירות', 'Fruit ice pop', 'parve', 'frozen', 'treat', 80, 0, 20, 0, u(70, 'קרטיב', 'קרטיבים', 'ice pop', 'ice pops')),
  F('pretzels', 'בייגלה קטן', 'Mini pretzels', 'parve', 'snacks', 'treat', 380, 10, 80, 3, u(25, 'שקית קטנה', 'שקיות קטנות', 'small bag', 'small bags')),
  F('granola_bar', 'חטיף דגנים קטן', 'Small cereal bar', 'parve', 'snacks', 'treat', 400, 6, 70, 11, u(20, 'חטיף', 'חטיפים', 'bar', 'bars')),
  F('cake', 'עוגה', 'Cake', 'parve', 'bakery', 'treat', 380, 5, 52, 17, SLICE(50)),
  F('coffee', 'קפה', 'Coffee', 'parve', 'dry', 'other', 2, 0.1, 0, 0, CUP(240)),
  F('soy_drink', 'משקה סויה (ללא סוכר)', 'Soy drink (unsweetened)', 'parve', 'dairy', 'other', 33, 3.3, 0.6, 1.8, CUP(240)),
  F('oat_drink', 'משקה שיבולת שועל', 'Oat drink', 'parve', 'dairy', 'other', 45, 0.3, 7, 1.5, CUP(240)),
];

// Fibre and free sugar per 100 g (USDA FoodData Central / typical Israeli labels). Lactose and whole-fruit sugar are not "free sugar" (WHO).
const FIB_FS: Record<string, [number, number]> = {
  schnitzel: [0.8, 0.5], turkey_deli: [0, 2], chicken_soup: [0.5, 0], tofu: [0.3, 0], lentils: [7.9, 0], chickpeas: [7.6, 0], hummus: [6, 0], tahini: [4, 0],
  protein_yogurt: [0, 2], rice: [0.4, 0], brown_rice: [1.6, 0], pasta: [1.8, 0], ptitim: [1.5, 0], couscous: [1.4, 0], bulgur: [4.5, 0], quinoa: [2.8, 0],
  potato: [1.8, 0], sweet_potato: [3.3, 0], bread_whole: [6.5, 3], bread_light: [7, 2], pita: [2.2, 1], tortilla: [3, 1.5], challah: [2, 8], oats: [10, 0], rice_cakes: [4, 0],
  cucumber: [0.5, 0], tomato: [1.2, 0], pepper: [2.1, 0], lettuce: [1.3, 0], carrot: [2.8, 0], broccoli: [3.3, 0], cauliflower: [2, 0], zucchini: [1, 0], onion: [1.7, 0],
  mushrooms: [1, 0], eggplant: [3, 0], green_beans: [3.2, 0], mixed_veg: [4, 0], cabbage: [2.5, 0], pumpkin: [1, 0], tomato_sauce: [1.5, 1], veg_soup: [1.5, 0],
  lentil_soup: [3, 0], pickles: [1.2, 0], apple: [2.4, 0], banana: [2.6, 0], orange: [2.4, 0], clementine: [1.7, 0], strawberries: [2, 0], grapes: [0.9, 0],
  watermelon: [0.4, 0], dates: [6.7, 0], avocado: [6.7, 0], almonds: [12.5, 0], peanut_butter: [6, 5], olives: [3.2, 0], dark_choc: [8, 24], milk_choc: [3.4, 50],
  israeli_salad: [1.6, 0], spinach: [2.2, 0], popcorn: [14.5, 0], ice_pop: [0, 18], pretzels: [3, 2], granola_bar: [4, 25], cake: [1, 30],
};
for (const f of FOODS) { const x = FIB_FS[f.id]; f.fib = x?.[0] ?? 0; f.fs = x?.[1] ?? 0; }

export const FOOD_BY_ID: Record<string, Food> = Object.fromEntries(FOODS.map((f) => [f.id, f]));

export const DEPT_ORDER: Dept[] = ['veg', 'fruit', 'meat', 'fish', 'dairy', 'eggs', 'bakery', 'dry', 'canned', 'frozen', 'oils', 'snacks', 'other'];
export const DEPT_LABEL: Record<Dept, { he: string; en: string }> = {
  veg: { he: 'ירקות', en: 'Vegetables' }, fruit: { he: 'פירות', en: 'Fruit' }, meat: { he: 'בשר ועוף', en: 'Meat & poultry' },
  fish: { he: 'דגים', en: 'Fish' }, dairy: { he: 'מוצרי חלב', en: 'Dairy' }, eggs: { he: 'ביצים', en: 'Eggs' },
  bakery: { he: 'לחם ומאפים', en: 'Bakery' }, dry: { he: 'מוצרים יבשים', en: 'Dry goods' }, canned: { he: 'שימורים', en: 'Canned' },
  frozen: { he: 'קפואים', en: 'Frozen' }, oils: { he: 'שמנים ורטבים', en: 'Oils & sauces' }, snacks: { he: 'חטיפים', en: 'Snacks' }, other: { he: 'שונות', en: 'Other' },
};
