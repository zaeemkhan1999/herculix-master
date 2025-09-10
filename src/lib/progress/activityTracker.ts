import { supabase } from '../../config/supabase';

interface ActivityData {
  user_id: string;
  activity_date: string;
  has_workout?: boolean;
  has_nutrition_log?: boolean;
  workout_count?: number;
  nutrition_entries_count?: number;
}

/**
 * Updates daily activity log when user logs workouts or nutrition
 */
export async function updateDailyActivity(
  userId: string,
  activityType: 'workout' | 'nutrition',
  increment: number = 1,
  date?: string
) {
  try {
    const activityDate = date || new Date().toISOString().split('T')[0];
    
    // First, get existing activity for the day
    const { data: existingActivity, error: fetchError } = await supabase
      .from('daily_activity_log')
      .select('*')
      .eq('user_id', userId)
      .eq('activity_date', activityDate)
      .maybeSingle();

    if (fetchError && fetchError.code !== 'PGRST116') {
      console.error('Error fetching daily activity:', fetchError);
      return;
    }

    const updateData: Partial<ActivityData> = {
      user_id: userId,
      activity_date: activityDate,
    };

    if (activityType === 'workout') {
      updateData.has_workout = true;
      updateData.workout_count = (existingActivity?.workout_count || 0) + increment;
      // Preserve existing nutrition data
      updateData.has_nutrition_log = existingActivity?.has_nutrition_log || false;
      updateData.nutrition_entries_count = existingActivity?.nutrition_entries_count || 0;
    } else if (activityType === 'nutrition') {
      updateData.has_nutrition_log = true;
      updateData.nutrition_entries_count = (existingActivity?.nutrition_entries_count || 0) + increment;
      // Preserve existing workout data
      updateData.has_workout = existingActivity?.has_workout || false;
      updateData.workout_count = existingActivity?.workout_count || 0;
    }

    const { error: upsertError } = await supabase
      .from('daily_activity_log')
      .upsert(updateData, {
        onConflict: 'user_id,activity_date'
      });

    if (upsertError) {
      console.error('Error updating daily activity:', upsertError);
    } else {
      console.log(`✅ Daily activity updated: ${activityType} on ${activityDate}`);
    }
  } catch (error) {
    console.error('Error in updateDailyActivity:', error);
  }
}

/**
 * Tracks when user logs food to nutrition
 */
export async function trackNutritionActivity(userId: string, date?: string) {
  await updateDailyActivity(userId, 'nutrition', 1, date);
}

/**
 * Tracks when user completes a workout
 */
export async function trackWorkoutActivity(userId: string, date?: string) {
  await updateDailyActivity(userId, 'workout', 1, date);
}

/**
 * Gets streak data for a user
 */
export async function getUserStreakData(userId: string) {
  try {
    // Get last 365 days of activity
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - 365);

    const { data: logs, error } = await supabase
      .from('daily_activity_log')
      .select('activity_date, has_workout, has_nutrition_log')
      .eq('user_id', userId)
      .gte('activity_date', startDate.toISOString().split('T')[0])
      .lte('activity_date', endDate.toISOString().split('T')[0])
      .order('activity_date', { ascending: false });

    if (error) {
      console.error('Error fetching streak data:', error);
      return { currentStreak: 0, longestStreak: 0, totalActiveDays: 0 };
    }

    const activeDays = (logs || []).filter(log => log.has_workout || log.has_nutrition_log);
    
    let currentStreak = 0;
    let longestStreak = 0;
    let tempStreak = 0;
    
    const today = new Date().toISOString().split('T')[0];
    let checkDate = new Date();
    
    // Calculate current streak (starting from today)
    for (let i = 0; i < 30; i++) {
      const dateStr = checkDate.toISOString().split('T')[0];
      const dayLog = activeDays.find(log => log.activity_date === dateStr);
      
      if (dayLog) {
        if (dateStr === today || i > 0) {
          currentStreak++;
        }
      } else if (dateStr !== today) {
        break;
      }
      
      checkDate.setDate(checkDate.getDate() - 1);
    }
    
    // Calculate longest streak
    activeDays.sort((a, b) => new Date(a.activity_date).getTime() - new Date(b.activity_date).getTime());
    
    activeDays.forEach((log, index) => {
      if (index === 0) {
        tempStreak = 1;
      } else {
        const currentDate = new Date(log.activity_date);
        const prevDate = new Date(activeDays[index - 1].activity_date);
        const dayDiff = Math.abs((currentDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24));
        
        if (dayDiff === 1) {
          tempStreak++;
        } else {
          longestStreak = Math.max(longestStreak, tempStreak);
          tempStreak = 1;
        }
      }
    });
    longestStreak = Math.max(longestStreak, tempStreak);

    return {
      currentStreak,
      longestStreak,
      totalActiveDays: activeDays.length
    };
  } catch (error) {
    console.error('Error calculating streak data:', error);
    return { currentStreak: 0, longestStreak: 0, totalActiveDays: 0 };
  }
}

/**
 * Backfill activity data from existing workout and nutrition logs
 */
export async function backfillActivityData(userId: string) {
  try {
    console.log('🔄 Backfilling activity data...');
    
    // Get workout completions from workout_sessions table if it exists
    const { data: workouts, error: workoutError } = await supabase
      .from('workout_sessions')
      .select('completed_at')
      .eq('user_id', userId)
      .eq('status', 'completed')
      .order('completed_at', { ascending: true });

    if (!workoutError && workouts) {
      const workoutDates = workouts.reduce((acc: Record<string, number>, workout) => {
        const date = new Date(workout.completed_at).toISOString().split('T')[0];
        acc[date] = (acc[date] || 0) + 1;
        return acc;
      }, {});

      for (const [date, count] of Object.entries(workoutDates)) {
        await updateDailyActivity(userId, 'workout', count, date);
      }
    }

    // Get nutrition entries from food_log table
    const { data: nutritionLogs, error: nutritionError } = await supabase
      .from('food_log')
      .select('logged_at')
      .eq('user_id', userId)
      .order('logged_at', { ascending: true });

    if (!nutritionError && nutritionLogs) {
      const nutritionDates = nutritionLogs.reduce((acc: Record<string, number>, log) => {
        const date = new Date(log.logged_at).toISOString().split('T')[0];
        acc[date] = (acc[date] || 0) + 1;
        return acc;
      }, {});

      for (const [date, count] of Object.entries(nutritionDates)) {
        await updateDailyActivity(userId, 'nutrition', count, date);
      }
    }

    console.log('✅ Activity data backfill complete');
  } catch (error) {
    console.error('Error backfilling activity data:', error);
  }
}

/**
 * Initialize activity tracking for a new user
 */
export async function initializeUserActivityTracking(userId: string) {
  try {
    // Create initial activity entry for today if user is active
    const today = new Date().toISOString().split('T')[0];
    
    const { data: existingActivity } = await supabase
      .from('daily_activity_log')
      .select('*')
      .eq('user_id', userId)
      .eq('activity_date', today)
      .maybeSingle();

    if (!existingActivity) {
      await supabase
        .from('daily_activity_log')
        .insert({
          user_id: userId,
          activity_date: today,
          has_workout: false,
          has_nutrition_log: false,
          workout_count: 0,
          nutrition_entries_count: 0
        });
    }

    // Optionally backfill data from existing logs
    await backfillActivityData(userId);
  } catch (error) {
    console.error('Error initializing activity tracking:', error);
  }
}