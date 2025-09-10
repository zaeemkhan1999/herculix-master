import { USDA_FOOD_CACHE, MEAL_TEMPLATES } from './usdaCache';
import { 
  getOptimalMealTiming, 
  getMealMacroDistribution, 
  MEAL_TIMING_STRATEGIES 
} from './mealTiming';
import { supabase } from '../../config/supabase';
import { OPENAI_CONFIG, validateApiKey } from '../../config/openai';

// Calculate macros for a given portion using cached data
function calculateMacros(foodKey: keyof typeof USDA_FOOD_CACHE, portionInGrams: number) {
  const food = USDA_FOOD_CACHE[foodKey];
  const multiplier = portionInGrams / 100;
  
  return {
    calories: Math.round(food.per_100g.calories * multiplier),
    protein: Math.round(food.per_100g.protein * multiplier * 10) / 10,
    carbs: Math.round(food.per_100g.carbs * multiplier * 10) / 10,
    fat: Math.round(food.per_100g.fat * multiplier * 10) / 10
  };
}

// Update MealPlanConfig interface to include legacy timing strategy
type LegacyTimingStrategy = 'pre_post_workout';
type TimingStrategy = keyof typeof MEAL_TIMING_STRATEGIES | LegacyTimingStrategy;

interface MealPlanConfig {
  durationDays: number;
  mealsPerDay: number;
  targetCalories: number;
  targetProtein: number;
  targetCarbs: number;
  targetFat: number;
  dietaryRestrictions: string[];
  mealTimingStrategy: TimingStrategy;
  trainingDays: number[];
  userStats: {
    weight_kg: number;
    height_cm: number;
    age: number;
    gender: string;
    fitness_level: string;
  };
}

// Function to map legacy timing strategy to new system
function mapTimingStrategy(strategy: TimingStrategy): keyof typeof MEAL_TIMING_STRATEGIES {
  if (strategy === 'pre_post_workout') {
    return 'late_training';
  }
  return strategy;
}

// Simplified prompt for GPT-3.5 to generate basic meal structure
const SIMPLIFIED_PROMPT = (config: MealPlanConfig) => `
Create a ${config.durationDays}-day meal plan with ${config.mealsPerDay} meals per day.
Target: ${config.targetCalories} calories, ${config.targetProtein}g protein, ${config.targetCarbs}g carbs, ${config.targetFat}g fat
Restrictions: ${config.dietaryRestrictions.join(', ')}
Training days: ${config.trainingDays.join(', ')}

Return ONLY the JSON structure with meal names, types, and timing. No descriptions or instructions.
Example format:
{
  "days": [
    {
      "day": 1,
      "meals": [
        {
          "meal_type": "breakfast",
          "time": "08:00",
          "template": "high_protein_breakfast"
        }
      ]
    }
  ]
}`;

// Add macro distribution constants
const MACRO_DISTRIBUTION = {
  muscle_gain: {
    protein_per_kg: 2.2, // g/kg bodyweight
    fat_percentage: 25, // % of total calories
    minimum_protein: 200, // g
    minimum_carbs: 250, // g
    meal_distribution: {
      breakfast: { protein: 25, carbs: 20, fat: 20 }, // % of daily
      morning_snack: { protein: 15, carbs: 10, fat: 10 },
      lunch: { protein: 25, carbs: 25, fat: 25 },
      afternoon_snack: { protein: 10, carbs: 10, fat: 10 },
      pre_workout: { protein: 5, carbs: 15, fat: 5 },
      post_workout: { protein: 10, carbs: 15, fat: 5 },
      dinner: { protein: 10, carbs: 5, fat: 25 }
    }
  },
  fat_loss: {
    protein_per_kg: 2.4,
    fat_percentage: 30,
    minimum_protein: 180,
    minimum_carbs: 150,
    meal_distribution: {
      breakfast: { protein: 30, carbs: 25, fat: 15 },
      morning_snack: { protein: 15, carbs: 5, fat: 10 },
      lunch: { protein: 25, carbs: 30, fat: 30 },
      afternoon_snack: { protein: 10, carbs: 5, fat: 10 },
      pre_workout: { protein: 5, carbs: 15, fat: 5 },
      post_workout: { protein: 10, carbs: 15, fat: 5 },
      dinner: { protein: 5, carbs: 5, fat: 25 }
    }
  }
};

