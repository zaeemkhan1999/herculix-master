import { supabase } from '../../config/supabase';

export interface MealPlanDay {
  day: number;
  date: string;
  isTrainingDay: boolean;
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
  meals: MealPlanMeal[];
}

export interface MealPlanMeal {
  meal_name: string;
  slot: {
    id: string;
    name: string;
    time: string;
    type: string;
  };
  total_calories: number;
  total_protein: number;
  total_carbs: number;
  total_fat: number;
  foods: any[];
  prep_instructions?: string;
  scientific_notes?: string;
  confidence_score?: number;
}

export interface CalendarMealEvent {
  id: string;
  title: string;
  start: Date;
  end: Date;
  type: 'meal';
  mealType: string;
  calories: number;
  macros: {
    protein: number;
    carbs: number;
    fat: number;
  };
  foods: any[];
  instructions?: string;
  notes?: string;
  isCompleted: boolean;
}

export interface DailyMacroTarget {
  date: string;
  target_calories: number;
  target_protein: number;
  target_carbs: number;
  target_fat: number;
  current_calories: number;
  current_protein: number;
  current_carbs: number;
  current_fat: number;
  meal_plan_id?: string;
  is_training_day: boolean;
}

/**
 * Converts meal plan days into calendar events for scheduling
 */
export function convertMealsToCalendarEvents(days: MealPlanDay[]): CalendarMealEvent[] {
  const events: CalendarMealEvent[] = [];
  
  days.forEach(day => {
    day.meals.forEach(meal => {
      const [hours, minutes] = meal.slot.time.split(':').map(Number);
      const mealDate = new Date(day.date);
      mealDate.setHours(hours, minutes, 0, 0);
      
      // Create end time (assume 30 minutes for eating)
      const endDate = new Date(mealDate);
      endDate.setMinutes(endDate.getMinutes() + 30);
      
      events.push({
        id: `${day.date}-${meal.slot.id}`,
        title: meal.meal_name,
        start: mealDate,
        end: endDate,
        type: 'meal',
        mealType: meal.slot.type,
        calories: meal.total_calories,
        macros: {
          protein: meal.total_protein,
          carbs: meal.total_carbs,
          fat: meal.total_fat
        },
        foods: meal.foods,
        instructions: meal.prep_instructions,
        notes: meal.scientific_notes,
        isCompleted: false
      });
    });
  });
  
  return events;
}

/**
 * Generates daily macro targets from meal plan data
 */
export function generateDailyMacroTargets(
  days: MealPlanDay[], 
  userId: string, 
  mealPlanId?: string
): DailyMacroTarget[] {
  return days.map(day => ({
    date: day.date,
    target_calories: day.totalCalories,
    target_protein: day.totalProtein,
    target_carbs: day.totalCarbs,
    target_fat: day.totalFat,
    current_calories: 0,
    current_protein: 0,
    current_carbs: 0,
    current_fat: 0,
    meal_plan_id: mealPlanId,
    is_training_day: day.isTrainingDay
  }));
}

/**
 * Fetches user's scheduled meals for a specific date
 */
export async function getScheduledMealsForDate(userId: string, date: string) {
  try {
    const { data, error } = await supabase
      .from('scheduled_meals')
      .select('*')
      .eq('user_id', userId)
      .eq('scheduled_date', date)
      .order('meal_time');
    
    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Error fetching scheduled meals:', error);
    return [];
  }
}

/**
 * Updates a meal's completion status and logs it to food tracking
 */
export async function completeMeal(mealId: string, userId: string) {
  try {
    // Get the meal details
    const { data: meal, error: mealError } = await supabase
      .from('scheduled_meals')
      .select('*')
      .eq('id', mealId)
      .single();
    
    if (mealError) throw mealError;
    
    // Log each food item to food_log
    if (meal.foods && Array.isArray(meal.foods)) {
      const foodLogEntries = meal.foods.map((food: any) => ({
        user_id: userId,
        food_name: food.food_name,
        calories: food.calories,
        protein: food.protein,
        carbs: food.carbs,
        fat: food.fat,
        serving_size: food.portion || food.serving_size,
        serving_weight_grams: food.portion || food.serving_weight_grams,
        meal_type: meal.meal_type,
        date: meal.scheduled_date,
        source: 'meal_plan'
      }));
      
      const { error: logError } = await supabase
        .from('food_log')
        .insert(foodLogEntries);
      
      if (logError) throw logError;
    }
    
    // Mark meal as completed
    const { error: updateError } = await supabase
      .from('scheduled_meals')
      .update({ is_completed: true })
      .eq('id', mealId);
    
    if (updateError) throw updateError;
    
    return true;
  } catch (error) {
    console.error('Error completing meal:', error);
    throw error;
  }
}

