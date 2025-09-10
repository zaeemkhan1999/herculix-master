// OpenAI GPT-4 integration for intelligent meal generation

import { MealPlanConfig, Meal, MacroTargets, FoodItem } from '../types.ts';
import { searchUSDAFoods, convertUSDAToInternalFormat, getUSDAFoodDetails } from './usda-api.ts';

const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY');
const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';

interface OpenAIMealSuggestion {
  meal_name: string;
  foods: Array<{
    name: string;
    portion_grams: number;
    search_query?: string;
  }>;
  prep_instructions: string;
  timing_notes: string;
}

/**
 * Generate a meal using GPT-4 based on requirements
 */
export async function generateMealWithGPT(
  mealType: string,
  mealTime: string,
  targetMacros: MacroTargets,
  config: MealPlanConfig,
  isTrainingDay: boolean,
  dayNumber: number
): Promise<Meal> {
  if (!OPENAI_API_KEY) {
    throw new Error('OpenAI API key not configured');
  }

  try {
    // Step 1: Get meal structure from GPT-4
    const mealSuggestion = await getMealSuggestionFromGPT(
      mealType,
      mealTime,
      targetMacros,
      config,
      isTrainingDay,
      dayNumber
    );

    // Step 2: Search for actual foods in USDA database
    const foods = await searchAndMatchFoods(mealSuggestion.foods);

    // Step 3: Adjust portions to match target macros
    const adjustedFoods = await adjustPortionsWithGPT(foods, targetMacros, mealType);

    // Step 4: Calculate final totals
    const mealTotals = calculateMealTotals(adjustedFoods);

    return {
      meal_name: mealSuggestion.meal_name,
      meal_type: mealType,
      time: mealTime,
      foods: adjustedFoods,
      meal_totals: mealTotals,
      prep_instructions: mealSuggestion.prep_instructions,
      timing_notes: mealSuggestion.timing_notes,
      confidence_score: 0.9
    };

  } catch (error) {
    console.error('Error generating meal with GPT:', error);
    throw error;
  }
}

/**
 * Get meal suggestion from GPT-4
 */
async function getMealSuggestionFromGPT(
  mealType: string,
  mealTime: string,
  targetMacros: MacroTargets,
  config: MealPlanConfig,
  isTrainingDay: boolean,
  dayNumber: number
): Promise<OpenAIMealSuggestion> {
  const systemPrompt = `You are an expert nutritionist and meal planner. Create specific, practical meals that match macro targets precisely. Always suggest real, whole foods that can be found in the USDA database. Avoid brand names unless necessary.`;

  const userPrompt = `Create a ${mealType} meal for day ${dayNumber} with these requirements:

Target Macros:
- Calories: ${targetMacros.calories}
- Protein: ${targetMacros.protein}g
- Carbs: ${targetMacros.carbs}g
- Fat: ${targetMacros.fat}g

User Profile:
- Weight: ${config.userStats.weight_kg}kg
- Goal: ${config.goalType || 'maintenance'}
- Fitness Level: ${config.userStats.fitness_level}
- Training Day: ${isTrainingDay ? 'Yes' : 'No'}
- Meal Time: ${mealTime}
- Dietary Restrictions: ${config.dietaryRestrictions.join(', ') || 'None'}

Return a JSON object with:
{
  "meal_name": "Creative but descriptive name",
  "foods": [
    {
      "name": "Specific food name (as it would appear in USDA)",
      "portion_grams": portion size in grams,
      "search_query": "Optional: specific search term for USDA if name is complex"
    }
  ],
  "prep_instructions": "Step by step preparation",
  "timing_notes": "When and why to eat this meal"
}

Guidelines:
- Use 3-6 different foods per meal
- Be specific with food names (e.g., "chicken breast, boneless, skinless" not just "chicken")
- Include vegetables in lunch and dinner
- For pre-workout: emphasize carbs, moderate protein, low fat
- For post-workout: high protein, high carbs, low fat
- Make meals practical and easy to prepare
- Vary meals throughout the week`;

  const response = await fetch(OPENAI_API_URL, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${OPENAI_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: 'gpt-4-turbo-preview',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.7,
      max_tokens: 1000,
      response_format: { type: 'json_object' }
    })
  });

  if (!response.ok) {
    throw new Error(`OpenAI API error: ${response.status}`);
  }

  const data = await response.json();
  const content = data.choices[0].message.content;
  
  try {
    return JSON.parse(content) as OpenAIMealSuggestion;
  } catch (error) {
    console.error('Failed to parse GPT response:', content);
    throw new Error('Invalid meal suggestion format from GPT');
  }
}

