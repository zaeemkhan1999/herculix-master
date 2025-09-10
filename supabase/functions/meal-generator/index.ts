// Meal Generator Edge Function
// Generates personalized meal plans based on user configuration

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';
import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts';

import { 
  MealPlanConfig, 
  GeneratedPlan, 
  DayPlan, 
  Meal,
  MacroTargets 
} from './types.ts';

import { 
  calculateOptimalMacros, 
  optimizeMealMacros,
  validateMacroTargets 
} from './lib/macros.ts';

import { 
  buildMealStructure,
  distributeDailyMacros,
  getTimingNotes 
} from './lib/structure.ts';

import { 
  buildMealFromTemplate,
  generateCustomMeal 
} from './lib/templates.ts';

import { filterByDietaryRestrictions } from './lib/usda.ts';
import { generateMealWithGPT } from './lib/openai-meal-generator.ts';
import { cacheUSDAFood } from './lib/usda-api.ts';

// Request validation schema
const MealPlanConfigSchema = z.object({
  durationDays: z.number().min(1).max(30),
  mealsPerDay: z.number().min(1).max(8),
  targetCalories: z.number().min(1200).max(5000),
  targetProtein: z.number().min(50).max(500),
  targetCarbs: z.number().min(50).max(800),
  targetFat: z.number().min(20).max(300),
  dietaryRestrictions: z.array(z.string()).default([]),
  mealTimingStrategy: z.enum(['pre_post_workout', 'intermittent_fasting', 'regular', 'early_training', 'late_training']),
  trainingDays: z.array(z.number().min(1).max(7)),
  userStats: z.object({
    weight_kg: z.number().min(30).max(300),
    height_cm: z.number().min(100).max(250),
    age: z.number().min(13).max(100),
    gender: z.string(),
    fitness_level: z.string()
  }),
  goalType: z.enum(['muscle_gain', 'fat_loss', 'maintenance']).optional(),
  planName: z.string().optional(),
  user_id: z.string().uuid()
});

// CORS headers
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabaseClient = createClient(supabaseUrl, supabaseServiceKey);

    // Get auth token from request
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Missing authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Parse and validate request body
    const body = await req.json();
    const validationResult = MealPlanConfigSchema.safeParse(body);
    
    if (!validationResult.success) {
      return new Response(
        JSON.stringify({ 
          error: 'Invalid request', 
          details: validationResult.error.errors 
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const config = validationResult.data;
    console.log('📋 Generating meal plan for user:', config.user_id);

    // Step 1: Calculate optimal macros if not provided
    const optimalMacros = calculateOptimalMacros(config);
    const macroValidation = validateMacroTargets({
      calories: config.targetCalories,
      protein: config.targetProtein,
      carbs: config.targetCarbs,
      fat: config.targetFat
    });

    if (!macroValidation.valid) {
      console.warn('⚠️ Macro targets have issues:', macroValidation.errors);
      // Use calculated optimal macros instead
      config.targetProtein = optimalMacros.protein;
      config.targetCarbs = optimalMacros.carbs;
      config.targetFat = optimalMacros.fat;
    }

    // Step 2: Build meal structure
    const structure = buildMealStructure(config);
    console.log('🏗️ Built meal structure with', structure.days.length, 'days');

    // Step 3: Generate meals for each day
    const generatedDays: DayPlan[] = [];
    
    for (let dayIndex = 0; dayIndex < structure.days.length; dayIndex++) {
      const dayStructure = structure.days[dayIndex];
      const dayNumber = dayIndex + 1;
      const date = new Date();
      date.setDate(date.getDate() + dayIndex);
      
      console.log(`📅 Generating meals for day ${dayNumber}`);
      
      // Distribute daily macros across meals
      const mealsWithMacros = distributeDailyMacros(
        {
          calories: config.targetCalories,
          protein: config.targetProtein,
          carbs: config.targetCarbs,
          fat: config.targetFat
        },
        dayStructure.meals,
        config.goalType || 'maintenance'
      );
      
      // Generate each meal
      const meals: Meal[] = [];
      
      for (const mealStructure of mealsWithMacros) {
        console.log(`  🍽️ Generating ${mealStructure.meal_type} meal`);
        
        // Use AI-powered meal generation with fallback
        let meal;
        try {
          meal = await generateMealWithGPT(
            mealStructure.meal_type,
            mealStructure.time,
            mealStructure.target_macros,
            config,
            dayStructure.is_training_day,
            dayNumber
          );
        } catch (error) {
          console.error(`Failed to generate meal with AI: ${error.message}`);
          // Fallback to simple meal generation
          meal = await generateFallbackMeal(
            mealStructure.meal_type,
            mealStructure.time,
            mealStructure.target_macros
          );
        }
        
        // Cache any new USDA foods we discovered (skip for fallback meals)
        if (meal.confidence_score && meal.confidence_score > 0.7) {
          for (const food of meal.foods) {
            try {
              await cacheUSDAFood(supabaseClient, {
                fdc_id: food.fdc_id,
                food_name: food.food_name,
                description: food.description,
                calories: Math.round(food.calories * 100 / food.portion_grams),
                protein: Math.round(food.protein * 100 / food.portion_grams * 10) / 10,
                carbs: Math.round(food.carbs * 100 / food.portion_grams * 10) / 10,
                fat: Math.round(food.fat * 100 / food.portion_grams * 10) / 10,
                fiber: food.fiber ? Math.round(food.fiber * 100 / food.portion_grams * 10) / 10 : 0,
                sugar: food.sugar ? Math.round(food.sugar * 100 / food.portion_grams * 10) / 10 : 0,
                sodium: food.sodium ? Math.round(food.sodium * 100 / food.portion_grams) : 0,
                food_category: 'AI Generated',
                data: {}
              });
            } catch (cacheError) {
              console.error(`Failed to cache food ${food.food_name}:`, cacheError);
            }
          }
        }
        
        meals.push(meal);
      }
      
      // Calculate day totals
      const dayTotals = meals.reduce((acc, meal) => ({
        calories: acc.calories + meal.meal_totals.calories,
        protein: acc.protein + meal.meal_totals.protein,
        carbs: acc.carbs + meal.meal_totals.carbs,
        fat: acc.fat + meal.meal_totals.fat
      }), { calories: 0, protein: 0, carbs: 0, fat: 0 });
      
      generatedDays.push({
        day: dayNumber,
        date: date.toISOString().split('T')[0],
        is_training_day: dayStructure.is_training_day,
        meals,
        day_totals: dayTotals
      });
    }

    // Step 4: Save to database
    const savedPlan = await saveMealPlan(supabaseClient, config, generatedDays);
    
    console.log('✅ Meal plan generated successfully:', savedPlan.id);

    // Return the generated plan
    const response: GeneratedPlan = {
      plan_id: savedPlan.id,
      days: generatedDays,
      config,
      created_at: savedPlan.created_at
    };

    return new Response(
      JSON.stringify(response),
      { 
        status: 200, 
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json' 
        } 
      }
    );

  } catch (error) {
    console.error('❌ Error generating meal plan:', error);
    
    return new Response(
      JSON.stringify({ 
        error: 'Failed to generate meal plan',
        message: error instanceof Error ? error.message : 'Unknown error'
      }),
      { 
        status: 500, 
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json' 
        } 
      }
    );
  }
});