/**
 * Gets daily macro progress including meal plan targets
 */
export async function getDailyMacroProgress(userId: string, date: string) {
  try {
    // Get logged food for the date
    const { data: foodLog, error: foodError } = await supabase
      .from('food_log')
      .select('calories, protein, carbs, fat')
      .eq('user_id', userId)
      .eq('date', date);
    
    if (foodError) throw foodError;
    
    // Calculate current totals
    const current = (foodLog || []).reduce(
      (totals, food) => ({
        calories: totals.calories + (food.calories || 0),
        protein: totals.protein + (food.protein || 0),
        carbs: totals.carbs + (food.carbs || 0),
        fat: totals.fat + (food.fat || 0)
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );
    
    // Get scheduled meals for targets
    const scheduledMeals = await getScheduledMealsForDate(userId, date);
    const targets = scheduledMeals.reduce(
      (totals, meal) => ({
        calories: totals.calories + (meal.target_calories || 0),
        protein: totals.protein + (meal.target_protein || 0),
        carbs: totals.carbs + (meal.target_carbs || 0),
        fat: totals.fat + (meal.target_fat || 0)
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );
    
    return {
      current,
      targets,
      progress: {
        calories: targets.calories > 0 ? (current.calories / targets.calories) * 100 : 0,
        protein: targets.protein > 0 ? (current.protein / targets.protein) * 100 : 0,
        carbs: targets.carbs > 0 ? (current.carbs / targets.carbs) * 100 : 0,
        fat: targets.fat > 0 ? (current.fat / targets.fat) * 100 : 0
      },
      remaining: {
        calories: Math.max(0, targets.calories - current.calories),
        protein: Math.max(0, targets.protein - current.protein),
        carbs: Math.max(0, targets.carbs - current.carbs),
        fat: Math.max(0, targets.fat - current.fat)
      }
    };
  } catch (error) {
    console.error('Error getting daily macro progress:', error);
    return null;
  }
}

/**
 * Formats meal plan data for display in various UI components
 */
export function formatMealForDisplay(meal: any) {
  return {
    id: meal.id,
    name: meal.meal_name || meal.name,
    time: meal.meal_time || meal.scheduled_time,
    type: meal.meal_type,
    calories: meal.target_calories || meal.calories,
    macros: {
      protein: meal.target_protein || meal.protein,
      carbs: meal.target_carbs || meal.carbs,
      fat: meal.target_fat || meal.fat
    },
    foods: meal.foods || [],
    instructions: meal.prep_instructions,
    notes: meal.scientific_notes || meal.timing_notes,
    isCompleted: meal.is_completed || false,
    isTrainingDay: meal.is_training_day || false
  };
}

/**
 * Saves a generated meal plan to the database with proper structure
 * Ensures only one active meal plan per user
 */
export async function saveMealPlanToDatabase(
  generatedPlan: any, 
  userId: string, 
  config: any,
  confirmDeletion: boolean = false
): Promise<any> {
  try {
    console.log('💾 Saving meal plan to database...');
    console.log('📊 Generated plan structure:', generatedPlan);
    
    // Check for existing active meal plans
    const { data: existingPlans, error: existingError } = await supabase
      .from('meal_plans')
      .select('id, plan_name')
      .eq('user_id', userId)
      .eq('status', 'active');
    
    if (existingError) {
      throw new Error(`Failed to check existing plans: ${existingError.message}`);
    }
    
    // If existing plans found and deletion not confirmed, throw error with plan info
    if (existingPlans && existingPlans.length > 0 && !confirmDeletion) {
      const existingPlanNames = existingPlans.map(p => p.plan_name).join(', ');
      throw new Error(`EXISTING_PLANS:${existingPlanNames}`);
    }
    
    // Delete existing active plans if confirmation was given
    if (existingPlans && existingPlans.length > 0 && confirmDeletion) {
      console.log('🗑️ Deleting existing meal plans...');
      
      // First delete meal items
      const { error: deleteMealsError } = await supabase
        .from('meal_plan_meals')
        .delete()
        .in('meal_plan_id', existingPlans.map(p => p.id));
      
      if (deleteMealsError) {
        console.error('Error deleting meal items:', deleteMealsError);
      }
      
      // Then delete meal plans
      const { error: deletePlansError } = await supabase
        .from('meal_plans')
        .delete()
        .in('id', existingPlans.map(p => p.id));
      
      if (deletePlansError) {
        throw new Error(`Failed to delete existing plans: ${deletePlansError.message}`);
      }
      
      console.log('✅ Existing meal plans deleted');
    }
    
    // Calculate start and end dates
    const startDate = new Date();
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + config.durationDays - 1);
    
    // Create the main meal plan record
    const mealPlanData = {
      user_id: userId,
      plan_name: config.planName || 'My Meal Plan',
      description: `${config.goalType} meal plan for ${config.durationDays} days`,
      duration_days: config.durationDays,
      start_date: startDate.toISOString().split('T')[0],
      end_date: endDate.toISOString().split('T')[0],
      status: 'active',
      total_calories_per_day: config.dailyCalorieTarget,
      meals_per_day: config.mealsPerDay,
      plan_structure: {
        goal_type: config.goalType,
        dietary_restrictions: config.dietaryRestrictions,
        training_days: config.trainingDays,
        macro_ratios: {
          protein: config.proteinPerKg,
          carbs: config.carbRatio,
          fat: config.fatRatio
        }
      },
      created_by: 'ai',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    
    console.log('📋 Meal plan data to save:', mealPlanData);
    
    // Insert the meal plan
    const { data: savedMealPlan, error: mealPlanError } = await supabase
      .from('meal_plans')
      .insert(mealPlanData)
      .select()
      .single();
    
    if (mealPlanError) {
      console.error('❌ Error saving meal plan:', mealPlanError);
      throw new Error(`Failed to save meal plan: ${mealPlanError.message}`);
    }
    
    console.log('✅ Meal plan saved with ID:', savedMealPlan.id);
    
    // Save individual meal items
    const mealItems = [];
    
    if (generatedPlan && generatedPlan.days) {
      for (let dayIndex = 0; dayIndex < generatedPlan.days.length; dayIndex++) {
        const day = generatedPlan.days[dayIndex];
        const dayNumber = dayIndex + 1;
        
        if (day.meals) {
          for (let mealIndex = 0; mealIndex < day.meals.length; mealIndex++) {
            const meal = day.meals[mealIndex];
            
            // Calculate total macros for the meal
            let totalCalories = 0;
            let totalProtein = 0;
            let totalCarbs = 0;
            let totalFat = 0;
            
            if (meal.foods && Array.isArray(meal.foods)) {
              meal.foods.forEach((food: any) => {
                totalCalories += food.calories || 0;
                totalProtein += food.protein || 0;
                totalCarbs += food.carbs || 0;
                totalFat += food.fat || 0;
              });
            }
            
            const mealItem = {
              meal_plan_id: savedMealPlan.id,
              day_number: dayNumber,
              meal_type: meal.slot?.type || 'snack',
              meal_name: meal.meal_name || `Meal ${mealIndex + 1}`,
              meal_description: meal.prep_instructions || '',
              ingredients: meal.foods || [],
              instructions: meal.prep_instructions || '',
              total_calories: totalCalories,
              total_protein: totalProtein,
              total_carbs: totalCarbs,
              total_fat: totalFat,
              prep_time_minutes: 15,
              cook_time_minutes: 20,
              servings: 1,
              created_at: new Date().toISOString()
            };
            
            mealItems.push(mealItem);
          }
        }
      }
    }
    
    console.log('🍽️ Saving meal items:', mealItems.length);
    
    if (mealItems.length > 0) {
      const { error: mealItemsError } = await supabase
        .from('meal_plan_meals')
        .insert(mealItems);
      
      if (mealItemsError) {
        console.error('❌ Error saving meal items:', mealItemsError);
        throw new Error(`Failed to save meal items: ${mealItemsError.message}`);
      }
      
      console.log('✅ Meal items saved successfully');
    }
    
    // Create scheduled meals for the first week
    const scheduledMeals = [];
    const startDateObj = new Date(startDate);
    
    for (let dayIndex = 0; dayIndex < Math.min(7, config.durationDays); dayIndex++) {
      const currentDate = new Date(startDateObj);
      currentDate.setDate(startDateObj.getDate() + dayIndex);
      const dateString = currentDate.toISOString().split('T')[0];
      
      const dayMeals = mealItems.filter(item => item.day_number === dayIndex + 1);
      
      dayMeals.forEach((meal, mealIndex) => {
        // Calculate meal time based on meal type
        let mealTime = '12:00';
        switch (meal.meal_type) {
          case 'breakfast':
            mealTime = '08:00';
            break;
          case 'lunch':
            mealTime = '12:00';
            break;
          case 'dinner':
            mealTime = '18:00';
            break;
          case 'snack':
            mealTime = mealIndex % 2 === 0 ? '10:00' : '15:00';
            break;
          case 'pre_workout':
            mealTime = '16:30';
            break;
          case 'post_workout':
            mealTime = '19:30';
            break;
        }
        
        const scheduledMeal = {
          user_id: userId,
          meal_name: meal.meal_name,
          meal_type: meal.meal_type,
          scheduled_date: dateString,
          scheduled_time: mealTime,
          calories: meal.total_calories,
          protein: meal.total_protein,
          carbs: meal.total_carbs,
          fat: meal.total_fat,
          is_completed: false,
          created_at: new Date().toISOString()
        };
        
        scheduledMeals.push(scheduledMeal);
      });
    }
    
    console.log('📅 Creating scheduled meals:', scheduledMeals.length);
    
    if (scheduledMeals.length > 0) {
      const { error: scheduledMealsError } = await supabase
        .from('scheduled_meals')
        .insert(scheduledMeals);
      
      if (scheduledMealsError) {
        console.error('❌ Error saving scheduled meals:', scheduledMealsError);
        // Don't throw error for scheduled meals, just log it
        console.log('⚠️ Scheduled meals not saved, but meal plan is still valid');
      } else {
        console.log('✅ Scheduled meals created successfully');
      }
    }
    
    // Return the saved meal plan with additional info
    const result = {
      ...savedMealPlan,
      total_meals: mealItems.length,
      total_days: config.durationDays,
      meals_per_day: config.mealsPerDay,
      daily_calories: config.dailyCalorieTarget
    };
    
    console.log('🎉 Meal plan successfully saved to database!');
    console.log('📊 Final result:', result);
    
    return result;
    
  } catch (error) {
    console.error('❌ Error in saveMealPlanToDatabase:', error);
    throw error;
  }
}

/**
 * Gets all meal plans for a user
 */
export async function getUserMealPlans(userId: string) {
  try {
    const { data: mealPlans, error } = await supabase
      .from('meal_plans')
      .select(`
        *,
        meal_plan_meals (*)
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error('Error fetching meal plans:', error);
      throw error;
    }
    
    return mealPlans;
  } catch (error) {
    console.error('Error in getUserMealPlans:', error);
    throw error;
  }
}

/**
 * Gets a specific meal plan with all its items
 */
export async function getMealPlanById(mealPlanId: string) {
  try {
    const { data: mealPlan, error } = await supabase
      .from('meal_plans')
      .select(`
        *,
        meal_plan_meals (*)
      `)
      .eq('id', mealPlanId)
      .single();
    
    if (error) {
      console.error('Error fetching meal plan:', error);
      throw error;
    }
    
    return mealPlan;
  } catch (error) {
    console.error('Error in getMealPlanById:', error);
    throw error;
  }
}

/**
 * Updates meal plan status
 */
export async function updateMealPlanStatus(mealPlanId: string, status: 'active' | 'completed' | 'paused' | 'cancelled') {
  try {
    const { error } = await supabase
      .from('meal_plans')
      .update({ 
        status, 
        updated_at: new Date().toISOString() 
      })
      .eq('id', mealPlanId);
    
    if (error) {
      console.error('Error updating meal plan status:', error);
      throw error;
    }
    
    return true;
  } catch (error) {
    console.error('Error in updateMealPlanStatus:', error);
    throw error;
  }
}

export default {
  convertMealsToCalendarEvents,
  generateDailyMacroTargets,
  getScheduledMealsForDate,
  completeMeal,
  getDailyMacroProgress,
  formatMealForDisplay,
  saveMealPlanToDatabase,
  getUserMealPlans,
  getMealPlanById,
  updateMealPlanStatus
}; 