/**
 * Search and match foods from USDA database
 */
async function searchAndMatchFoods(
  suggestedFoods: Array<{ name: string; portion_grams: number; search_query?: string }>
): Promise<FoodItem[]> {
  const matchedFoods: FoodItem[] = [];

  for (const suggestion of suggestedFoods) {
    try {
      // Use search query if provided, otherwise use food name
      const searchTerm = suggestion.search_query || suggestion.name;
      
      // Search USDA database
      const searchResult = await searchUSDAFoods(searchTerm, 5);
      
      if (searchResult.foods.length === 0) {
        console.warn(`No USDA match found for: ${searchTerm}`);
        continue;
      }

      // Get the best match (highest score)
      const bestMatch = searchResult.foods[0];
      
      // Get detailed nutrition data
      const detailedFood = await getUSDAFoodDetails(bestMatch.fdcId);
      const internalFood = convertUSDAToInternalFormat(detailedFood);

      // Calculate macros for the suggested portion
      const portionMultiplier = suggestion.portion_grams / 100;
      
      matchedFoods.push({
        fdc_id: internalFood.fdc_id,
        food_name: internalFood.food_name,
        description: internalFood.description,
        portion_grams: suggestion.portion_grams,
        calories: Math.round(internalFood.calories * portionMultiplier),
        protein: Math.round(internalFood.protein * portionMultiplier * 10) / 10,
        carbs: Math.round(internalFood.carbs * portionMultiplier * 10) / 10,
        fat: Math.round(internalFood.fat * portionMultiplier * 10) / 10,
        fiber: internalFood.fiber ? Math.round(internalFood.fiber * portionMultiplier * 10) / 10 : 0,
        sugar: internalFood.sugar ? Math.round(internalFood.sugar * portionMultiplier * 10) / 10 : 0,
        sodium: internalFood.sodium ? Math.round(internalFood.sodium * portionMultiplier) : 0
      });

    } catch (error) {
      console.error(`Error matching food "${suggestion.name}":`, error);
    }
  }

  return matchedFoods;
}

/**
 * Adjust portions using GPT to match target macros
 */
