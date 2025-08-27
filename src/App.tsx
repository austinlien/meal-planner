import { useEffect, useMemo, useState } from "react";
import type { Recipe, RecipeFilters, DietTag, MealTag } from "./types";
import { fetchRecipes } from "./data/recipes";
import { useLocalStorage } from "./hooks/useLocalStorage";

import {
  AppBar,
  Badge,
  Box,
  Button,
  Chip,
  Container,
  CssBaseline,
  Divider,
  Drawer,
  IconButton,
  InputLabel,
  List,
  ListItem,
  ListItemText,
  MenuItem,
  Select,
  Snackbar,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Toolbar,
  Typography,
  Card,
  CardContent,
  CardActions,
} from "@mui/material";
import type { SelectChangeEvent } from "@mui/material";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import ShoppingCartIcon from "@mui/icons-material/ShoppingCart";
import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import ClearAllIcon from "@mui/icons-material/ClearAll";

const MEAL_TAGS: MealTag[] = ["breakfast", "lunch", "dinner", "snack"];
const DIET_TAGS: DietTag[] = ["vegan", "vegetarian", "gluten-free", "dairy-free", "high-protein"];

// --- helpers to normalize ingredient text so “Chicken ” == “chicken” ---
function normalizeIngredient(s: string) {
  return s.trim().toLowerCase();
}

type PackDict = Record<string, { name: string; qty: number }>;