// Add function to calculate optimal macros based on body composition and goals
function calculateOptimalMacros(config: MealPlanConfig) {
  const { weight_kg } = config.userStats;
  const isTraining = config.trainingDays.includes(new Date().getDay());
  const profile = config.targetCalories > (weight_kg * 33) ? MACRO_DISTRIBUTION.muscle_gain : MACRO_DISTRIBUTION.fat_loss;

  // Calculate protein based on bodyweight
  const targetProtein = Math.max(
    profile.minimum_protein,
    Math.round(weight_kg * profile.protein_per_kg)
  );

  // Calculate fat based on total calories
  const targetFat = Math.max(
    Math.round((config.targetCalories * (profile.fat_percentage / 100)) / 9),
    Math.round(weight_kg * 0.8) // Minimum fat for hormone function
  );

  // Calculate remaining calories for carbs
  const proteinCalories = targetProtein * 4;
  const fatCalories = targetFat * 9;
  const remainingCalories = config.targetCalories - proteinCalories - fatCalories;
  const targetCarbs = Math.max(
    profile.minimum_carbs,
    Math.round(remainingCalories / 4)
  );

  return {
    protein: targetProtein,
    carbs: targetCarbs,
    fat: targetFat,
    distribution: profile.meal_distribution
  };
}

// Add function to optimize meal macros based on timing
function optimizeMealMacros(meal: any, config: MealPlanConfig, dailyMacros: any) {
  const { meal_type, time } = meal;
  const workoutTime = config.mealTimingStrategy === 'pre_post_workout' ? '17:00' : null;
  const isTrainingDay = config.trainingDays.includes(new Date().getDay());

  // Get base distribution for this meal type
  const baseDistribution = dailyMacros.distribution[meal_type] || {
    protein: 15,
    carbs: 15,
    fat: 15
  };

  // Adjust macros based on workout timing
  let adjustedDistribution = { ...baseDistribution };
  if (isTrainingDay && workoutTime) {
    const mealTime = new Date(`2000-01-01T${time}`);
    const workoutTimeObj = new Date(`2000-01-01T${workoutTime}`);
    const hoursDiff = (mealTime.getTime() - workoutTimeObj.getTime()) / (1000 * 60 * 60);

    if (hoursDiff >= -1 && hoursDiff <= 0) {
      // Pre-workout: Increase carbs, reduce fat
      adjustedDistribution.carbs *= 1.3;
      adjustedDistribution.fat *= 0.5;
    } else if (hoursDiff > 0 && hoursDiff <= 2) {
      // Post-workout: Increase protein and carbs
      adjustedDistribution.protein *= 1.2;
      adjustedDistribution.carbs *= 1.4;
      adjustedDistribution.fat *= 0.5;
    }
  }

  // Calculate target macros for this meal
  return {
    protein: Math.round((dailyMacros.protein * adjustedDistribution.protein) / 100),
    carbs: Math.round((dailyMacros.carbs * adjustedDistribution.carbs) / 100),
    fat: Math.round((dailyMacros.fat * adjustedDistribution.fat) / 100)
  };
}

