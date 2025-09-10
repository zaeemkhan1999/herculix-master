// Template management and food selection utilities

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';
import { MealTemplate, USDAFood, FoodItem, MacroTargets, MealStructure, Meal } from '../types.ts';
import { calculateMacros, scaleFoodPortions } from './macros.ts';
import { getTimingNotes } from './structure.ts';

/**
 * Fetch meal template from database
 */
export async function fetchTemplate(
  supabaseClient: ReturnType<typeof createClient>,
  templateKey: string
): Promise<MealTemplate | null> {
  const { data, error } = await supabaseClient
    .from('meal_templates')
    .select('*')
    .eq('template_key', templateKey)
    .eq('is_active', true)
    .single();
  
  if (error || !data) {
    console.error(`Failed to fetch template ${templateKey}:`, error);
    return null;
  }
  
  return data as MealTemplate;
}

/**
 * Fetch USDA foods by IDs
 */
export async function fetchUSDAFoods(
  supabaseClient: ReturnType<typeof createClient>,
  fdcIds: number[]
): Promise<Map<number, USDAFood>> {
  const { data, error } = await supabaseClient
    .from('usda_foods')
    .select('*')
    .in('fdc_id', fdcIds);
  
  if (error) {
    console.error('Failed to fetch USDA foods:', error);
    return new Map();
  }
  
  const foodMap = new Map<number, USDAFood>();
  (data || []).forEach(food => {
    foodMap.set(food.fdc_id, food as USDAFood);
  });
  
  return foodMap;
}

/**
 * Build meal from template
 */
export async function buildMealFromTemplate(
  supabaseClient: ReturnType<typeof createClient>,
  mealStructure: MealStructure,
  targetMacros: MacroTargets
): Promise<Meal | null> {
  if (!mealStructure.template) {
    return null;
  }
  
  // Fetch template
  const template = await fetchTemplate(supabaseClient, mealStructure.template);
  if (!template) {
    return null;
  }
  
  // Fetch all foods in template
  const fdcIds = template.base_foods.map(f => f.fdc_id);
  const usdaFoods = await fetchUSDAFoods(supabaseClient, fdcIds);
  
  // Build initial food list with base portions
  const foods: Array<{ fdc_id: number; portion_grams: number; macros: MacroTargets }> = [];
  
  for (const baseFood of template.base_foods) {
    const usdaFood = usdaFoods.get(baseFood.fdc_id);
    if (!usdaFood) continue;
    
    const macros = calculateMacros(
      {
        calories: usdaFood.calories,
        protein: usdaFood.protein,
        carbs: usdaFood.carbs,
        fat: usdaFood.fat
      },
      baseFood.portion_grams
    );
    
    foods.push({
      fdc_id: baseFood.fdc_id,
      portion_grams: baseFood.portion_grams,
      macros
    });
  }
  
  // Scale portions to match target macros
  const scaledFoods = scaleFoodPortions(foods, targetMacros);
  
  // Convert to final food items
  const foodItems: FoodItem[] = scaledFoods.map(scaledFood => {
    const usdaFood = usdaFoods.get(scaledFood.fdc_id)!;
    return {
      fdc_id: scaledFood.fdc_id,
      food_name: usdaFood.food_name,
      description: usdaFood.description,
      portion_grams: scaledFood.portion_grams,
      calories: scaledFood.macros.calories,
      protein: scaledFood.macros.protein,
      carbs: scaledFood.macros.carbs,
      fat: scaledFood.macros.fat,
      fiber: usdaFood.fiber ? Math.round(usdaFood.fiber * (scaledFood.portion_grams / 100) * 10) / 10 : 0,
      sugar: usdaFood.sugar ? Math.round(usdaFood.sugar * (scaledFood.portion_grams / 100) * 10) / 10 : 0,
      sodium: usdaFood.sodium ? Math.round(usdaFood.sodium * (scaledFood.portion_grams / 100)) : 0
    };
  });
  
  // Calculate meal totals
  const mealTotals = foodItems.reduce((acc, food) => ({
    calories: acc.calories + food.calories,
    protein: acc.protein + food.protein,
    carbs: acc.carbs + food.carbs,
    fat: acc.fat + food.fat
  }), { calories: 0, protein: 0, carbs: 0, fat: 0 });
  
  return {
    meal_name: template.meal_name,
    meal_type: mealStructure.meal_type,
    time: mealStructure.time,
    foods: foodItems,
    meal_totals: mealTotals,
    prep_instructions: template.prep_instructions,
    timing_notes: template.timing_notes || getTimingNotes(mealStructure.meal_type, mealStructure.time),
    confidence_score: 0.95 // High confidence for template-based meals
  };
}