async function adjustPortionsWithGPT(
  foods: FoodItem[],
  targetMacros: MacroTargets,
  mealType: string
): Promise<FoodItem[]> {
  // Calculate current totals
  const currentTotals = calculateMealTotals(foods);
  
  // If already close enough (within 10%), return as is
  if (
    Math.abs(currentTotals.calories - targetMacros.calories) / targetMacros.calories < 0.1 &&
    Math.abs(currentTotals.protein - targetMacros.protein) / targetMacros.protein < 0.1
  ) {
    return foods;
  }

  // Ask GPT to adjust portions
  const adjustmentPrompt = `Adjust the portion sizes to match target macros precisely.

Current foods and portions:
${foods.map(f => `- ${f.food_name}: ${f.portion_grams}g (${f.calories}cal, ${f.protein}g protein, ${f.carbs}g carbs, ${f.fat}g fat)`).join('\n')}

Current totals: ${currentTotals.calories}cal, ${currentTotals.protein}g protein, ${currentTotals.carbs}g carbs, ${currentTotals.fat}g fat

Target macros: ${targetMacros.calories}cal, ${targetMacros.protein}g protein, ${targetMacros.carbs}g carbs, ${targetMacros.fat}g fat

Return a JSON array with adjusted portions:
[
  {
    "food_name": "exact food name from above",
    "new_portion_grams": adjusted portion size
  }
]

Guidelines:
- Keep portions realistic (20-300g for most foods)
- Maintain meal balance
- Prioritize hitting protein and calorie targets`;

  try {
    const response = await fetch(OPENAI_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [
          { role: 'user', content: adjustmentPrompt }
        ],
        temperature: 0.3,
        max_tokens: 500,
        response_format: { type: 'json_object' }
      })
    });

    if (!response.ok) {
      console.error('Failed to adjust portions with GPT');
      return foods;
    }

    const data = await response.json();
    const adjustments = JSON.parse(data.choices[0].message.content);

    // Apply adjustments
    return foods.map(food => {
      const adjustment = adjustments.find((a: any) => 
        a.food_name.toLowerCase() === food.food_name.toLowerCase()
      );
      
      if (adjustment && adjustment.new_portion_grams) {
        const portionMultiplier = adjustment.new_portion_grams / food.portion_grams;
        return {
          ...food,
          portion_grams: adjustment.new_portion_grams,
          calories: Math.round(food.calories * portionMultiplier),
          protein: Math.round(food.protein * portionMultiplier * 10) / 10,
          carbs: Math.round(food.carbs * portionMultiplier * 10) / 10,
          fat: Math.round(food.fat * portionMultiplier * 10) / 10,
          fiber: food.fiber ? Math.round(food.fiber * portionMultiplier * 10) / 10 : 0,
          sugar: food.sugar ? Math.round(food.sugar * portionMultiplier * 10) / 10 : 0,
          sodium: food.sodium ? Math.round(food.sodium * portionMultiplier) : 0
        };
      }
      
      return food;
    });

  } catch (error) {
    console.error('Error adjusting portions:', error);
    return foods;
  }
}

/**
 * Calculate meal totals from foods
 */
function calculateMealTotals(foods: FoodItem[]): MacroTargets {
  return foods.reduce((totals, food) => ({
    calories: totals.calories + food.calories,
    protein: totals.protein + food.protein,
    carbs: totals.carbs + food.carbs,
    fat: totals.fat + food.fat
  }), { calories: 0, protein: 0, carbs: 0, fat: 0 });
}

/**
 * Generate creative meal variations using GPT
 */
export async function generateMealVariations(
  baseMeal: Meal,
  count: number = 3
): Promise<Meal[]> {
  const prompt = `Create ${count} variations of this meal, keeping similar macros:

Base meal: ${baseMeal.meal_name}
Foods: ${baseMeal.foods.map(f => `${f.food_name} (${f.portion_grams}g)`).join(', ')}
Macros: ${baseMeal.meal_totals.calories}cal, ${baseMeal.meal_totals.protein}g protein

Create variations by:
- Swapping proteins (chicken→turkey, beef→fish)
- Changing cooking methods
- Using different vegetables
- Varying seasonings/cuisines

Return JSON array of meal names and food swaps.`;

  // Implementation would follow similar pattern as above
  // For now, return empty array
  return [];
}

/**
 * Get meal prep tips from GPT
 */
export async function getMealPrepTips(
  meals: Meal[],
  durationDays: number
): Promise<string> {
  const mealList = meals.map(m => `${m.meal_name}: ${m.foods.map(f => f.food_name).join(', ')}`).join('\n');
  
  const prompt = `Provide meal prep tips for these meals over ${durationDays} days:

${mealList}

Include:
- What to prep in advance
- Storage tips
- Time-saving strategies
- Shopping list organization`;

  // Would implement full GPT call
  return "Meal prep tips will be generated here.";
}