// Function to generate basic meal structure using optimized timing
async function generateBaseMealStructure(config: MealPlanConfig) {
  try {
    const days = [];
    
    // Map legacy timing strategy to new system
    const timingStrategy = mapTimingStrategy(config.mealTimingStrategy);
    
    // Get optimal meal timing based on user's schedule
    const mealTiming = getOptimalMealTiming(
      timingStrategy,
      config.targetCalories > (config.userStats.weight_kg * 33) ? 'muscle_gain' : 'fat_loss',
      '17:00' // Default workout time, should come from user preferences
    );

    // Get meal types based on meals per day and timing strategy
    const getMealTypes = (mealsPerDay: number, strategy: keyof typeof MEAL_TIMING_STRATEGIES) => {
      const availableMeals = Object.keys(MEAL_TIMING_STRATEGIES[strategy]);
      if (mealsPerDay >= availableMeals.length) return availableMeals;
      
      // Prioritize meals based on strategy
      if (strategy === 'intermittent_fasting') {
        return availableMeals.slice(0, mealsPerDay); // Start from lunch
      }
      
      // For other strategies, ensure we have essential meals
      const essentialMeals = ['breakfast', 'lunch', 'dinner'];
      const optionalMeals = availableMeals.filter(meal => !essentialMeals.includes(meal));
      
      if (mealsPerDay <= 3) return essentialMeals.slice(0, mealsPerDay);
      
      return [
        ...essentialMeals,
        ...optionalMeals.slice(0, mealsPerDay - 3)
      ];
    };

    const mealTypes = getMealTypes(config.mealsPerDay, timingStrategy);

    // Generate structure for each day
    for (let day = 1; day <= config.durationDays; day++) {
      const isTrainingDay = config.trainingDays.includes(day % 7 || 7);
      const dayMeals = mealTypes.filter(type => {
        // Only include workout meals on training days
        if (type.includes('workout')) {
          return isTrainingDay;
        }
        return true;
      });

      // Calculate target macros for this day
      const dailyMacros = {
        protein: config.targetProtein,
        carbs: config.targetCarbs,
        fat: config.targetFat
      };

      // Generate meals with optimized timing and macros
      const meals = dayMeals.map(type => {
        const mealTime = mealTiming[type] || '12:00';
        const mealMacros = getMealMacroDistribution(
          mealTime,
          '17:00', // Default workout time
          config.targetCalories > (config.userStats.weight_kg * 33) ? 'muscle_gain' : 'fat_loss',
          dailyMacros
        );

        return {
          meal_type: type,
          time: mealTime,
          target_macros: mealMacros,
          template: MEAL_TEMPLATES[`${type}_template` as keyof typeof MEAL_TEMPLATES]
            ? `${type}_template`
            : type === 'breakfast' ? 'high_protein_breakfast'
            : type === 'post_workout' ? 'post_workout_shake'
            : type === 'lunch' ? 'muscle_building_lunch'
            : undefined
        };
      });

      days.push({
        day,
        is_training_day: isTrainingDay,
        meals: meals.sort((a, b) => timeToMinutes(a.time) - timeToMinutes(b.time)) // Sort by time
      });
    }

    return { days };
  } catch (error) {
    console.error('Error generating meal structure:', error);
    throw error;
  }
}

// Helper function to convert time string to minutes (moved from mealTiming.ts)
function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

// Add interfaces for meal data structures
interface FoodItem {
  key: string;
  portion: number;
  food_name: string;
  usda_id: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  per_100g: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
}

