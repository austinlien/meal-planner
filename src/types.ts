export type DietTag =
  | "vegan"
  | "vegetarian"
  | "gluten-free"
  | "dairy-free"
  | "high-protein";

export type MealTag = "breakfast" | "lunch" | "dinner" | "snack";

export interface Recipe {
  id: string;
  name: string;
  tags: MealTag[];      // breakfast/lunch/dinner/snack
  diet?: DietTag[];     // vegan, etc.
  calories?: number;
  protein?: number;     // grams
  timeMin?: number;     // prep time
  imageUrl?: string;
  ingredients: string[];
}

export interface RecipeFilters {
  query?: string;
  diet?: DietTag[];
  meal?: MealTag | null;
  maxTimeMin?: number;
}
