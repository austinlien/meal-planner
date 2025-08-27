import { useEffect, useState } from "react";
import { fetchRecipes } from "../data/recipes";
import type { Recipe, RecipeFilters } from "../types";

export function useRecipes(filters: RecipeFilters) {
  const [data, setData] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchRecipes(filters)
      .then((r) => { if (!cancelled) setData(r); })
      .catch((e) => { if (!cancelled) setError(e.message); })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [filters]);

  return { data, loading, error };
}
