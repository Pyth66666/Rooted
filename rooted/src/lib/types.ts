// Shared shapes for the photo scanner and its result view.

export interface ProductResult {
  id?: string;
  name: string;
  brand: string;
  category: string;
  summary: string;
  bestFor: string[];
  consider: string[];
  ingredientsRaw?: string;
  normalizedIngredients?: string[];
  lowConfidence?: boolean;
  ingredients: IngredientAnalysis[];
}

export interface IngredientAnalysis {
  name: string;
  category: string;
  description: string;
  detail: string;
}
