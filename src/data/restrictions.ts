// Dietary restrictions & allergens. SAFETY-CRITICAL.
// Every food MUST have an explicit entry here (a unit test fails otherwise), so a new food can never slip through untagged.
//   al  = contains (allergen is an ingredient)
//   may = may contain / common cross-contact in Israeli products ("עלול להכיל") – treated as FORBIDDEN for allergies (strict)
//   an  = animal origin (for vegetarian / vegan)
//   preg = not recommended in pregnancy (reason)

export type Allergen = 'gluten' | 'dairy' | 'egg' | 'peanut' | 'treenut' | 'sesame' | 'soy' | 'fish' | 'shellfish' | 'mustard' | 'celery';
export type Animal = 'meat' | 'fish' | 'egg' | 'dairy' | 'honey';
export type Diet = 'all' | 'pescatarian' | 'vegetarian' | 'vegan';
export type LifeStage = 'none' | 'pregnant' | 'breastfeeding';
export interface Tags { al?: Allergen[]; may?: Allergen[]; an?: Animal[]; preg?: string }

export const ALLERGENS: { id: Allergen; he: string; en: string }[] = [
  { id: 'gluten', he: 'גלוטן (חיטה, שעורה, שיפון, שיבולת שועל)', en: 'Gluten (wheat, barley, rye, oats)' },
  { id: 'dairy', he: 'חלב ומוצריו (כולל לקטוז)', en: 'Milk & dairy (incl. lactose)' },
  { id: 'egg', he: 'ביצים', en: 'Eggs' },
  { id: 'peanut', he: 'בוטנים', en: 'Peanuts' },
  { id: 'treenut', he: 'אגוזים ושקדים', en: 'Tree nuts & almonds' },
  { id: 'sesame', he: 'שומשום (כולל טחינה וחומוס)', en: 'Sesame (incl. tahini & hummus)' },
  { id: 'soy', he: 'סויה (כולל טופו)', en: 'Soy (incl. tofu)' },
  { id: 'fish', he: 'דגים', en: 'Fish' },
  { id: 'shellfish', he: 'רכיכות וסרטנים', en: 'Shellfish' },
  { id: 'mustard', he: 'חרדל', en: 'Mustard' },
  { id: 'celery', he: 'סלרי', en: 'Celery' },
];

const M: Animal[] = ['meat'], FI: Animal[] = ['fish'], D: Animal[] = ['dairy'], E: Animal[] = ['egg'];
export const FOOD_TAGS: Record<string, Tags> = {
  chicken_breast: { an: M }, chicken_thigh: { an: M }, turkey_breast: { an: M }, ground_beef: { an: M },
  schnitzel: { an: ['meat', 'egg'], al: ['gluten', 'egg'], may: ['sesame', 'soy'] },
  turkey_deli: { an: M, may: ['soy', 'mustard'], preg: 'deli' },
  chicken_soup: { an: M, al: ['celery'], may: ['gluten', 'soy'] },
  salmon: { an: FI, al: ['fish'] }, white_fish: { an: FI, al: ['fish'] }, tuna_can: { an: FI, al: ['fish'] },
  egg: { an: E, al: ['egg'] },
  cottage: { an: D, al: ['dairy'] }, white_cheese: { an: D, al: ['dairy'] }, yellow_cheese: { an: D, al: ['dairy'] },
  feta: { an: D, al: ['dairy'], preg: 'soft-cheese' },
  greek_yogurt: { an: D, al: ['dairy'] }, yogurt: { an: D, al: ['dairy'] }, protein_yogurt: { an: D, al: ['dairy'] },
  milk: { an: D, al: ['dairy'] }, milk_low: { an: D, al: ['dairy'] },
  tofu: { al: ['soy'] }, lentils: {}, chickpeas: {},
  hummus: { al: ['sesame'] }, tahini: { al: ['sesame'] },
  rice: {}, brown_rice: {}, quinoa: {}, potato: {}, sweet_potato: {},
  pasta: { al: ['gluten'], may: ['egg', 'soy'] }, ptitim: { al: ['gluten'], may: ['egg'] }, couscous: { al: ['gluten'] }, bulgur: { al: ['gluten'] },
  bread_whole: { al: ['gluten'], may: ['sesame', 'soy', 'egg', 'dairy'] }, bread_light: { al: ['gluten'], may: ['sesame', 'soy', 'egg', 'dairy'] },
  pita: { al: ['gluten'], may: ['sesame', 'soy'] }, tortilla: { al: ['gluten'], may: ['soy', 'dairy'] },
  challah: { an: E, al: ['gluten', 'egg'], may: ['sesame', 'soy', 'dairy'] },
  oats: { al: ['gluten'] },
  rice_cakes: { may: ['sesame', 'gluten'] },
  cucumber: {}, tomato: {}, pepper: {}, lettuce: {}, carrot: {}, broccoli: {}, cauliflower: {}, zucchini: {}, onion: {}, mushrooms: {}, eggplant: {},
  green_beans: {}, mixed_veg: {}, cabbage: {}, pumpkin: {}, tomato_sauce: {}, spinach: {}, israeli_salad: {},
  veg_soup: { al: ['celery'], may: ['gluten', 'soy'] }, lentil_soup: { al: ['celery'], may: ['gluten'] },
  pickles: { may: ['mustard'] },
  apple: {}, banana: {}, orange: {}, clementine: {}, strawberries: {}, grapes: {}, watermelon: {}, dates: {},
  olive_oil: {}, avocado: {}, olives: {},
  almonds: { al: ['treenut'], may: ['peanut', 'sesame'] },
  peanut_butter: { al: ['peanut'], may: ['treenut', 'sesame'] },
  dark_choc: { al: ['soy'], may: ['dairy', 'treenut', 'peanut', 'gluten'] },
  milk_choc: { an: D, al: ['dairy', 'soy'], may: ['treenut', 'peanut', 'gluten', 'egg'] },
  popcorn: {}, ice_pop: {},
  pretzels: { al: ['gluten'], may: ['sesame', 'soy'] },
  granola_bar: { an: ['honey'], al: ['gluten'], may: ['treenut', 'peanut', 'soy', 'sesame', 'dairy'] },
  cake: { an: E, al: ['gluten', 'egg'], may: ['treenut', 'peanut', 'dairy', 'soy', 'sesame'] },
  coffee: {},
  soy_drink: { al: ['soy'] }, oat_drink: { al: ['gluten'] },
};