/**
 * Generate fallback meal when AI fails
 */
async function generateFallbackMeal(
  mealType: string,
  mealTime: string,
  targetMacros: MacroTargets
): Promise<Meal> {
  // Simple fallback meals
  const fallbackMeals: Record<string, any> = {
    breakfast: {
      meal_name: "Protein Oatmeal Bowl",
      foods: [
        { fdc_id: 173757, food_name: "Oats", description: "Oats, raw", portion_grams: 80 },
        { fdc_id: 173410, food_name: "Banana", description: "Banana, raw", portion_grams: 120 },
        { fdc_id: 170556, food_name: "Whey Protein", description: "Protein powder", portion_grams: 30 }
      ]
    },
    lunch: {
      meal_name: "Grilled Chicken & Rice",
      foods: [
        { fdc_id: 331960, food_name: "Chicken Breast", description: "Chicken breast, grilled", portion_grams: 150 },
        { fdc_id: 169756, food_name: "White Rice", description: "Rice, white, cooked", portion_grams: 200 },
        { fdc_id: 170393, food_name: "Broccoli", description: "Broccoli, raw", portion_grams: 100 }
      ]
    },
    dinner: {
      meal_name: "Salmon with Sweet Potato",
      foods: [
        { fdc_id: 175167, food_name: "Salmon", description: "Salmon, Atlantic, cooked", portion_grams: 150 },
        { fdc_id: 168482, food_name: "Sweet Potato", description: "Sweet potato, cooked", portion_grams: 200 },
        { fdc_id: 169967, food_name: "Green Beans", description: "Green beans, raw", portion_grams: 100 }
      ]
    },
    snack: {
      meal_name: "Protein Snack",
      foods: [
        { fdc_id: 170567, food_name: "Greek Yogurt", description: "Greek yogurt, plain", portion_grams: 150 },
        { fdc_id: 170556, food_name: "Almonds", description: "Almonds, raw", portion_grams: 30 }
      ]
    }
  };

  const mealTemplate = fallbackMeals[mealType] || fallbackMeals.snack;
  
  // Calculate basic macros (simplified)
  const foods: FoodItem[] = mealTemplate.foods.map((f: any) => ({
    fdc_id: f.fdc_id,
    food_name: f.food_name,
    description: f.description,
    portion_grams: f.portion_grams,
    calories: Math.round(f.portion_grams * 3), // Rough estimate
    protein: Math.round(f.portion_grams * 0.2), // Rough estimate
    carbs: Math.round(f.portion_grams * 0.3), // Rough estimate
    fat: Math.round(f.portion_grams * 0.1), // Rough estimate
    data_source: 'custom' as const
  }));

  const meal_totals = foods.reduce((acc, food) => ({
    calories: acc.calories + food.calories,
    protein: acc.protein + food.protein,
    carbs: acc.carbs + food.carbs,
    fat: acc.fat + food.fat
  }), { calories: 0, protein: 0, carbs: 0, fat: 0 });

  return {
    meal_name: mealTemplate.meal_name,
    meal_type: mealType,
    time: mealTime,
    foods,
    meal_totals,
    prep_instructions: "Prepare according to your preferences.",
    timing_notes: `Scheduled for ${mealTime}`,
    confidence_score: 0.5
  };
}