interface MealMacros {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

interface MealTemplate {
  meal_name: string;
  meal_type: string;
  foods: FoodItem[];
  meal_totals: MealMacros;
  prep_instructions: string;
  timing_notes: string;
}

// Update MEAL_TEMPLATES interface to match MealTemplate
interface MealTemplateBase {
  meal_name: string;
  meal_type: string;
  foods: Array<{
    key: string;
    portion: number;
  }>;
  prep_instructions?: string;
  timing_notes?: string;
}

// Update enrichMeal function to handle template merging
async function enrichMeal(mealStructure: any, config: MealPlanConfig): Promise<MealTemplate> {
  try {
    console.log(`🔧 enrichMeal called for meal type: ${mealStructure.meal_type}, template: ${mealStructure.template}`);
    
    const template = MEAL_TEMPLATES[mealStructure.template as keyof typeof MEAL_TEMPLATES] as MealTemplateBase;
    const targetMacros = mealStructure.target_macros;
    
    console.log(`📋 Template found:`, !!template);
    console.log(`🎯 Target macros:`, targetMacros);
  
  // No longer tracking supplements
  
  if (template) {
    console.log(`✅ Processing template with ${template.foods?.length || 0} foods`);
    
    // Adjust template portions to match target macros
    const adjustedFoods = template.foods.map(food => {
      const foodMacros = calculateMacros(food.key as keyof typeof USDA_FOOD_CACHE, food.portion);
      const scaleFactor = Math.min(
        targetMacros.protein / foodMacros.protein || 1,
        targetMacros.carbs / foodMacros.carbs || 1,
        targetMacros.fat / foodMacros.fat || 1
      );
      return {
        ...food,
        portion: Math.round(food.portion * scaleFactor)
      };
    });

    const macros = adjustedFoods.reduce((total, food) => {
      const foodMacros = calculateMacros(food.key as keyof typeof USDA_FOOD_CACHE, food.portion);
      return {
        calories: total.calories + foodMacros.calories,
        protein: Math.round((total.protein + foodMacros.protein) * 10) / 10,
        carbs: Math.round((total.carbs + foodMacros.carbs) * 10) / 10,
        fat: Math.round((total.fat + foodMacros.fat) * 10) / 10
      };
    }, { calories: 0, protein: 0, carbs: 0, fat: 0 });

    const enrichedFoods: FoodItem[] = adjustedFoods.map(food => ({
      key: food.key,
      portion: food.portion,
      ...USDA_FOOD_CACHE[food.key as keyof typeof USDA_FOOD_CACHE],
      ...calculateMacros(food.key as keyof typeof USDA_FOOD_CACHE, food.portion)
    }));

    // Create complete meal template
    console.log(`🍽️ Creating complete meal with name: ${template.meal_name}`);
    
    const completeMeal: MealTemplate = {
      meal_name: template.meal_name,
      meal_type: template.meal_type,
      foods: enrichedFoods,
      meal_totals: macros,
      prep_instructions: template.prep_instructions || "Prepare foods according to portion sizes. Combine and serve.",
      timing_notes: template.timing_notes || getTimingNotes(mealStructure.meal_type, mealStructure.time)
    };

    console.log(`✅ enrichMeal completed successfully for: ${completeMeal.meal_name}`);
    return completeMeal;
  }

    // If no template, generate custom meal based on target macros
    console.log(`⚠️ No template found, generating custom meal for: ${mealStructure.meal_type}`);
    return generateCustomMeal(mealStructure.meal_type, config, targetMacros);
    
  } catch (error) {
    console.error(`❌ Error in enrichMeal for ${mealStructure.meal_type}:`, error);
    console.error(`❌ enrichMeal error details:`, {
      error: error.message,
      stack: error.stack,
      mealStructure: JSON.stringify(mealStructure, null, 2)
    });
    
    // Return a basic fallback meal
    return {
      meal_name: `${mealStructure.meal_type} Meal`,
      meal_type: mealStructure.meal_type,
      foods: [],
      meal_totals: { calories: 0, protein: 0, carbs: 0, fat: 0 },
      prep_instructions: "Basic meal preparation",
      timing_notes: "Standard meal timing"
    };
  }
}

// Helper function to generate timing notes
function getTimingNotes(mealType: string, mealTime: string): string {
  if (mealType.includes('pre_workout')) {
    return 'Consume 30-60 minutes before training for optimal energy and performance';
  }
  if (mealType.includes('post_workout')) {
    return 'Consume immediately after training to maximize recovery and protein synthesis';
  }
  if (mealTime.startsWith('08')) {
    return 'Consume within 30 minutes of waking to kickstart metabolism';
  }
  if (mealTime.startsWith('22')) {
    return 'Consume 2-3 hours before bed for optimal overnight recovery';
  }
  return 'Consume as part of regular meal timing to maintain steady energy and nutrient levels';
}

// Update generateCustomMeal to use new types
function generateCustomMeal(
  mealType: string, 
  config: MealPlanConfig, 
  targetMacros: MealMacros
): MealTemplate {
  const mealTemplates = {
    breakfast: {
      proteins: ['egg_whole_raw', 'egg_white_raw', 'whey_protein_isolate'],
      carbs: ['oats_raw', 'banana_raw'],
      fats: ['almonds_raw'],
      vegetables: ['spinach_raw']
    },
    lunch: {
      proteins: ['chicken_breast_cooked'],
      carbs: ['rice_white_cooked', 'sweet_potato_raw'],
      fats: ['olive_oil'],
      vegetables: ['broccoli_raw', 'spinach_raw']
    },
    dinner: {
      proteins: ['chicken_breast_cooked'],
      carbs: ['rice_white_cooked', 'sweet_potato_raw'],
      fats: ['olive_oil', 'avocado_raw'],
      vegetables: ['broccoli_raw', 'spinach_raw']
    },
    pre_workout: {
      proteins: ['whey_protein_isolate'],
      carbs: ['banana_raw', 'oats_raw'],
      fats: [],
      vegetables: []
    },
    post_workout: {
      proteins: ['whey_protein_isolate'],
      carbs: ['banana_raw'],
      fats: [],
      vegetables: []
    },
    snack: {
      proteins: ['whey_protein_isolate'],
      carbs: ['banana_raw'],
      fats: ['almonds_raw'],
      vegetables: []
    }
  };

  const template = mealTemplates[mealType as keyof typeof mealTemplates] || mealTemplates.snack;
  const selectedFoods = [];
  
  // Select and portion foods to match target macros
  let remainingMacros = { ...targetMacros };

  // Add protein sources first
  while (remainingMacros.protein > 0 && template.proteins.length > 0) {
    const protein = template.proteins[Math.floor(Math.random() * template.proteins.length)];
    const portion = Math.min(
      200,
      Math.round((remainingMacros.protein * 100) / USDA_FOOD_CACHE[protein as keyof typeof USDA_FOOD_CACHE].per_100g.protein)
    );
    
    if (portion >= 25) {
      selectedFoods.push({ key: protein, portion });
      const macros = calculateMacros(protein as keyof typeof USDA_FOOD_CACHE, portion);
      remainingMacros.protein -= macros.protein;
      remainingMacros.carbs -= macros.carbs;
      remainingMacros.fat -= macros.fat;
    }
  }

  // Add carb sources
  while (remainingMacros.carbs > 0 && template.carbs.length > 0) {
    const carb = template.carbs[Math.floor(Math.random() * template.carbs.length)];
    const portion = Math.min(
      200,
      Math.round((remainingMacros.carbs * 100) / USDA_FOOD_CACHE[carb as keyof typeof USDA_FOOD_CACHE].per_100g.carbs)
    );
    
    if (portion >= 25) {
      selectedFoods.push({ key: carb, portion });
      const macros = calculateMacros(carb as keyof typeof USDA_FOOD_CACHE, portion);
      remainingMacros.protein -= macros.protein;
      remainingMacros.carbs -= macros.carbs;
      remainingMacros.fat -= macros.fat;
    }
  }

  // Add fat sources if needed and not around workout
  if (!mealType.includes('workout') && remainingMacros.fat > 0 && template.fats.length > 0) {
    const fat = template.fats[Math.floor(Math.random() * template.fats.length)];
    const portion = Math.min(
      50,
      Math.round((remainingMacros.fat * 100) / USDA_FOOD_CACHE[fat as keyof typeof USDA_FOOD_CACHE].per_100g.fat)
    );
    
    if (portion >= 5) {
      selectedFoods.push({ key: fat, portion });
    }
  }

  // Calculate final macros
  const mealMacros = selectedFoods.reduce((total, food) => {
    const macros = calculateMacros(food.key as keyof typeof USDA_FOOD_CACHE, food.portion);
    return {
      calories: total.calories + macros.calories,
      protein: Math.round((total.protein + macros.protein) * 10) / 10,
      carbs: Math.round((total.carbs + macros.carbs) * 10) / 10,
      fat: Math.round((total.fat + macros.fat) * 10) / 10
    };
  }, { calories: 0, protein: 0, carbs: 0, fat: 0 });

  const enrichedFoods: FoodItem[] = selectedFoods.map(food => ({
    key: food.key,
    portion: food.portion,
    ...USDA_FOOD_CACHE[food.key as keyof typeof USDA_FOOD_CACHE],
    ...calculateMacros(food.key as keyof typeof USDA_FOOD_CACHE, food.portion)
  }));

  return {
    meal_name: `Custom ${mealType.replace('_', ' ').charAt(0).toUpperCase() + mealType.slice(1)}`,
    meal_type: mealType,
    foods: enrichedFoods,
    meal_totals: mealMacros,
    prep_instructions: "Prepare foods according to portion sizes. Combine and serve.",
    timing_notes: getTimingNotes(mealType, mealType)
  };
}

// Supplement tracking removed as no longer needed

// Enhanced enrichMeal function with AI integration
async function enrichMealWithAI(meal: any, config: MealPlanConfig) {
  // Ensure meal has a proper name
  const mealName = meal.meal_name || `${meal.meal_type} Meal`;
  console.log(`🤖 === CALLING OpenAI API for meal: ${mealName} ===`);
  
  // First enrich with the existing logic
  const basicEnrichedMeal = await enrichMeal(meal, config);
  
  // Then enhance with AI if API key is available
  if (!validateApiKey()) {
    console.warn(`⚠️ No OpenAI API key found, using basic meal: ${mealName}`);
    return basicEnrichedMeal;
  }
  
  const OPENAI_API_KEY = OPENAI_CONFIG.API_KEY;

  try {
    console.log(`📡 Making OpenAI API request for: ${mealName}`);
    console.log(`💰 Using gpt-3.5-turbo for cost efficiency`);
    console.log(`🔑 API Key length: ${OPENAI_API_KEY?.length || 0}`);
    console.log(`🔍 About to call fetch API...`);
    console.log(`🌐 Fetch available:`, typeof fetch !== 'undefined');
    
    const foods = meal.foods || basicEnrichedMeal.foods || [];
    console.log(`🍽️ Foods for ${mealName}:`, foods.length, 'items');
    
    const systemPrompt = `You are an expert sports nutritionist specializing in bodybuilding. Create creative, detailed meal information optimized for muscle building and performance.`;
    
    const userPrompt = `Create enhanced details for this meal:

MEAL: ${mealName}
TIME: ${meal.time || '12:00'}
TYPE: ${meal.meal_type}

FOODS IN THIS MEAL:
${foods.map((food: any) => `- ${food.food_name}: ${food.portion}g (${food.calories}cal, ${food.protein}g protein, ${food.carbs}g carbs, ${food.fat}g fat)`).join('\n')}

GOAL: Muscle building and performance optimization
TOTAL CALORIES: ${meal.target_macros?.calories || basicEnrichedMeal.meal_totals?.calories || 0}

Create a JSON response with these exact fields:
{
  "name": "Create a creative, motivating meal name that reflects the goal and ingredients",
  "instructions": "Provide detailed, step-by-step cooking instructions including prep time, cooking methods, and presentation tips",
  "notes": "Explain the scientific rationale for this meal timing, ingredient choices, and how it supports muscle building goals"
}

Make the response engaging and motivating for a bodybuilder/fitness enthusiast.`;

    console.log(`🚀 About to make fetch request to OpenAI...`);
    
    const requestBody = {
      model: OPENAI_CONFIG.MODEL,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: OPENAI_CONFIG.TEMPERATURE,
      max_tokens: OPENAI_CONFIG.MAX_TOKENS,
    };
    
    console.log(`📤 Request body prepared, making API call...`);
    
    // Add timeout to prevent hanging
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), OPENAI_CONFIG.TIMEOUT_MS);
    
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify(requestBody),
      signal: controller.signal,
    });
    
    clearTimeout(timeoutId);
    console.log(`📬 Response received, status: ${response.status}`);

    if (!response.ok) {
      console.error(`❌ OpenAI API failed for ${mealName}: ${response.status}`);
      return basicEnrichedMeal;
    }

    const data = await response.json();
    
    // Log usage for cost tracking
    const tokens = data.usage?.total_tokens || 0;
    const cost = calculateCost(tokens);
    console.log(`💰 OpenAI API Usage for ${mealName}:`, {
      model: data.model,
      usage: data.usage,
      total_tokens: tokens,
      prompt_tokens: data.usage?.prompt_tokens || 0,
      completion_tokens: data.usage?.completion_tokens || 0,
      cost: `$${cost.toFixed(4)}`
    });
    
    // Track total usage for the entire meal plan (for now just log individual costs)
    console.log(`📊 Individual meal cost tracked: ${tokens} tokens, $${cost.toFixed(4)}`);
    
    if (!data.choices?.[0]?.message?.content) {
      console.error(`❌ Invalid OpenAI response for ${mealName}:`, data);
      return basicEnrichedMeal;
    }

    const rawContent = data.choices[0].message.content;
    console.log(`📝 OpenAI Raw Content for ${mealName}:`, rawContent);
    
    // Clean the content - OpenAI sometimes wraps JSON in markdown code blocks
    let cleanedContent = rawContent.trim();
    
    // Remove markdown code block markers if present
    if (cleanedContent.startsWith('```json')) {
      cleanedContent = cleanedContent.replace(/^```json\s*/, '').replace(/\s*```$/, '');
    } else if (cleanedContent.startsWith('```')) {
      cleanedContent = cleanedContent.replace(/^```\s*/, '').replace(/\s*```$/, '');
    }
    
    // Extract JSON object if there's extra text around it
    const jsonMatch = cleanedContent.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      cleanedContent = jsonMatch[0];
    }
    
    console.log(`🧹 Cleaned content for parsing:`, cleanedContent.substring(0, 200) + '...');

    try {
      const aiResult = JSON.parse(cleanedContent);
      console.log(`✅ OpenAI enhanced meal: "${aiResult.name}"`);
      
      // Merge AI enhancements with basic enriched meal
      return {
        ...basicEnrichedMeal,
        meal_name: aiResult.name || basicEnrichedMeal.meal_name,
        prep_instructions: aiResult.instructions || basicEnrichedMeal.prep_instructions,
        timing_notes: aiResult.notes || basicEnrichedMeal.timing_notes || 'Optimized for muscle building and performance.',
        ai_enhanced: true
      };
    } catch (parseError) {
      console.error(`❌ Failed to parse OpenAI response for ${mealName}:`, parseError);
      console.error('Raw content that failed to parse:', rawContent);
      console.error('Cleaned content that failed to parse:', cleanedContent);
      return basicEnrichedMeal;
    }
    
  } catch (error) {
    if (error.name === 'AbortError') {
      console.error(`⏰ OpenAI API timeout for ${mealName} (30 seconds)`);
    } else {
      console.error(`❌ OpenAI API error for ${mealName}:`, error);
      console.error(`❌ Error type:`, typeof error);
      console.error(`❌ Error message:`, error instanceof Error ? error.message : 'Unknown error');
      console.error(`❌ Error stack:`, error instanceof Error ? error.stack : 'No stack trace');
    }
    console.warn(`⚠️ Falling back to basic meal for ${mealName}`);
    return basicEnrichedMeal;
  }
}