/**
 * Generate custom meal when no template is available
 */
export async function generateCustomMeal(
  supabaseClient: ReturnType<typeof createClient>,
  mealType: string,
  mealTime: string,
  targetMacros: MacroTargets,
  dietaryRestrictions: string[]
): Promise<Meal> {
  // Define food selection criteria based on meal type
  const mealProfiles: Record<string, { categories: string[]; proteinRatio: number }> = {
    breakfast: { categories: ['Eggs', 'Dairy', 'Grains', 'Fruits'], proteinRatio: 0.3 },
    lunch: { categories: ['Poultry', 'Beef', 'Grains', 'Vegetables'], proteinRatio: 0.35 },
    dinner: { categories: ['Seafood', 'Poultry', 'Vegetables'], proteinRatio: 0.4 },
    snack: { categories: ['Nuts', 'Dairy', 'Fruits'], proteinRatio: 0.25 },
    pre_workout: { categories: ['Grains', 'Fruits'], proteinRatio: 0.15 },
    post_workout: { categories: ['Dairy', 'Poultry', 'Grains'], proteinRatio: 0.4 }
  };
  
  const profile = mealProfiles[mealType] || mealProfiles.snack;
  
  // Fetch foods from preferred categories
  const { data: foods, error } = await supabaseClient
    .from('usda_foods')
    .select('*')
    .in('food_category', profile.categories)
    .limit(50);
  
  if (error || !foods || foods.length === 0) {
    // Fallback meal if database query fails
    return {
      meal_name: `Custom ${mealType}`,
      meal_type: mealType,
      time: mealTime,
      foods: [],
      meal_totals: { calories: 0, protein: 0, carbs: 0, fat: 0 },
      prep_instructions: 'Prepare according to your preferences.',
      timing_notes: getTimingNotes(mealType, mealTime),
      confidence_score: 0.5
    };
  }
  
  // Simple food selection algorithm
  const selectedFoods: FoodItem[] = [];
  let currentMacros = { calories: 0, protein: 0, carbs: 0, fat: 0 };
  
  // Sort foods by protein content for protein-focused meals
  const sortedFoods = [...foods].sort((a, b) => b.protein - a.protein);
  
  // Select primary protein source
  const proteinTarget = targetMacros.protein * profile.proteinRatio;
  for (const food of sortedFoods) {
    if (currentMacros.protein >= proteinTarget) break;
    
    // Calculate portion to reach protein target
    const portionGrams = Math.min(
      200, // Max portion
      Math.round((proteinTarget - currentMacros.protein) / food.protein * 100)
    );
    
    if (portionGrams < 20) continue; // Skip tiny portions
    
    const foodMacros = calculateMacros(
      { calories: food.calories, protein: food.protein, carbs: food.carbs, fat: food.fat },
      portionGrams
    );
    
    selectedFoods.push({
      fdc_id: food.fdc_id,
      food_name: food.food_name,
      description: food.description,
      portion_grams: portionGrams,
      ...foodMacros,
      fiber: food.fiber ? Math.round(food.fiber * (portionGrams / 100) * 10) / 10 : 0,
      sugar: food.sugar ? Math.round(food.sugar * (portionGrams / 100) * 10) / 10 : 0,
      sodium: food.sodium ? Math.round(food.sodium * (portionGrams / 100)) : 0
    });
    
    currentMacros.calories += foodMacros.calories;
    currentMacros.protein += foodMacros.protein;
    currentMacros.carbs += foodMacros.carbs;
    currentMacros.fat += foodMacros.fat;
    
    if (selectedFoods.length >= 1) break; // One main protein source
  }
  
  // Add carb sources if needed
  const carbFoods = foods.filter(f => f.food_category === 'Grains' || f.food_category === 'Fruits');
  for (const food of carbFoods) {
    if (currentMacros.carbs >= targetMacros.carbs * 0.8) break;
    
    const portionGrams = Math.min(
      150,
      Math.round((targetMacros.carbs - currentMacros.carbs) / food.carbs * 100)
    );
    
    if (portionGrams < 20) continue;
    
    const foodMacros = calculateMacros(
      { calories: food.calories, protein: food.protein, carbs: food.carbs, fat: food.fat },
      portionGrams
    );
    
    selectedFoods.push({
      fdc_id: food.fdc_id,
      food_name: food.food_name,
      description: food.description,
      portion_grams: portionGrams,
      ...foodMacros
    });
    
    currentMacros.calories += foodMacros.calories;
    currentMacros.protein += foodMacros.protein;
    currentMacros.carbs += foodMacros.carbs;
    currentMacros.fat += foodMacros.fat;
    
    if (selectedFoods.length >= 3) break;
  }
  
  // Add vegetables
  const vegFoods = foods.filter(f => f.food_category === 'Vegetables');
  if (vegFoods.length > 0 && selectedFoods.length < 4) {
    const veg = vegFoods[Math.floor(Math.random() * vegFoods.length)];
    const portionGrams = 100; // Standard vegetable portion
    
    const foodMacros = calculateMacros(
      { calories: veg.calories, protein: veg.protein, carbs: veg.carbs, fat: veg.fat },
      portionGrams
    );
    
    selectedFoods.push({
      fdc_id: veg.fdc_id,
      food_name: veg.food_name,
      description: veg.description,
      portion_grams: portionGrams,
      ...foodMacros
    });
    
    currentMacros.calories += foodMacros.calories;
    currentMacros.protein += foodMacros.protein;
    currentMacros.carbs += foodMacros.carbs;
    currentMacros.fat += foodMacros.fat;
  }
  
  return {
    meal_name: `Custom ${mealType.charAt(0).toUpperCase() + mealType.slice(1)}`,
    meal_type: mealType,
    time: mealTime,
    foods: selectedFoods,
    meal_totals: currentMacros,
    prep_instructions: generatePrepInstructions(selectedFoods),
    timing_notes: getTimingNotes(mealType, mealTime),
    confidence_score: 0.75
  };
}

/**
 * Generate prep instructions based on foods
 */
function generatePrepInstructions(foods: FoodItem[]): string {
  const instructions: string[] = [];
  
  // Group by cooking method
  const proteins = foods.filter(f => f.protein > 10);
  const carbs = foods.filter(f => f.carbs > 20);
  const veggies = foods.filter(f => f.food_name.toLowerCase().includes('vegetable') || 
                                   ['broccoli', 'spinach', 'carrot', 'pepper', 'tomato', 'lettuce', 'kale', 'asparagus']
                                   .some(v => f.food_name.toLowerCase().includes(v)));
  
  if (proteins.length > 0) {
    instructions.push(`Cook ${proteins.map(p => p.food_name).join(' and ')} according to preference.`);
  }
  
  if (carbs.length > 0) {
    instructions.push(`Prepare ${carbs.map(c => c.food_name).join(' and ')} as directed.`);
  }
  
  if (veggies.length > 0) {
    instructions.push(`Steam or sauté ${veggies.map(v => v.food_name).join(' and ')}.`);
  }
  
  if (instructions.length === 0) {
    instructions.push('Prepare all ingredients according to your preferences.');
  }
  
  instructions.push('Season to taste and serve.');
  
  return instructions.join(' ');
}