/**
 * Save generated meal plan to database
 */
async function saveMealPlan(
  supabaseClient: ReturnType<typeof createClient>,
  config: MealPlanConfig,
  days: DayPlan[]
): Promise<any> {
  // Calculate date range
  const startDate = new Date();
  const endDate = new Date();
  endDate.setDate(endDate.getDate() + config.durationDays - 1);
  
  // Create meal plan record
  const { data: mealPlan, error: planError } = await supabaseClient
    .from('meal_plans')
    .insert({
      user_id: config.user_id,
      plan_name: config.planName || `${config.goalType || 'Custom'} Meal Plan`,
      description: `${config.durationDays}-day meal plan with ${config.mealsPerDay} meals per day`,
      duration_days: config.durationDays,
      start_date: startDate.toISOString().split('T')[0],
      end_date: endDate.toISOString().split('T')[0],
      status: 'active',
      total_calories_per_day: config.targetCalories,
      meals_per_day: config.mealsPerDay,
      plan_structure: {
        goal_type: config.goalType,
        dietary_restrictions: config.dietaryRestrictions,
        training_days: config.trainingDays,
        timing_strategy: config.mealTimingStrategy,
        macro_targets: {
          calories: config.targetCalories,
          protein: config.targetProtein,
          carbs: config.targetCarbs,
          fat: config.targetFat
        }
      },
      created_by: 'ai'
    })
    .select()
    .single();
  
  if (planError) {
    throw new Error(`Failed to save meal plan: ${planError.message}`);
  }
  
  // Create meal plan items
  const mealItems = [];
  
  for (const day of days) {
    for (const meal of day.meals) {
      const mealItem = {
        meal_plan_id: mealPlan.id,
        day_number: day.day,
        meal_type: meal.meal_type,
        meal_name: meal.meal_name,
        meal_description: meal.prep_instructions,
        total_calories: meal.meal_totals.calories,
        total_protein: meal.meal_totals.protein,
        total_carbs: meal.meal_totals.carbs,
        total_fat: meal.meal_totals.fat,
        ingredients: meal.foods.map(f => ({
          name: f.food_name,
          amount: f.portion_grams,
          unit: 'g',
          calories: f.calories,
          protein: f.protein,
          carbs: f.carbs,
          fat: f.fat
        })),
        instructions: meal.prep_instructions,
        prep_time_minutes: 20
      };
      
      mealItems.push(mealItem);
    }
  }
  
  // Insert meal items
  const { error: itemsError } = await supabaseClient
    .from('meal_plan_meals')
    .insert(mealItems);
  
  if (itemsError) {
    throw new Error(`Failed to save meal items: ${itemsError.message}`);
  }
  
  // Get inserted meal items with IDs
  const { data: insertedItems, error: fetchError } = await supabaseClient
    .from('meal_plan_meals')
    .select('*')
    .eq('meal_plan_id', mealPlan.id)
    .order('day_number')
    .order('meal_type');
  
  if (fetchError || !insertedItems) {
    throw new Error('Failed to fetch meal items');
  }
  
  // Create meal plan foods
  const mealFoods = [];
  let mealPlanFoodIndex = 0;
  
  for (const day of days) {
    for (const meal of day.meals) {
      meal.foods.forEach((food, orderIndex) => {
        mealFoods.push({
          meal_plan_id: mealPlan.id,
          day_number: day.day,
          meal_type: meal.meal_type,
          food_name: food.food_name,
          calories: Math.round(food.calories),
          protein: food.protein,
          carbs: food.carbs,
          fat: food.fat,
          serving_size: `${food.portion_grams}g`,
          serving_weight_grams: food.portion_grams,
          order_index: mealPlanFoodIndex++,
          usda_fdc_id: food.fdc_id,
          fiber: food.fiber || 0,
          sugar: food.sugar || 0,
          sodium: food.sodium || 0
        });
      });
    }
  }
  
  // Insert meal foods
  if (mealFoods.length > 0) {
    const { error: foodsError } = await supabaseClient
      .from('meal_plan_foods')
      .insert(mealFoods);
    
    if (foodsError) {
      console.error('Failed to save meal foods:', foodsError);
      // Non-critical error, continue
    }
  }
  
  return mealPlan;
}