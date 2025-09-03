export type Macros = {
  kcal: number;
  protein: number; // grams
  carbs: number;   // grams
  fat: number;     // grams
};

export type FoodItem = {
  id?: string;
  name: string;
  brand?: string;
  ean?: string;
  grams: number; // portion size in grams
  per100g: Macros; // nutritional info per 100g
  source: 'vision' | 'barcode' | 'manual' | 'api' | 'mock';
};

export type Meal = {
  id?: string;
  userId: string;
  takenAt: string; // ISO timestamp
  photoUrl?: string;
  items: FoodItem[];
  totals: Macros;
  confidence: number; // 0..1
};

export type DailyTotals = {
  date: string; // YYYY-MM-DD
  totals: Macros;
  goals?: Macros;
};

export type Suggestion = {
  items: FoodItem[];
  totals: Macros;
  confidence: number;
};

export const zeroMacros: Macros = { kcal: 0, protein: 0, carbs: 0, fat: 0 };

export function addMacros(a: Macros, b: Macros): Macros {
  return {
    kcal: a.kcal + b.kcal,
    protein: a.protein + b.protein,
    carbs: a.carbs + b.carbs,
    fat: a.fat + b.fat,
  };
}

export function macrosForPortion(per100g: Macros, grams: number): Macros {
  const f = grams / 100;
  return {
    kcal: Math.round(per100g.kcal * f),
    protein: Math.round(per100g.protein * f * 10) / 10,
    carbs: Math.round(per100g.carbs * f * 10) / 10,
    fat: Math.round(per100g.fat * f * 10) / 10,
  };
}

