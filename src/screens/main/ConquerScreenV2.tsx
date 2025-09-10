import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Theme } from '../../theme';
import { HCard, HButton, HChip, HProgressRing } from '../../components/ui';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../config/supabase';

// Assuming modals are updated to V2 versions

import MacroGoalsModal from '../../components/nutrition/MacroGoalsModal';
import FoodSearchModal from '../../components/nutrition/FoodSearchModal';
import EnhancedMealPlanBuilder from '../../components/nutrition/EnhancedMealPlanBuilder';

interface WorkoutStats {
  totalVolume: number;
  thisWeekCount: number;
  currentStreak: number;
  totalWorkouts: number;
  avgVolumePerWorkout: number;
}

interface NutritionStats {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  caloriesGoal: number;
  proteinGoal: number;
  carbsGoal: number;
  fatGoal: number;
}

export default function ConquerScreenV2() {
  const { user } = useAuth();
  const [selectedTab, setSelectedTab] = useState<'nutrition' | 'workouts'>('nutrition');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  
  // State for modals

  const [showMacroGoals, setShowMacroGoals] = useState(false);
  const [showFoodSearch, setShowFoodSearch] = useState(false);
  const [showMealPlanBuilder, setShowMealPlanBuilder] = useState(false);
  
  // Data states
  const [workoutStats, setWorkoutStats] = useState<WorkoutStats>({
    totalVolume: 0,
    thisWeekCount: 0,
    currentStreak: 0,
    totalWorkouts: 0,
    avgVolumePerWorkout: 0,
  });
  const [nutritionStats, setNutritionStats] = useState<NutritionStats>({
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
    caloriesGoal: 2000,
    proteinGoal: 150,
    carbsGoal: 250,
    fatGoal: 67,
  });
  const [todayFoodLogs, setTodayFoodLogs] = useState<any[]>([]);

  useEffect(() => {
    loadDataForTab(selectedTab);
  }, [selectedTab, user]);

  const loadDataForTab = (tab: 'nutrition' | 'workouts') => {
    if (tab === 'workouts') {
      loadWorkoutStats();
    } else {
      loadNutritionStats();
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadDataForTab(selectedTab);
    setRefreshing(false);
  };
  
  const loadWorkoutStats = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      // Get current week date range
      const today = new Date();
      const startOfWeek = new Date(today);
      startOfWeek.setDate(today.getDate() - today.getDay());
      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 6);

      // Calculate total volume from workout logs
      const { data: workoutLogs, error: logsError } = await supabase
        .from('workout_log')
        .select('weight_actual, reps, date')
        .eq('user_id', user.id);

      if (logsError) throw logsError;

      // Calculate total volume (weight * reps for all sets)
      const totalVolume = (workoutLogs || []).reduce((sum, log) => {
        return sum + (log.weight_actual * log.reps);
      }, 0);

      // Get this week's workouts count
      const { data: thisWeekLogs, error: weekError } = await supabase
        .from('workout_log')
        .select('workout_id')
        .eq('user_id', user.id)
        .gte('date', startOfWeek.toISOString())
        .lte('date', endOfWeek.toISOString());

      if (weekError) throw weekError;

      // Count unique workouts this week
      const uniqueWorkoutIds = new Set(thisWeekLogs?.map(log => log.workout_id) || []);
      const thisWeekCount = uniqueWorkoutIds.size;

      // Get user streak
      const { data: userStreak, error: streakError } = await supabase
        .from('user_streaks')
        .select('current_streak')
        .eq('user_id', user.id)
        .single();

      if (streakError && streakError.code !== 'PGRST116') throw streakError;

      // Get total completed workouts
      const [totalManual, totalGenerated] = await Promise.all([
        supabase
          .from('manual_plan')
          .select('*', { count: 'exact' })
          .eq('user_id', user.id)
          .eq('status', 'completed'),
        supabase
          .from('generated_workout')
          .select('*', { count: 'exact' })
          .eq('user_id', user.id)
          .eq('completion_status', 'completed')
      ]);

      const totalWorkouts = (totalManual.count || 0) + (totalGenerated.count || 0);
      const avgVolumePerWorkout = totalWorkouts > 0 ? Math.round(totalVolume / totalWorkouts) : 0;

      setWorkoutStats({
        totalVolume: Math.round(totalVolume),
        thisWeekCount,
        currentStreak: userStreak?.current_streak || 0,
        totalWorkouts,
        avgVolumePerWorkout,
      });
    } catch (error) {
      console.error('Error loading workout stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadNutritionStats = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const today = new Date().toISOString().split('T')[0];

      // Load today's food logs
      const { data: foodLogs, error: logsError } = await supabase
        .from('food_log')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', today);

      if (logsError) throw logsError;

      // Calculate total macros for today
      const totalMacros = (foodLogs || []).reduce((sum, log) => ({
        calories: sum.calories + log.calories,
        protein: sum.protein + log.protein,
        carbs: sum.carbs + log.carbs,
        fat: sum.fat + log.fat,
      }), { calories: 0, protein: 0, carbs: 0, fat: 0 });

      // Load user's macro goals
      const { data: macroGoals, error: goalsError } = await supabase
        .from('user_macro_goals')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (goalsError && goalsError.code !== 'PGRST116') throw goalsError;

      setNutritionStats({
        ...totalMacros,
        caloriesGoal: macroGoals?.calories_goal || 2000,
        proteinGoal: macroGoals?.protein_goal || 150,
        carbsGoal: macroGoals?.carbs_goal || 250,
        fatGoal: macroGoals?.fat_goal || 67,
      });

      setTodayFoodLogs(foodLogs || []);
    } catch (error) {
      console.error('Error loading nutrition stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatVolume = (volume: number): string => {
    if (volume >= 1000000) return `${(volume / 1000000).toFixed(1)}M`;
    if (volume >= 1000) return `${(volume / 1000).toFixed(1)}K`;
    return volume.toString();
  };

  const renderNutritionTab = () => (
    <ScrollView
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Today's Goal */}
      <HCard variant="gradient" gradientColors={Theme.colors.gradients.success} style={styles.goalCard}>
        <View style={styles.goalHeader}>
          <Text style={styles.goalTitle}>Today's Goal</Text>
          <HChip 
            label={nutritionStats.calories >= nutritionStats.caloriesGoal ? "Goal Met!" : "On Track"} 
            size="small" 
            variant="filled" 
            color="success" 
          />
        </View>
        <View style={styles.progressRings}>
          <HProgressRing 
            progress={(nutritionStats.calories / nutritionStats.caloriesGoal) * 100} 
            size={80} 
            strokeWidth={8} 
            label={nutritionStats.calories.toString()} 
            sublabel="cal" 
          />
          <HProgressRing 
            progress={(nutritionStats.protein / nutritionStats.proteinGoal) * 100} 
            size={80} 
            strokeWidth={8} 
            color={Theme.colors.nutrition.protein} 
            label={`${nutritionStats.protein}g`} 
            sublabel="protein" 
          />
          <HProgressRing 
            progress={(nutritionStats.carbs / nutritionStats.carbsGoal) * 100} 
            size={80} 
            strokeWidth={8} 
            color={Theme.colors.nutrition.carbs} 
            label={`${nutritionStats.carbs}g`} 
            sublabel="carbs" 
          />
          <HProgressRing 
            progress={(nutritionStats.fat / nutritionStats.fatGoal) * 100} 
            size={80} 
            strokeWidth={8} 
            color={Theme.colors.nutrition.fats} 
            label={`${nutritionStats.fat}g`} 
            sublabel="fat" 
          />
        </View>
      </HCard>

      {/* Quick Actions */}
      <View style={styles.quickActions}>
        <TouchableOpacity style={styles.actionButton} onPress={() => setShowFoodSearch(true)}>
          <Ionicons name="add-circle-outline" size={24} color={Theme.colors.primary[500]} />
          <Text style={styles.actionLabel}>Log Food</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionButton} onPress={() => setShowMealPlanBuilder(true)}>
          <Ionicons name="calendar-outline" size={24} color={Theme.colors.primary[500]} />
          <Text style={styles.actionLabel}>Meal Plan</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionButton} onPress={() => setShowMacroGoals(true)}>
          <Ionicons name="analytics-outline" size={24} color={Theme.colors.primary[500]} />
          <Text style={styles.actionLabel}>Set Goals</Text>
        </TouchableOpacity>

      </View>
      
      {/* Today's Meals */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Today's Meals</Text>
        {/* Map through todayFoodLogs to render meal cards */}
        <HCard variant="elevated" style={styles.mealCard}>
           <Text>Breakfast: Protein Shake</Text>
        </HCard>
      </View>
    </ScrollView>
  );

  const renderWorkoutsTab = () => (
    <ScrollView
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
       <HCard variant="gradient" gradientColors={Theme.colors.gradients.primary} style={styles.goalCard}>
        <View style={styles.goalHeader}>
          <Text style={styles.goalTitle}>Workout Progress</Text>
        </View>
        <View style={styles.progressRings}>
          <HProgressRing 
            progress={(workoutStats.thisWeekCount / 5) * 100} 
            size={80} 
            strokeWidth={8} 
            label={`${workoutStats.thisWeekCount}/5`} 
            sublabel="this week" 
          />
          <HProgressRing 
            progress={Math.min(workoutStats.currentStreak * 10, 100)} 
            size={80} 
            strokeWidth={8} 
            color={Theme.colors.accent.warning} 
            label={workoutStats.currentStreak.toString()} 
            sublabel="streak" 
          />
          <HProgressRing 
            progress={Math.min((workoutStats.totalWorkouts / 100) * 100, 100)} 
            size={80} 
            strokeWidth={8} 
            color={Theme.colors.accent.success} 
            label={workoutStats.totalWorkouts.toString()} 
            sublabel="total" 
          />
        </View>
      </HCard>
      
      <HCard variant="elevated" style={styles.volumeCard}>
        <Text style={styles.sectionTitle}>Volume Tracking</Text>
        <Text style={styles.volumeValue}>{formatVolume(workoutStats.totalVolume)} kg</Text>
        <Text style={styles.volumeLabel}>Total Volume Lifted</Text>
        
        <View style={styles.volumeStats}>
          <View style={styles.volumeStat}>
            <Text style={styles.volumeStatValue}>{formatVolume(workoutStats.avgVolumePerWorkout)}</Text>
            <Text style={styles.volumeStatLabel}>Avg per Workout</Text>
          </View>
          <View style={styles.volumeStat}>
            <Text style={styles.volumeStatValue}>{workoutStats.totalWorkouts}</Text>
            <Text style={styles.volumeStatLabel}>Total Workouts</Text>
          </View>
        </View>
      </HCard>
    </ScrollView>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>CONQUER</Text>
        <Text style={styles.headerSubtitle}>TRACK & DOMINATE</Text>
      </View>
      
      {/* Tab Selector */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, selectedTab === 'nutrition' && styles.activeTab]}
          onPress={() => setSelectedTab('nutrition')}
        >
          <Ionicons name="nutrition" size={20} color={selectedTab === 'nutrition' ? Theme.colors.primary[500] : Theme.colors.text.secondary} />
          <Text style={[styles.tabText, selectedTab === 'nutrition' && styles.activeTabText]}>
            Nutrition
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, selectedTab === 'workouts' && styles.activeTab]}
          onPress={() => setSelectedTab('workouts')}
        >
          <Ionicons name="fitness" size={20} color={selectedTab === 'workouts' ? Theme.colors.primary[500] : Theme.colors.text.secondary} />
          <Text style={[styles.tabText, selectedTab === 'workouts' && styles.activeTabText]}>
            Workouts
          </Text>
        </TouchableOpacity>
      </View>
      
      <View style={styles.content}>
        {selectedTab === 'nutrition' ? renderNutritionTab() : renderWorkoutsTab()}
      </View>
      
      {/* Modals */}
      <FoodSearchModal
        visible={showFoodSearch}
        onClose={() => {
          setShowFoodSearch(false);
          loadNutritionStats();
        }}
        onFoodLogged={() => {
          loadNutritionStats();
        }}
      />
      
      <EnhancedMealPlanBuilder
        visible={showMealPlanBuilder}
        onClose={() => {
          setShowMealPlanBuilder(false);
          loadNutritionStats();
        }}
        onPlanCreated={() => {
          loadNutritionStats();
        }}
      />
      
      <MacroGoalsModal
        visible={showMacroGoals}
        onClose={() => {
          setShowMacroGoals(false);
          loadNutritionStats();
        }}
        onSaved={() => {
          loadNutritionStats();
        }}
      />
      

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background.secondary,
  },
  header: {
    padding: Theme.spacing.lg,
    alignItems: 'center',
    backgroundColor: Theme.colors.background.primary,
  },
  headerTitle: {
    ...Theme.typography.heading.h3,
    color: Theme.colors.text.primary,
  },
  headerSubtitle: {
    ...Theme.typography.body.small,
    color: Theme.colors.text.secondary,
  },
  tabContainer: {
    flexDirection: 'row',
    margin: Theme.spacing.md,
    backgroundColor: Theme.colors.background.primary,
    borderRadius: Theme.radius.full,
    padding: Theme.spacing.xs,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Theme.spacing.sm,
    borderRadius: Theme.radius.full,
  },
  activeTab: {
    backgroundColor: Theme.colors.primary[500],
  },
  tabText: {
    ...Theme.typography.button.medium,
    color: Theme.colors.text.primary,
    marginLeft: Theme.spacing.xs,
  },
  activeTabText: {
    color: Theme.colors.text.primary,
  },
  content: {
    flex: 1,
    paddingHorizontal: Theme.spacing.md,
  },
  goalCard: {
    marginBottom: Theme.spacing.md,
  },
  goalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Theme.spacing.md,
  },
  goalTitle: {
    ...Theme.typography.heading.h5,
    color: Theme.colors.text.primary,
  },
  progressRings: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    flexWrap: 'wrap',
    gap: Theme.spacing.sm,
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: Theme.colors.background.primary,
    padding: Theme.spacing.md,
    borderRadius: Theme.radius.lg,
    marginBottom: Theme.spacing.md,
  },
  actionButton: {
    alignItems: 'center',
  },
  actionLabel: {
    ...Theme.typography.caption.small,
    color: Theme.colors.text.secondary,
    marginTop: Theme.spacing.xs,
  },
  section: {
    marginBottom: Theme.spacing.md,
  },
  sectionTitle: {
    ...Theme.typography.heading.h6,
    color: Theme.colors.text.primary,
    marginBottom: Theme.spacing.md,
  },
  mealCard: {
    marginBottom: Theme.spacing.sm,
  },
  volumeCard: {
    alignItems: 'center',
  },
  volumeValue: {
    ...Theme.typography.heading.h1,
    color: Theme.colors.primary[500],
    marginVertical: Theme.spacing.sm,
  },
  volumeLabel: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.secondary,
  },
  volumeStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: Theme.spacing.lg,
  },
  volumeStat: {
    alignItems: 'center',
  },
  volumeStatValue: {
    ...Theme.typography.heading.h5,
    color: Theme.colors.text.primary,
  },
  volumeStatLabel: {
    ...Theme.typography.caption.small,
    color: Theme.colors.text.secondary,
    marginTop: Theme.spacing.xs,
  },
});