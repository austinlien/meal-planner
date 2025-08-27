import type { Recipe, RecipeFilters, DietTag, MealTag } from "../types";
import MOCK from "./recipes.mock.json";

// Flip to API later by setting VITE_USE_API=true in a .env file
const USE_API = import.meta.env.VITE_USE_API === "true";

export async function fetchRecipes(filters: RecipeFilters): Promise<Recipe[]> {
  return USE_API ? fetchFromApi(filters) : fetchFromMock(filters);
}

// ----- Mock path -----
async function fetchFromMock(filters: RecipeFilters): Promise<Recipe[]> {
  const q = (filters.query || "").toLowerCase();
  return (MOCK as Recipe[]).filter((r) =>
    (!filters.meal || r.tags.includes(filters.meal)) &&
    (!filters.diet?.length || filters.diet.every((d) => r.diet?.includes(d))) &&
    (!filters.maxTimeMin || (r.timeMin ?? 999) <= filters.maxTimeMin) &&
    (!q || r.name.toLowerCase().includes(q))
  );
}

// ----- API path (for later) -----
export interface ApiRecipe {
  id: string | number;
  title: string;
  mealTags?: MealTag[];
  dietTags?: DietTag[];
  nutrition?: { calories?: number; protein_g?: number };
  readyInMinutes?: number;
  image?: string;
  ingredients?: string[];
}
export interface ApiRecipesResponse {
  items: ApiRecipe[];
}

async function fetchFromApi(filters: RecipeFilters): Promise<Recipe[]> {
  const params = new URLSearchParams();
  if (filters.query) params.set("q", filters.query);
  if (filters.meal) params.set("meal", filters.meal);
  if (filters.diet?.length) params.set("diet", filters.diet.join(","));
  if (filters.maxTimeMin) params.set("maxTime", String(filters.maxTimeMin));

  const res = await fetch(`/api/recipes?${params.toString()}`);
  if (!res.ok) throw new Error("Recipe API failed");
  const data: ApiRecipesResponse = await res.json();
  return data.items.map(mapApiToRecipe);
}

function mapApiToRecipe(it: ApiRecipe): Recipe {
  return {
    id: String(it.id),
    name: it.title,
    tags: it.mealTags ?? [],
    diet: it.dietTags ?? [],
    calories: it.nutrition?.calories,
    protein: it.nutrition?.protein_g,
    timeMin: it.readyInMinutes,
    imageUrl: it.image,
    ingredients: it.ingredients ?? [],
  };
}
