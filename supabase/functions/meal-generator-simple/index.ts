// Simple Meal Generator Edge Function (without AI)
// This is a simplified version for testing and basic functionality

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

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

    // Parse request body
    const body = await req.json();
    console.log('Received request:', body);

    // Personalized meal database based on goals and dietary needs
    const mealDatabase = {
      breakfast: {
        high_protein: [
          { name: "Egg White Scramble with Spinach", base_protein: 35, base_carbs: 15, base_fat: 8, goal_fit: ["muscle_gain", "fat_loss"] },
          { name: "Protein Pancakes with Berries", base_protein: 32, base_carbs: 40, base_fat: 12, goal_fit: ["muscle_gain", "maintenance"] },
          { name: "Greek Yogurt Protein Bowl", base_protein: 28, base_carbs: 35, base_fat: 8, goal_fit: ["muscle_gain", "fat_loss", "maintenance"] },
          { name: "Turkey Sausage and Eggs", base_protein: 35, base_carbs: 8, base_fat: 25, goal_fit: ["muscle_gain", "maintenance"] }
        ],
        balanced: [
          { name: "Oatmeal with Protein Powder", base_protein: 30, base_carbs: 50, base_fat: 10, goal_fit: ["muscle_gain", "maintenance"] },
          { name: "Avocado Toast with Eggs", base_protein: 26, base_carbs: 32, base_fat: 22, goal_fit: ["maintenance", "fat_loss"] },
          { name: "Smoothie Bowl", base_protein: 24, base_carbs: 45, base_fat: 10, goal_fit: ["muscle_gain", "maintenance"] }
        ],
        low_carb: [
          { name: "Keto Scrambled Eggs", base_protein: 24, base_carbs: 5, base_fat: 28, goal_fit: ["fat_loss"] },
          { name: "Avocado and Bacon Bowl", base_protein: 18, base_carbs: 8, base_fat: 35, goal_fit: ["fat_loss"] },
          { name: "Cottage Cheese with Nuts", base_protein: 22, base_carbs: 8, base_fat: 18, goal_fit: ["fat_loss", "maintenance"] }
        ],
        vegetarian: [
          { name: "Tofu Scramble", base_protein: 20, base_carbs: 12, base_fat: 15, goal_fit: ["muscle_gain", "maintenance", "fat_loss"], dietary: ["vegetarian", "vegan"] },
          { name: "Chia Pudding with Protein", base_protein: 25, base_carbs: 30, base_fat: 12, goal_fit: ["muscle_gain", "maintenance"], dietary: ["vegetarian", "vegan"] }
        ]
      },
      lunch: {
        high_protein: [
          { name: "Grilled Chicken Power Bowl", base_protein: 45, base_carbs: 50, base_fat: 12, goal_fit: ["muscle_gain", "maintenance"] },
          { name: "Lean Beef and Rice", base_protein: 42, base_carbs: 55, base_fat: 16, goal_fit: ["muscle_gain", "maintenance"] },
          { name: "Salmon and Quinoa", base_protein: 38, base_carbs: 45, base_fat: 20, goal_fit: ["muscle_gain", "maintenance", "fat_loss"] },
          { name: "Tuna Power Salad", base_protein: 40, base_carbs: 25, base_fat: 15, goal_fit: ["muscle_gain", "fat_loss"] }
        ],
        balanced: [
          { name: "Turkey and Sweet Potato", base_protein: 35, base_carbs: 55, base_fat: 10, goal_fit: ["muscle_gain", "maintenance"] },
          { name: "Chicken Caesar Wrap", base_protein: 34, base_carbs: 48, base_fat: 14, goal_fit: ["maintenance", "muscle_gain"] },
          { name: "Fish Tacos with Rice", base_protein: 32, base_carbs: 52, base_fat: 16, goal_fit: ["maintenance", "muscle_gain"] }
        ],
        low_carb: [
          { name: "Grilled Chicken Salad", base_protein: 38, base_carbs: 15, base_fat: 22, goal_fit: ["fat_loss", "maintenance"] },
          { name: "Zucchini Noodle Bolognese", base_protein: 35, base_carbs: 18, base_fat: 20, goal_fit: ["fat_loss"] },
          { name: "Salmon with Asparagus", base_protein: 36, base_carbs: 12, base_fat: 24, goal_fit: ["fat_loss", "maintenance"] }
        ],
        vegetarian: [
          { name: "Lentil Power Bowl", base_protein: 25, base_carbs: 50, base_fat: 8, goal_fit: ["muscle_gain", "maintenance"], dietary: ["vegetarian", "vegan"] },
          { name: "Chickpea Curry with Rice", base_protein: 22, base_carbs: 55, base_fat: 12, goal_fit: ["muscle_gain", "maintenance"], dietary: ["vegetarian", "vegan"] }
        ]
      },
      dinner: {
        high_protein: [
          { name: "Lean Steak with Vegetables", base_protein: 50, base_carbs: 25, base_fat: 18, goal_fit: ["muscle_gain", "maintenance"] },
          { name: "Baked Cod with Sweet Potato", base_protein: 45, base_carbs: 35, base_fat: 12, goal_fit: ["muscle_gain", "fat_loss"] },
          { name: "Turkey Meatballs and Pasta", base_protein: 42, base_carbs: 55, base_fat: 16, goal_fit: ["muscle_gain", "maintenance"] },
          { name: "Grilled Salmon Fillet", base_protein: 48, base_carbs: 20, base_fat: 22, goal_fit: ["muscle_gain", "fat_loss", "maintenance"] }
        ],
        balanced: [
          { name: "Chicken Stir Fry", base_protein: 38, base_carbs: 45, base_fat: 15, goal_fit: ["maintenance", "muscle_gain"] },
          { name: "Pork Tenderloin with Rice", base_protein: 44, base_carbs: 48, base_fat: 14, goal_fit: ["muscle_gain", "maintenance"] },
          { name: "Fish and Roasted Potatoes", base_protein: 36, base_carbs: 42, base_fat: 16, goal_fit: ["maintenance", "muscle_gain"] }
        ],
        low_carb: [
          { name: "Grilled Chicken with Broccoli", base_protein: 42, base_carbs: 15, base_fat: 18, goal_fit: ["fat_loss", "maintenance"] },
          { name: "Beef and Vegetable Stir Fry", base_protein: 45, base_carbs: 18, base_fat: 20, goal_fit: ["fat_loss"] },
          { name: "Baked Salmon with Green Beans", base_protein: 40, base_carbs: 12, base_fat: 24, goal_fit: ["fat_loss", "maintenance"] }
        ],
        vegetarian: [
          { name: "Tofu and Vegetable Curry", base_protein: 28, base_carbs: 45, base_fat: 18, goal_fit: ["muscle_gain", "maintenance"], dietary: ["vegetarian", "vegan"] },
          { name: "Black Bean and Quinoa Bowl", base_protein: 24, base_carbs: 52, base_fat: 10, goal_fit: ["muscle_gain", "maintenance"], dietary: ["vegetarian", "vegan"] }
        ]
      },
      snack: {
        high_protein: [
          { name: "Whey Protein Shake", base_protein: 25, base_carbs: 15, base_fat: 5, goal_fit: ["muscle_gain", "fat_loss"] },
          { name: "Greek Yogurt with Nuts", base_protein: 22, base_carbs: 12, base_fat: 8, goal_fit: ["muscle_gain", "maintenance", "fat_loss"] },
          { name: "Cottage Cheese Bowl", base_protein: 22, base_carbs: 8, base_fat: 4, goal_fit: ["muscle_gain", "fat_loss"] }
        ],
        balanced: [
          { name: "Apple with Almond Butter", base_protein: 8, base_carbs: 25, base_fat: 12, goal_fit: ["maintenance", "muscle_gain"] },
          { name: "Protein Bar", base_protein: 20, base_carbs: 18, base_fat: 8, goal_fit: ["muscle_gain", "maintenance"] },
          { name: "Trail Mix", base_protein: 6, base_carbs: 22, base_fat: 14, goal_fit: ["maintenance", "muscle_gain"] }
        ],
        low_carb: [
          { name: "Almonds and String Cheese", base_protein: 12, base_carbs: 6, base_fat: 18, goal_fit: ["fat_loss", "maintenance"] },
          { name: "Hard-Boiled Eggs", base_protein: 12, base_carbs: 2, base_fat: 10, goal_fit: ["fat_loss"] },
          { name: "Beef Jerky", base_protein: 15, base_carbs: 4, base_fat: 3, goal_fit: ["fat_loss", "maintenance"] }
        ],
        vegetarian: [
          { name: "Hummus with Veggies", base_protein: 8, base_carbs: 16, base_fat: 6, goal_fit: ["maintenance", "fat_loss"], dietary: ["vegetarian", "vegan"] },
          { name: "Plant Protein Smoothie", base_protein: 20, base_carbs: 25, base_fat: 8, goal_fit: ["muscle_gain", "maintenance"], dietary: ["vegetarian", "vegan"] }
        ]
      }
    };

    // AI-powered bodybuilder meal generation
    const generateBodybuilderMeal = async (mealType: string, goalType: string, targetCalories: number, targetProtein: number, targetCarbs: number, targetFat: number, dietaryRestrictions: string[]) => {
      const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY');
      
      if (!OPENAI_API_KEY) {
        console.warn('OpenAI API key not found, using fallback meals');
        return getFallbackMeal(mealType, goalType);
      }

      const isVegetarian = dietaryRestrictions.includes('vegetarian') || dietaryRestrictions.includes('vegan');
      const dietaryNote = isVegetarian ? 'vegetarian/vegan' : 'omnivore';
      
      try {
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${OPENAI_API_KEY}`,
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            messages: [
              {
                role: "system",
                content: `You are a bodybuilding nutrition expert. Create scientifically-based meals that bodybuilders actually eat.

CRITICAL REQUIREMENTS:
- Return ONLY a JSON object, no additional text
- Base meals on real bodybuilding nutrition science
- Use classic bodybuilder foods: chicken, rice, beef, potato, fish, oats, eggs, etc.
- Include specific portions and detailed prep instructions
- Make it simple but effective

JSON format:
{
  "name": "meal name",
  "protein_grams": number,
  "carbs_grams": number, 
  "fat_grams": number,
  "calories": number,
  "foods": [
    {
      "name": "food name",
      "amount": "amount with unit",
      "prep_method": "cooking method"
    }
  ],
  "prep_instructions": "detailed step-by-step cooking instructions",
  "timing_notes": "when to eat and why",
  "bodybuilder_benefits": "why bodybuilders eat this meal"
}`
              },
              {
                role: "user",
                content: `Create a ${mealType} meal for ${goalType} goal:
- Target: ~${targetCalories} calories, ${targetProtein}g protein, ${targetCarbs}g carbs, ${targetFat}g fat
- Diet: ${dietaryNote}
- Style: Classic bodybuilder meal (simple, effective, science-based)

Use foods like chicken, rice, beef, potato, fish, oats, eggs, vegetables that bodybuilders actually eat.`
              }
            ],
            response_format: { type: "json_object" },
            temperature: 0.8,
            max_tokens: 1000
          }),
        });

        if (!response.ok) {
          throw new Error(`OpenAI API error: ${response.status}`);
        }

        const data = await response.json();
        const meal = JSON.parse(data.choices[0].message.content);
        
        console.log(`✅ Generated bodybuilder ${mealType}:`, meal.name);
        return meal;

      } catch (error) {
        console.error('Error generating meal:', error);
        return getFallbackMeal(mealType, goalType);
      }
    };

    // Fallback bodybuilder meals if AI fails
    const getFallbackMeal = (mealType: string, goalType: string) => {
      const fallbackMeals = {
        breakfast: {
          name: "Classic Bodybuilder Breakfast",
          protein_grams: 35,
          carbs_grams: 45,
          fat_grams: 12,
          calories: 416,
          foods: [
            { name: "Whole eggs", amount: "3 large", prep_method: "scrambled" },
            { name: "Egg whites", amount: "4 large", prep_method: "scrambled with eggs" },
            { name: "Oatmeal", amount: "80g dry", prep_method: "cooked with water" },
            { name: "Banana", amount: "1 medium", prep_method: "sliced on top" }
          ],
          prep_instructions: "1. Heat non-stick pan over medium heat. 2. Scramble whole eggs and egg whites together with minimal oil. 3. Cook oats with water until creamy (5-7 minutes). 4. Slice banana and add to oats. 5. Season eggs with salt and pepper to taste.",
          timing_notes: "Eat within 1 hour of waking to kickstart metabolism and muscle protein synthesis",
          bodybuilder_benefits: "High-quality complete proteins for muscle building, complex carbs for sustained energy and glycogen replenishment"
        },
        lunch: {
          name: "Chicken and Rice Power Bowl",
          protein_grams: 45,
          carbs_grams: 60,
          fat_grams: 8,
          calories: 476,
          foods: [
            { name: "Chicken breast", amount: "200g", prep_method: "grilled" },
            { name: "Jasmine rice", amount: "100g dry", prep_method: "steamed" },
            { name: "Broccoli", amount: "150g", prep_method: "steamed" }
          ],
          prep_instructions: "1. Season chicken breast with salt, pepper, and garlic powder. 2. Grill on medium-high heat for 6-7 minutes per side until internal temp reaches 165°F. 3. Rinse rice and cook with 2:1 water ratio until fluffy. 4. Steam broccoli for 4-5 minutes until tender-crisp. 5. Slice chicken and serve over rice with broccoli on the side.",
          timing_notes: "Perfect post-workout meal within 30-60 minutes for optimal muscle recovery",
          bodybuilder_benefits: "Lean protein for muscle protein synthesis, rice for rapid glycogen replenishment, micronutrients from vegetables"
        },
        dinner: {
          name: "Lean Beef and Sweet Potato",
          protein_grams: 50,
          carbs_grams: 55,
          fat_grams: 15,
          calories: 540,
          foods: [
            { name: "Lean ground beef (93/7)", amount: "180g", prep_method: "pan-seared" },
            { name: "Sweet potato", amount: "300g", prep_method: "baked" },
            { name: "Green beans", amount: "150g", prep_method: "steamed" }
          ],
          prep_instructions: "1. Preheat oven to 400°F and bake sweet potato for 45-60 minutes until tender. 2. Heat pan over medium-high heat and brown ground beef, breaking into small pieces. 3. Season beef with salt, pepper, and onion powder. 4. Steam green beans for 6-8 minutes until tender. 5. Serve beef over sliced sweet potato with green beans on the side.",
          timing_notes: "Eat 3-4 hours before bed for optimal digestion and overnight muscle recovery",
          bodybuilder_benefits: "High-quality protein and complex carbs support overnight muscle recovery and growth hormone production"
        },
        snack: {
          name: "Whey Protein Shake",
          protein_grams: 25,
          carbs_grams: 30,
          fat_grams: 2,
          calories: 234,
          foods: [
            { name: "Whey protein powder", amount: "30g", prep_method: "blended" },
            { name: "Banana", amount: "1 large", prep_method: "blended" },
            { name: "Water", amount: "400ml", prep_method: "blended with ice" }
          ],
          prep_instructions: "1. Add protein powder to blender. 2. Add peeled banana and water. 3. Add handful of ice cubes. 4. Blend for 30-45 seconds until smooth and frothy. 5. Consume immediately for best taste and texture.",
          timing_notes: "Perfect pre or post-workout for quick protein absorption",
          bodybuilder_benefits: "Fast-digesting whey protein for immediate muscle protein synthesis, banana provides quick energy for workouts"
        }
      };
      
      return fallbackMeals[mealType as keyof typeof fallbackMeals] || fallbackMeals.lunch;
    };

    // Check for existing active meal plans (single plan limitation)
    const { data: existingPlans, error: existingError } = await supabaseClient
      .from('meal_plans')
      .select('id, plan_name')
      .eq('user_id', body.user_id || '00000000-0000-0000-0000-000000000000')
      .eq('status', 'active');
    
    if (existingError) {
      throw new Error(`Failed to check existing plans: ${existingError.message}`);
    }
    
    // If existing plans found and deletion not confirmed, return error
    if (existingPlans && existingPlans.length > 0 && !body.confirmDeletion) {
      const existingPlanNames = existingPlans.map(p => p.plan_name).join(', ');
      throw new Error(`EXISTING_PLANS:${existingPlanNames}`);
    }
    
    // Delete existing active plans if confirmation was given
    if (existingPlans && existingPlans.length > 0 && body.confirmDeletion) {
      console.log('🗑️ Deleting existing meal plans...');
      
      // First delete meal items
      const { error: deleteMealsError } = await supabaseClient
        .from('meal_plan_meals')
        .delete()
        .in('meal_plan_id', existingPlans.map(p => p.id));
      
      if (deleteMealsError) {
        console.error('Error deleting meal items:', deleteMealsError);
      }
      
      // Then delete meal plans
      const { error: deletePlansError } = await supabaseClient
        .from('meal_plans')
        .delete()
        .in('id', existingPlans.map(p => p.id));
      
      if (deletePlansError) {
        throw new Error(`Failed to delete existing plans: ${deletePlansError.message}`);
      }
      
      console.log('✅ Existing meal plans deleted');
    }

    // Create meal plan
    const startDate = new Date();
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + (body.durationDays || 7) - 1);

    const { data: mealPlan, error: planError } = await supabaseClient
      .from('meal_plans')
      .insert({
        user_id: body.user_id || '00000000-0000-0000-0000-000000000000',
        plan_name: body.planName || 'Simple Meal Plan',
        plan_type: 'weekly',
        duration_days: body.durationDays || 7,
        target_calories: body.targetCalories || 2000,
        target_protein: body.targetProtein || 150,
        target_carbs: body.targetCarbs || 200,
        target_fat: body.targetFat || 70,
        dietary_preferences: body.dietaryRestrictions || [],
        meals_per_day: body.mealsPerDay || 4,
        start_date: startDate.toISOString().split('T')[0],
        end_date: endDate.toISOString().split('T')[0],
        status: 'active',
        daily_calorie_target: body.targetCalories || 2000,
        daily_protein_target: body.targetProtein || 150,
        daily_carb_target: body.targetCarbs || 200,
        daily_fat_target: body.targetFat || 70,
        goal_type: body.goalType || 'maintenance',
        meal_slots: {
          breakfast: "08:00",
          lunch: "12:00",
          dinner: "18:00",
          snack: "15:00"
        },
        training_days: body.trainingDays || [],
        generated_at: new Date().toISOString()
      })
      .select()
      .single();

    if (planError) {
      throw new Error(`Failed to create meal plan: ${planError.message}`);
    }

    console.log('Created meal plan:', mealPlan.id);

    // Calculate macro targets per meal
    const targetCalories = body.targetCalories || 2000;
    const targetProtein = body.targetProtein || 150;
    const targetCarbs = body.targetCarbs || 200;
    const targetFat = body.targetFat || 70;
    const mealsPerDay = Math.min(body.mealsPerDay || 4, 4);
    
    console.log(`Target macros: ${targetCalories}cal, ${targetProtein}g protein, ${targetCarbs}g carbs, ${targetFat}g fat`);
    console.log(`Meals per day: ${mealsPerDay}`);

    // Calculate per-meal macro distribution
    const mealDistribution = {
      breakfast: { calories: 0.25, protein: 0.25, carbs: 0.30, fat: 0.20 },
      lunch: { calories: 0.35, protein: 0.35, carbs: 0.40, fat: 0.35 },
      dinner: { calories: 0.35, protein: 0.35, carbs: 0.25, fat: 0.35 },
      snack: { calories: 0.05, protein: 0.05, carbs: 0.05, fat: 0.10 }
    };

    // Extract user preferences and goals
    const userGoal = body.goalType || 'maintenance';
    const dietaryRestrictions = body.dietaryRestrictions || [];
    const isVegetarian = dietaryRestrictions.includes('vegetarian') || dietaryRestrictions.includes('vegan');
    
    console.log(`User goal: ${userGoal}, Dietary restrictions: ${dietaryRestrictions.join(', ')}`);

    // Determine meal approach based on user goal and macros
    const getMealApproach = (goalType: string, proteinRatio: number, carbRatio: number) => {
      if (proteinRatio > 0.3) return 'high_protein';
      if (carbRatio < 0.25) return 'low_carb';
      if (isVegetarian) return 'vegetarian';
      return 'balanced';
    };

    // Calculate protein and carb ratios to determine approach
    const proteinCalories = targetProtein * 4;
    const carbCalories = targetCarbs * 4;
    const proteinRatio = proteinCalories / targetCalories;
    const carbRatio = carbCalories / targetCalories;
    
    const mealApproach = getMealApproach(userGoal, proteinRatio, carbRatio);
    console.log(`Meal approach: ${mealApproach} (Protein: ${(proteinRatio*100).toFixed(1)}%, Carbs: ${(carbRatio*100).toFixed(1)}%)`);

    // Generate personalized meals
    const meals = [];
    const mealTypes = ['breakfast', 'lunch', 'dinner', 'snack'];
    const usedMeals: { [key: string]: string[] } = {
      breakfast: [],
      lunch: [],
      dinner: [],
      snack: []
    };
    

    // Generate AI-powered bodybuilder meals
    console.log('🚀 Generating AI-powered bodybuilder meals...');
    
    for (let day = 1; day <= (body.durationDays || 7); day++) {
      for (let i = 0; i < mealsPerDay; i++) {
        const mealType = mealTypes[i];
        const distribution = mealDistribution[mealType as keyof typeof mealDistribution];
        
        // Calculate target macros for this meal
        const mealCalories = Math.round(targetCalories * distribution.calories);
        const mealProtein = Math.round(targetProtein * distribution.protein);
        const mealCarbs = Math.round(targetCarbs * distribution.carbs);
        const mealFat = Math.round(targetFat * distribution.fat);
        
        console.log(`Generating AI meal for Day ${day}, ${mealType}: ${mealCalories}cal, ${mealProtein}g protein, ${mealCarbs}g carbs, ${mealFat}g fat`);
        
        // Generate bodybuilder meal using AI
        const aiMeal = await generateBodybuilderMeal(
          mealType, 
          userGoal, 
          mealCalories, 
          mealProtein, 
          mealCarbs, 
          mealFat, 
          dietaryRestrictions
        );
        
        // Convert AI meal to database format with enhanced ingredient structure
        const ingredients = aiMeal.foods.map((food: any) => ({
          name: food.name || 'Unknown ingredient',
          amount: food.amount || '1 portion',
          unit: 'portion',
          calories: Math.round(aiMeal.calories / aiMeal.foods.length), // Distribute calories
          protein: Math.round(aiMeal.protein_grams / aiMeal.foods.length),
          carbs: Math.round(aiMeal.carbs_grams / aiMeal.foods.length),
          fat: Math.round(aiMeal.fat_grams / aiMeal.foods.length),
          prep_method: food.prep_method || 'as needed'
        }));
        
        // Ensure we have proper instructions
        const instructions = aiMeal.prep_instructions || 'Prepare ingredients according to portions and combine as desired.';
        const prepInstructions = aiMeal.prep_instructions || instructions;
        const timingNotes = aiMeal.timing_notes || `Perfect for ${mealType} to support your fitness goals.`;
        const bodybuilderBenefits = aiMeal.bodybuilder_benefits || 'Provides balanced nutrition for muscle building and recovery.';
        
        meals.push({
          meal_plan_id: mealPlan.id,
          day_number: day,
          meal_type: mealType,
          meal_name: aiMeal.name || `${mealType.charAt(0).toUpperCase() + mealType.slice(1)} Meal`,
          meal_description: `${bodybuilderBenefits} - ${aiMeal.calories}cal, ${aiMeal.protein_grams}g protein, ${aiMeal.carbs_grams}g carbs, ${aiMeal.fat_grams}g fat`,
          total_calories: aiMeal.calories || mealCalories,
          total_protein: aiMeal.protein_grams || mealProtein,
          total_carbs: aiMeal.carbs_grams || mealCarbs,
          total_fat: aiMeal.fat_grams || mealFat,
          ingredients: ingredients,
          instructions: instructions,
          prep_instructions: prepInstructions,
          timing_notes: timingNotes,
          prep_time_minutes: 20,
          bodybuilder_benefits: bodybuilderBenefits,
          // Additional fields for better meal detail display
          servings: 1,
          cook_time_minutes: 15
        });
        
        console.log(`✅ Added AI meal: ${aiMeal.name} (${aiMeal.calories}cal)`);
      }
    }

    console.log(`Generated ${meals.length} macro-matched meals`);

    // Insert meals into meal_plan_meals table (for meal plan tab)
    const { error: mealsError } = await supabaseClient
      .from('meal_plan_meals')
      .insert(meals);

    if (mealsError) {
      console.error('Failed to insert meals:', mealsError);
    }

    // Create scheduled meals for the schedule tab (simpler approach)
    console.log('Creating scheduled meals for schedule tab...');
    try {
      // Create basic scheduled meals entries
      for (let day = 1; day <= (body.durationDays || 7); day++) {
        const dayMeals = meals.filter(m => m.day_number === day);
        const scheduledDate = new Date();
        scheduledDate.setDate(scheduledDate.getDate() + (day - 1));
        const dateString = scheduledDate.toISOString().split('T')[0];
        
        for (const meal of dayMeals) {
          const mealTime = meal.meal_type === 'breakfast' ? '08:00:00' : 
                          meal.meal_type === 'lunch' ? '12:30:00' : '18:00:00';
          
          const { error } = await supabaseClient
            .from('scheduled_meals')
            .insert({
              user_id: body.user_id,
              meal_name: meal.meal_name,
              meal_type: meal.meal_type,
              scheduled_date: dateString,
              scheduled_time: mealTime,
              calories: meal.total_calories || 0,
              protein: meal.total_protein || 0,
              carbs: meal.total_carbs || 0,
              fat: meal.total_fat || 0,
              is_completed: false
            });
          
          if (error) {
            console.error('Error creating scheduled meal:', error);
          }
        }
      }
      console.log('✅ Scheduled meals created for schedule tab');
    } catch (error) {
      console.error('Exception creating scheduled meals:', error);
    }

    // Simple helper to estimate grams from amount strings
    const parsePortionGrams = (amount: string | undefined): number => {
      if (!amount) return 100;
      const lower = amount.toLowerCase();
      // Direct grams like "200g" or "80 g"
      const gMatch = lower.match(/(\d+(?:\.\d+)?)\s*g\b/);
      if (gMatch) return Math.round(parseFloat(gMatch[1]));
      // Cups heuristic
      const cupsMatch = lower.match(/(\d+(?:\.\d+)?)\s*cups?/);
      if (cupsMatch) return Math.round(parseFloat(cupsMatch[1]) * 240);
      // Ounces heuristic
      const ozMatch = lower.match(/(\d+(?:\.\d+)?)\s*oz|ounces?/);
      if (ozMatch) return Math.round(parseFloat(ozMatch[1]) * 28.35);
      // Common items
      if (lower.includes('egg')) return 50;
      if (lower.includes('banana')) return 120;
      if (lower.includes('scoop')) return 30;
      if (lower.includes('slice')) return 30;
      return 100; // default
    };

    // Format response to match expected structure
    const days = [];
    for (let day = 1; day <= (body.durationDays || 7); day++) {
      const dayMeals = meals.filter(m => m.day_number === day);
      days.push({
        day: day,
        date: new Date(Date.now() + (day - 1) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        is_training_day: (body.trainingDays || []).includes(day),
        meals: dayMeals.map(meal => ({
          meal_name: meal.meal_name,
          meal_type: meal.meal_type,
          time: `${8 + dayMeals.indexOf(meal) * 3}:00`, // Simple time spacing
          foods: meal.ingredients.map(ing => ({
            fdc_id: 999999, // Dummy FDC ID
            food_name: ing.name,
            description: ing.name,
            portion_grams: parsePortionGrams(ing.amount),
            calories: ing.calories,
            protein: ing.protein,
            carbs: ing.carbs,
            fat: ing.fat,
            fiber: 0,
            sugar: 0,
            sodium: 0
          })),
          meal_totals: {
            calories: meal.total_calories,
            protein: meal.total_protein,
            carbs: meal.total_carbs,
            fat: meal.total_fat
          },
          prep_instructions: meal.prep_instructions || meal.instructions || meal.meal_description,
          timing_notes: meal.timing_notes || `Consume 30 minutes before/after ${meal.meal_type}`
        }))
      });
    }

    // Return success response in expected format
    return new Response(
      JSON.stringify({
        plan_id: mealPlan.id,
        message: 'Meal plan created successfully',
        days: days,
        total_days: body.durationDays || 7,
        meals_per_day: body.mealsPerDay || 4,
        daily_totals: {
          calories: targetCalories,
          protein: targetProtein,
          carbs: targetCarbs,
          fat: targetFat
        },
        actual_daily_totals: (() => {
          // Calculate actual totals from generated meals for verification
          const dayMeals = meals.filter(m => m.day_number === 1); // Sample day 1
          return {
            calories: dayMeals.reduce((sum, m) => sum + m.total_calories, 0),
            protein: dayMeals.reduce((sum, m) => sum + m.total_protein, 0),
            carbs: dayMeals.reduce((sum, m) => sum + m.total_carbs, 0),
            fat: dayMeals.reduce((sum, m) => sum + m.total_fat, 0)
          };
        })()
      }),
      { 
        status: 200, 
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json' 
        } 
      }
    );

  } catch (error) {
    console.error('Error:', error);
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