// Cost calculator for OpenAI API usage
function calculateCost(totalTokens: number): number {
  // gpt-3.5-turbo pricing: $0.002 per 1K tokens
  return (totalTokens / 1000) * 0.002;
}

// Main function to generate complete meal plan
export async function generateMealPlan(config: MealPlanConfig) {
  let totalTokens = 0;
  let totalCost = 0;
  
  try {
    console.log(`🤖 AI-Powered meal plan generation started for ${config.durationDays} days`);
    console.log(`📊 Using OpenAI API for creative meal generation...`);
    console.log(`🔑 OpenAI API Key available: ${validateApiKey() ? 'YES' : 'NO'}`);
    console.log(`🔑 API Key length: ${OPENAI_CONFIG.API_KEY?.length || 0}`);
    console.log(`💰 Using ${OPENAI_CONFIG.MODEL} for cost efficiency`);
    console.log(`📋 Config received:`, config);
    
    // Step 1: Generate basic meal structure
    console.log(`🏗️ Step 1: Generating base meal structure...`);
    const baseStructure = await generateBaseMealStructure(config);
    
    if (!baseStructure || !baseStructure.days) {
      console.error(`❌ Failed to generate base meal structure:`, baseStructure);
      throw new Error('Failed to generate base meal structure');
    }

    console.log(`✅ Base structure generated with ${baseStructure.days.length} days`);

    // Step 2: Enrich meals with AI in parallel
    console.log(`🤖 Step 2: Enhancing ${baseStructure.days.length} days of meals with OpenAI...`);
    const enrichedDays = await Promise.all(
      baseStructure.days.map(async (day: any, dayIndex: number) => {
        console.log(`🗓️ Processing day ${dayIndex + 1} with AI enhancement...`);
        console.log(`📋 Day ${dayIndex + 1} has ${day.meals?.length || 0} meals to process`);
        
        const enrichedMeals = await Promise.all(
          (day.meals || []).map(async (meal: any, mealIndex: number) => {
            try {
              console.log(`🔄 Starting processing meal ${mealIndex + 1} of day ${dayIndex + 1}...`);
              
              // First enrich the meal to get proper structure with meal_name
              const enrichedMeal = await enrichMeal(meal, config);
              console.log(`🍽️ AI-enhancing meal ${mealIndex + 1} of day ${dayIndex + 1}: ${enrichedMeal.meal_name}`);
              console.log(`📊 Meal structure before AI:`, {
                meal_name: enrichedMeal.meal_name,
                meal_type: enrichedMeal.meal_type,
                foods_count: enrichedMeal.foods?.length || 0,
                calories: enrichedMeal.meal_totals?.calories || 0
              });
              
              console.log(`🚀 About to call enrichMealWithAI for meal ${mealIndex + 1}...`);
              const result = await enrichMealWithAI(enrichedMeal, config);
              console.log(`✅ Completed enrichMealWithAI for meal ${mealIndex + 1} of day ${dayIndex + 1}`);
              
              return result;
            } catch (mealError) {
              console.error(`❌ Error processing meal ${mealIndex + 1} of day ${dayIndex + 1}:`, mealError);
              console.error(`❌ Meal error details:`, {
                error: mealError.message,
                stack: mealError.stack,
                meal_type: meal.meal_type
              });
              // Return a basic enriched meal as fallback
              return await enrichMeal(meal, config);
            }
          })
        );
        
        console.log(`✅ Completed processing all meals for day ${dayIndex + 1}`);
        return { ...day, meals: enrichedMeals };
      })
    );

    console.log(`✅ AI meal plan generation completed successfully!`);
    console.log(`💰 Total API Usage:`, {
      total_tokens: totalTokens,
      total_cost: `$${totalCost.toFixed(4)}`,
      average_cost_per_meal: `$${(totalCost / enrichedDays.reduce((acc, day) => acc + (day.meals?.length || 0), 0)).toFixed(4)}`
    });
    console.log(`📊 Final plan summary:`, {
      days: enrichedDays.length,
      totalMeals: enrichedDays.reduce((acc, day) => acc + (day.meals?.length || 0), 0),
      hasAIEnhancement: enrichedDays.some(day => day.meals?.some((meal: any) => meal.ai_enhanced))
    });
    
    return {
      ...baseStructure,
      days: enrichedDays
    };

  } catch (error) {
    console.error('❌ Error in AI meal plan generation:', error);
    console.error('❌ Error stack:', error.stack);
    throw error;
  }
} 