export default function App() {
  // recipes + filters
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [meal, setMeal] = useState<MealTag | null>(null);
  const [diet, setDiet] = useState<DietTag[]>([]);
  const [query, setQuery] = useState("");
  const [maxTimeMin, setMaxTimeMin] = useState<number | "">("");

  // persist filters between refreshes (optional but nice)
  const [savedFilters, setSavedFilters] = useLocalStorage<RecipeFilters>("filters", {
    meal: null,
    diet: [],
    query: "",
    maxTimeMin: undefined,
  });
  useEffect(() => {
    // load saved filters on first mount
    setMeal((savedFilters.meal as MealTag | null) ?? null);
    setDiet(savedFilters.diet ?? []);
    setQuery(savedFilters.query ?? "");
    setMaxTimeMin(savedFilters.maxTimeMin ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    setSavedFilters({
      meal,
      diet,
      query,
      maxTimeMin: maxTimeMin === "" ? undefined : Number(maxTimeMin),
    });
  }, [diet, meal, maxTimeMin, query, setSavedFilters]);

  const filters: RecipeFilters = useMemo(
    () => ({ meal, diet, query, maxTimeMin: maxTimeMin === "" ? undefined : Number(maxTimeMin) }),
    [meal, diet, query, maxTimeMin]
  );

  useEffect(() => {
    let cancel = false;
    setLoading(true);
    fetchRecipes(filters)
      .then((data) => {
        if (!cancel) setRecipes(data);
      })
      .catch((e) => {
        if (!cancel) setError(e.message);
      })
      .finally(() => {
        if (!cancel) setLoading(false);
      });
    return () => {
      cancel = true;
    };
  }, [filters]);

  const handleMeal = (_event: React.MouseEvent<HTMLElement>, value: MealTag | null) => {
    setMeal(value);
  };
  const toggleDiet = (t: DietTag) =>
    setDiet((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
  const clearFilters = () => {
    setQuery("");
    setMeal(null);
    setDiet([]);
    setMaxTimeMin("");
  };

  // --- Packlist state (persisted) ---
  const [pack, setPack] = useLocalStorage<PackDict>("packlist", {});
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [snack, setSnack] = useState<string | null>(null);

  const packCount = Object.values(pack).reduce((sum, it) => sum + it.qty, 0);

  function addRecipeToPacklist(r: Recipe) {
    setPack((prev) => {
      const next = { ...prev };
      for (const ing of r.ingredients) {
        const key = normalizeIngredient(ing);
        const name = ing.trim();
        if (!next[key]) next[key] = { name, qty: 0 };
        next[key].qty += 1;
      }
      return next;
    });
    setSnack(`Added ingredients from "${r.name}"`);
  }

  function inc(key: string) {
    setPack((prev) => {
      const next = { ...prev };
      if (next[key]) next[key].qty += 1;
      return next;
    });
  }

  function dec(key: string) {
    setPack((prev) => {
      const next = { ...prev };
      if (next[key]) {
        next[key].qty -= 1;
        if (next[key].qty <= 0) delete next[key];
      }
      return next;
    });
  }

  function removeItem(key: string) {
    setPack((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  function clearPack() {
    setPack({});
  }

  return (
    <Box sx={{ bgcolor: "background.default", minHeight: "100vh" }}>
      <CssBaseline />

      {/* App bar with cart button */}
      <AppBar position="sticky" elevation={0}>
        <Toolbar sx={{ display: "flex", gap: 2 }}>
          <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 700 }}>
            Meal Planner
          </Typography>
          <IconButton color="inherit" onClick={() => setDrawerOpen(true)}>
            <Badge color="secondary" badgeContent={packCount} max={99}>
              <ShoppingCartIcon />
            </Badge>
          </IconButton>
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ py: 3 }}>
        <Stack spacing={3}>
          {/* Controls row */}
          <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap" useFlexGap>
            <Box sx={{ minWidth: 260, flex: "1 1 260px" }}>
              <TextField
                size="small"
                label="Search recipes"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                fullWidth
              />
            </Box>

            <Box>
              <InputLabel id="time-label" sx={{ fontSize: 12, mb: 0.5 }}>
                Max time
              </InputLabel>
              <Select
                labelId="time-label"
                size="small"
                value={maxTimeMin}
                onChange={(e: SelectChangeEvent<typeof maxTimeMin>) => {
                  const v = e.target.value;
                  setMaxTimeMin(v === "" ? "" : Number(v));
                }}
                sx={{ minWidth: 150 }}
              >
                <MenuItem value="">Any time</MenuItem>
                <MenuItem value={10}>≤ 10 min</MenuItem>
                <MenuItem value={20}>≤ 20 min</MenuItem>
                <MenuItem value={30}>≤ 30 min</MenuItem>
              </Select>
            </Box>

            <Button variant="outlined" onClick={clearFilters}>
              Clear filters
            </Button>
          </Stack>

          {/* Meal filter */}
          <Stack spacing={1}>
            <Typography variant="subtitle2" color="text.secondary">
              Meal
            </Typography>
            <ToggleButtonGroup value={meal} exclusive onChange={handleMeal} size="small" color="primary">
              {MEAL_TAGS.map((t) => (
                <ToggleButton key={t} value={t} sx={{ textTransform: "capitalize" }}>
                  {t}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
          </Stack>

          {/* Diet filter */}
          <Stack spacing={1}>
            <Typography variant="subtitle2" color="text.secondary">
              Diet
            </Typography>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              {DIET_TAGS.map((t) => {
                const active = diet.includes(t);
                return (
                  <Chip
                    key={t}
                    label={t}
                    onClick={() => toggleDiet(t)}
                    color={active ? "primary" : "default"}
                    variant={active ? "filled" : "outlined"}
                    sx={{ textTransform: "capitalize" }}
                  />
                );
              })}
            </Stack>
          </Stack>

          <Divider />

          {/* Results */}
          {loading && <Typography>Loading…</Typography>}
          {error && <Typography color="error">Error: {error}</Typography>}

          {!loading && !error && (
            <Box
              sx={{
                display: "grid",
                gap: 2,
                gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(3, 1fr)" },
              }}
            >
              {recipes.map((r) => (
                <Card key={r.id} variant="outlined" sx={{ height: "100%" }}>
                  <CardContent>
                    <Stack direction="row" justifyContent="space-between" alignItems="start">
                      <Typography variant="h6" fontWeight={600}>
                        {r.name}
                      </Typography>
                      {typeof r.timeMin === "number" && (
                        <Stack direction="row" spacing={0.5} alignItems="center">
                          <AccessTimeIcon sx={{ fontSize: 16, color: "text.secondary" }} />
                          <Typography variant="caption" color="text.secondary">
                            {r.timeMin} min
                          </Typography>
                        </Stack>
                      )}
                    </Stack>

                    <Typography mt={0.5} variant="body2" color="text.secondary">
                      {r.tags.join(" • ")}
                      {r.calories ? ` • ${r.calories} kcal` : ""}
                      {r.protein ? ` • ${r.protein}g protein` : ""}
                    </Typography>

                    {!!r.diet?.length && (
                      <Stack direction="row" spacing={1} mt={1} flexWrap="wrap" useFlexGap>
                        {r.diet.map((d) => (
                          <Chip key={d} size="small" label={d} variant="outlined" />
                        ))}
                      </Stack>
                    )}

                    <Typography mt={1} variant="caption" color="text.secondary" sx={{ letterSpacing: 0.6 }}>
                      INGREDIENTS
                    </Typography>
                    <Stack component="ul" mt={0.5} spacing={0.25} sx={{ pl: 2 }}>
                      {r.ingredients.map((ing) => (
                        <Typography component="li" key={ing} variant="body2">
                          {ing}
                        </Typography>
                      ))}
                    </Stack>
                  </CardContent>
                  <CardActions>
                    <Button fullWidth variant="outlined" onClick={() => addRecipeToPacklist(r)}>
                      Add to packlist
                    </Button>
                  </CardActions>
                </Card>
              ))}
            </Box>
          )}
        </Stack>
      </Container>

      {/* Packlist Drawer */}
      <Drawer anchor="right" open={drawerOpen} onClose={() => setDrawerOpen(false)}>
        <Box sx={{ width: 360, p: 2 }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between">
            <Typography variant="h6" fontWeight={700}>
              Packlist ({packCount})
            </Typography>
            <Button
              size="small"
              color="error"
              startIcon={<ClearAllIcon />}
              onClick={clearPack}
              disabled={packCount === 0}
            >
              Clear
            </Button>
          </Stack>
          <Divider sx={{ my: 2 }} />
          {packCount === 0 ? (
            <Typography color="text.secondary">No items yet—add ingredients from a recipe.</Typography>
          ) : (
            <List dense>
              {Object.entries(pack).map(([key, item]) => (
                <ListItem key={key} sx={{ gap: 1 }}>
                  <ListItemText
                    primary={item.name}
                    secondary={item.qty > 1 ? `x${item.qty}` : undefined}
                  />
                  <Stack direction="row" spacing={0.5}>
                    <IconButton size="small" onClick={() => dec(key)} aria-label="decrease">
                      <RemoveIcon fontSize="small" />
                    </IconButton>
                    <IconButton size="small" onClick={() => inc(key)} aria-label="increase">
                      <AddIcon fontSize="small" />
                    </IconButton>
                    <IconButton size="small" color="error" onClick={() => removeItem(key)} aria-label="remove">
                      <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                  </Stack>
                </ListItem>
              ))}
            </List>
          )}
        </Box>
      </Drawer>

      {/* Add confirmation */}
      <Snackbar
        open={!!snack}
        autoHideDuration={1600}
        onClose={() => setSnack(null)}
        message={snack ?? ""}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      />
    </Box>
  );
}