/** Eating-out presets: what such a dish typically contains. Always shown with "check with the restaurant". */
export const OUT_TAGS: Record<string, Tags> = {
  cafe_breakfast: { an: ['egg', 'dairy'], al: ['egg', 'dairy', 'gluten'], may: ['sesame', 'soy', 'treenut'] },
  cafe_salad: { an: ['dairy'], al: ['dairy'], may: ['gluten', 'egg', 'treenut', 'sesame', 'mustard'] },
  sushi: { an: ['fish'], al: ['fish', 'soy', 'gluten', 'sesame'], may: ['shellfish', 'egg'], preg: 'raw-fish' },
  pizza: { an: ['dairy'], al: ['gluten', 'dairy'], may: ['egg', 'soy'] },
  pasta_rest: { an: ['dairy', 'egg'], al: ['gluten', 'dairy', 'egg'], may: ['treenut'] },
  shawarma: { an: ['meat'], al: ['gluten', 'sesame'], may: ['soy', 'mustard', 'egg'] },
  falafel: { al: ['gluten', 'sesame'], may: ['soy'] },
  burger: { an: ['meat', 'egg'], al: ['gluten', 'sesame', 'mustard', 'egg'], may: ['soy', 'dairy'] },
  grill: { an: ['meat'], al: ['sesame', 'gluten'], may: ['soy', 'mustard', 'celery'] },
  asian: { an: ['meat'], al: ['soy', 'gluten', 'sesame'], may: ['peanut', 'egg', 'shellfish', 'fish'] },
};

export interface Restrictions { diet: Diet; allergies: Allergen[]; kosher: boolean; lifeStage: LifeStage; trimester: 1 | 2 | 3 }

const forbiddenAnimals = (d: Diet): Animal[] =>
  d === 'vegan' ? ['meat', 'fish', 'egg', 'dairy', 'honey'] : d === 'vegetarian' ? ['meat', 'fish'] : d === 'pescatarian' ? ['meat'] : [];

/** Why a tagged item is not allowed, or null if it is safe. Unknown items (no tags) are NOT allowed when any restriction is active. */
export function violation(tags: Tags | undefined, r: Restrictions): string | null {
  const active = r.diet !== 'all' || r.allergies.length > 0 || r.lifeStage === 'pregnant';
  if (!tags) return active ? 'unknown' : null;
  for (const a of forbiddenAnimals(r.diet)) if (tags.an?.includes(a)) return `diet:${a}`;
  for (const a of r.allergies) if (tags.al?.includes(a) || tags.may?.includes(a)) return `allergen:${a}`;
  if (r.lifeStage === 'pregnant' && tags.preg) return `pregnancy:${tags.preg}`;
  return null;
}
export const hasActiveRestrictions = (r: Restrictions) => r.diet !== 'all' || r.allergies.length > 0 || r.lifeStage !== 'none';
