import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Theme } from '../../theme';
import { HerculixGradients } from '../../theme/colors';
import { safeMap, isValidArray } from '../../utils/safeArray';
import { supabase } from '../../config/supabase';
import { useAuth } from '../../contexts/AuthContext';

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

export default function ConquerScreen() {
  const { user } = useAuth();
  const [selectedTab, setSelectedTab] = useState<'nutrition' | 'workouts'>('nutrition');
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
  const [loading, setLoading] = useState(false);

  const [showMacroGoals, setShowMacroGoals] = useState(false);
  const [showFoodSearch, setShowFoodSearch] = useState(false);
  const [showMealPlanBuilder, setShowMealPlanBuilder] = useState(false);
  const [showNutritionCoach, setShowNutritionCoach] = useState(false);
  const [nutritionCoachAction, setNutritionCoachAction] = useState<'log_food' | 'meal_plan' | 'macro_setup'>('log_food');

  useEffect(() => {
    if (selectedTab === 'workouts') {
      loadWorkoutStats();
    } else if (selectedTab === 'nutrition') {
      loadNutritionStats();
    }
  }, [selectedTab, user]);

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
    if (volume >= 1000000) {
      return `${(volume / 1000000).toFixed(1)}M`;
    } else if (volume >= 1000) {
      return `${(volume / 1000).toFixed(1)}K`;
    }
    return volume.toString();
  };

  const openNutritionAction = (action: 'log_food' | 'meal_plan' | 'macro_setup' | 'ai_coach') => {
    switch (action) {
      case 'log_food':
        setShowFoodSearch(true);
        break;
      case 'meal_plan':
        setShowMealPlanBuilder(true);
        break;
      case 'macro_setup':
        setShowMacroGoals(true);
        break;
      case 'ai_coach':
        setNutritionCoachAction('log_food');
        setShowNutritionCoach(true);
        break;
    }
  };

  const closeNutritionCoach = () => {
    setShowNutritionCoach(false);
    refreshNutritionData();
  };

  const refreshNutritionData = () => {
    if (selectedTab === 'nutrition') {
      loadNutritionStats();
    }
  };

  return (
    <LinearGradient
      colors={HerculixGradients.dark as any}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea}>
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
            <Ionicons 
              name="nutrition" 
              size={20} 
              color={selectedTab === 'nutrition' ? Theme.colors.primary[500] : Theme.colors.text.secondary} 
            />
            <Text style={[
              styles.tabText,
              selectedTab === 'nutrition' && styles.activeTabText
            ]}>
              NUTRITION
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.tab, selectedTab === 'workouts' && styles.activeTab]}
            onPress={() => setSelectedTab('workouts')}
          >
            <Ionicons 
              name="fitness" 
              size={20} 
              color={selectedTab === 'workouts' ? Theme.colors.primary[500] : Theme.colors.text.secondary} 
            />
            <Text style={[
              styles.tabText,
              selectedTab === 'workouts' && styles.activeTabText
            ]}>
              WORKOUTS
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.scrollView}>
          {selectedTab === 'nutrition' ? (
            <View style={styles.content}>
              {/* Nutrition Stats */}
              <View style={styles.sectionContainer}>
                <Text style={styles.sectionTitle}>TODAY'S NUTRITION</Text>
                {loading ? (
                  <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={Theme.colors.primary[500]} />
                    <Text style={styles.loadingText}>Loading nutrition data...</Text>
                  </View>
                ) : (
                  <View style={styles.nutritionGrid}>
                    <View style={styles.nutritionCard}>
                      <LinearGradient
                        colors={[Theme.colors.accent.success, Theme.colors.accent.successLight]}
                        style={styles.nutritionCardGradient}
                      >
                        <Text style={styles.nutritionNumber}>{nutritionStats.calories}</Text>
                        <Text style={styles.nutritionGoal}>/ {nutritionStats.caloriesGoal}</Text>
                        <Text style={styles.nutritionLabel}>CALORIES</Text>
                      </LinearGradient>
                    </View>
                    
                    <View style={styles.nutritionCard}>
                      <LinearGradient
                        colors={[Theme.colors.primary[500], Theme.colors.primary[400]]}
                        style={styles.nutritionCardGradient}
                      >
                        <Text style={styles.nutritionNumber}>{nutritionStats.protein}g</Text>
                        <Text style={styles.nutritionGoal}>/ {nutritionStats.proteinGoal}g</Text>
                        <Text style={styles.nutritionLabel}>PROTEIN</Text>
                      </LinearGradient>
                    </View>
                    
                    <View style={styles.nutritionCard}>
                      <LinearGradient
                        colors={[Theme.colors.accent.warning, Theme.colors.primary[400]]}
                        style={styles.nutritionCardGradient}
                      >
                        <Text style={styles.nutritionNumber}>{nutritionStats.carbs}g</Text>
                        <Text style={styles.nutritionGoal}>/ {nutritionStats.carbsGoal}g</Text>
                        <Text style={styles.nutritionLabel}>CARBS</Text>
                      </LinearGradient>
                    </View>
                    
                    <View style={styles.nutritionCard}>
                      <LinearGradient
                        colors={[Theme.colors.neutral[700], Theme.colors.neutral[600]]}
                        style={styles.nutritionCardGradient}
                      >
                        <Text style={styles.nutritionNumber}>{nutritionStats.fat}g</Text>
                        <Text style={styles.nutritionGoal}>/ {nutritionStats.fatGoal}g</Text>
                        <Text style={styles.nutritionLabel}>FATS</Text>
                      </LinearGradient>
                    </View>
                  </View>
                )}
              </View>

              {/* Quick Actions */}
              <View style={styles.sectionContainer}>
                <Text style={styles.sectionTitle}>QUICK ACTIONS</Text>
                <View style={styles.quickActionsGrid}>
                  <TouchableOpacity 
                    style={styles.quickActionCard}
                    onPress={() => openNutritionAction('log_food')}
                  >
                    <LinearGradient
                      colors={HerculixGradients.primary as any}
                      style={styles.quickActionGradient}
                    >
                      <Ionicons name="add-circle" size={28} color={Theme.colors.text.primary} />
                      <Text style={styles.quickActionText}>LOG FOOD</Text>
                    </LinearGradient>
                  </TouchableOpacity>

                  <TouchableOpacity 
                    style={styles.quickActionCard}
                    onPress={() => openNutritionAction('meal_plan')}
                  >
                    <LinearGradient
                      colors={[Theme.colors.accent.success, Theme.colors.accent.successLight]}
                      style={styles.quickActionGradient}
                    >
                      <Ionicons name="calendar" size={28} color={Theme.colors.text.primary} />
                      <Text style={styles.quickActionText}>MEAL PLAN</Text>
                    </LinearGradient>
                  </TouchableOpacity>

                  <TouchableOpacity 
                    style={styles.quickActionCard}
                    onPress={() => openNutritionAction('macro_setup')}
                  >
                    <LinearGradient
                      colors={[Theme.colors.accent.warning, Theme.colors.primary[400]]}
                      style={styles.quickActionGradient}
                    >
                      <Ionicons name="analytics" size={28} color={Theme.colors.text.primary} />
                      <Text style={styles.quickActionText}>SET GOALS</Text>
                    </LinearGradient>
                  </TouchableOpacity>

                  <TouchableOpacity 
                    style={styles.quickActionCard}
                    onPress={() => openNutritionAction('ai_coach')}
                  >
                    <LinearGradient
                      colors={[Theme.colors.gradients.sunset[0], Theme.colors.accent.info]}
                      style={styles.quickActionGradient}
                    >
                      <Ionicons name="chatbubble-ellipses" size={28} color={Theme.colors.text.primary} />
                      <Text style={styles.quickActionText}>AI COACH</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Today's Meals */}
              <View style={styles.sectionContainer}>
                <Text style={styles.sectionTitle}>TODAY'S MEALS</Text>
                {isValidArray(todayFoodLogs) ? (
                  <View style={styles.mealsContainer}>
                    {safeMap(todayFoodLogs, (meal, index) => (
                      <View key={meal.id || index} style={styles.mealCard}>
                        <View style={styles.mealInfo}>
                          <Text style={styles.mealName}>{meal.food_name}</Text>
                          <Text style={styles.mealMacros}>
                            {meal.calories} cal • {meal.protein}g protein • {meal.carbs}g carbs • {meal.fat}g fat
                          </Text>
                        </View>
                        <Text style={styles.mealTime}>
                          {new Date(meal.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : (
                  <View style={styles.emptyState}>
                    <Ionicons name="restaurant-outline" size={48} color={Theme.colors.text.secondary} />
                    <Text style={styles.emptyText}>No meals logged today</Text>
                    <Text style={styles.emptySubtext}>Start tracking your nutrition with AI coach</Text>
                  </View>
                )}
              </View>
            </View>
          ) : (
            <View style={styles.content}>
              {/* Workout Stats */}
              <View style={styles.sectionContainer}>
                <Text style={styles.sectionTitle}>WORKOUT PROGRESS</Text>
                {loading ? (
                  <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={Theme.colors.primary[500]} />
                    <Text style={styles.loadingText}>Loading stats...</Text>
                  </View>
                ) : (
                  <>
                    {/* Primary Stats Row */}
                    <View style={styles.workoutStatsGrid}>
                      <View style={styles.workoutStatCard}>
                        <LinearGradient
                          colors={[Theme.colors.primary[500], Theme.colors.primary[600]]}
                          style={styles.workoutStatGradient}
                        >
                          <Ionicons name="flash" size={28} color={Theme.colors.text.primary} />
                          <Text style={styles.workoutStatNumber}>{workoutStats.thisWeekCount}</Text>
                          <Text style={styles.workoutStatLabel}>THIS WEEK</Text>
                        </LinearGradient>
                      </View>
                      
                      <View style={styles.workoutStatCard}>
                        <LinearGradient
                          colors={[Theme.colors.accent.success, Theme.colors.accent.successLight]}
                          style={styles.workoutStatGradient}
                        >
                          <Ionicons name="trophy" size={28} color={Theme.colors.text.primary} />
                          <Text style={styles.workoutStatNumber}>{workoutStats.currentStreak}</Text>
                          <Text style={styles.workoutStatLabel}>STREAK</Text>
                        </LinearGradient>
                      </View>
                    </View>

                    {/* Volume Tracking Section */}
                    <View style={styles.volumeSection}>
                      <Text style={styles.volumeSectionTitle}>VOLUME TRACKING</Text>
                      
                      {/* Total Volume Card */}
                      <View style={styles.volumeMainCard}>
                        <LinearGradient
                          colors={[Theme.colors.accent.warning, Theme.colors.primary[400]]}
                          style={styles.volumeMainGradient}
                        >
                          <View style={styles.volumeMainContent}>
                            <View style={styles.volumeMainLeft}>
                              <Ionicons name="barbell" size={32} color={Theme.colors.text.primary} />
                              <View style={styles.volumeMainText}>
                                <Text style={styles.volumeMainLabel}>TOTAL VOLUME</Text>
                                <Text style={styles.volumeMainValue}>{formatVolume(workoutStats.totalVolume)} kg</Text>
                              </View>
                            </View>
                            <View style={styles.volumeMainRight}>
                              <Text style={styles.volumeMainWorkouts}>{workoutStats.totalWorkouts}</Text>
                              <Text style={styles.volumeMainWorkoutsLabel}>WORKOUTS</Text>
                            </View>
                          </View>
                        </LinearGradient>
                      </View>

                      {/* Secondary Volume Stats */}
                      <View style={styles.volumeSecondaryGrid}>
                        <View style={styles.volumeSecondaryCard}>
                          <LinearGradient
                            colors={[Theme.colors.neutral[700], Theme.colors.neutral[600]]}
                            style={styles.volumeSecondaryGradient}
                          >
                            <Ionicons name="analytics" size={24} color={Theme.colors.text.primary} />
                            <Text style={styles.volumeSecondaryNumber}>{formatVolume(workoutStats.avgVolumePerWorkout)}</Text>
                            <Text style={styles.volumeSecondaryLabel}>AVG/WORKOUT</Text>
                          </LinearGradient>
                        </View>
                        
                        <View style={styles.volumeSecondaryCard}>
                          <LinearGradient
                            colors={[Theme.colors.primary[400], Theme.colors.primary[500]]}
                            style={styles.volumeSecondaryGradient}
                          >
                            <Ionicons name="trending-up" size={24} color={Theme.colors.text.primary} />
                            <Text style={styles.volumeSecondaryNumber}>{Math.round((workoutStats.totalVolume / 7) || 0)}</Text>
                            <Text style={styles.volumeSecondaryLabel}>KG/DAY AVG</Text>
                          </LinearGradient>
                        </View>
                      </View>
                    </View>
                  </>
                )}
              </View>

              {/* Recent Workouts */}
              <View style={styles.sectionContainer}>
                <Text style={styles.sectionTitle}>RECENT WORKOUTS</Text>
                <View style={styles.emptyState}>
                  <Ionicons name="barbell-outline" size={48} color={Theme.colors.text.secondary} />
                  <Text style={styles.emptyText}>No workouts completed</Text>
                  <Text style={styles.emptySubtext}>Complete workouts to see them here</Text>
                </View>
              </View>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>

      {/* Nutrition Modals */}


      <MacroGoalsModal
        visible={showMacroGoals}
        onClose={() => setShowMacroGoals(false)}
        onSaved={refreshNutritionData}
      />

      <FoodSearchModal
        visible={showFoodSearch}
        onClose={() => setShowFoodSearch(false)}
        onFoodLogged={refreshNutritionData}
      />

      <EnhancedMealPlanBuilder
        visible={showMealPlanBuilder}
        onClose={() => setShowMealPlanBuilder(false)}
        onPlanCreated={refreshNutritionData}
      />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 24,
    paddingVertical: 32,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: Theme.colors.text.primary,
    letterSpacing: 4,
    fontFamily: 'monospace',
  },
  headerSubtitle: {
    fontSize: 12,
    color: Theme.colors.primary[500],
    letterSpacing: 2,
    marginTop: 4,
    fontFamily: 'monospace',
  },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: 24,
    marginBottom: 24,
    backgroundColor: Theme.colors.neutral[900],
    borderRadius: 16,
    padding: 4,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  activeTab: {
    backgroundColor: Theme.colors.primary[500],
  },
  tabText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: Theme.colors.text.secondary,
    marginLeft: 8,
    letterSpacing: 1,
    fontFamily: 'monospace',
  },
  activeTabText: {
    color: Theme.colors.text.primary,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingBottom: 32,
  },
  sectionContainer: {
    paddingHorizontal: 24,
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Theme.colors.text.secondary,
    letterSpacing: 2,
    marginBottom: 16,
    fontFamily: 'monospace',
  },
  nutritionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  nutritionCard: {
    width: '48%',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 16,
  },
  nutritionCardGradient: {
    padding: 20,
    alignItems: 'center',
  },
  nutritionNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Theme.colors.text.primary,
    marginBottom: 4,
    fontFamily: 'monospace',
  },
  nutritionLabel: {
    fontSize: 10,
    color: Theme.colors.text.primary,
    letterSpacing: 1,
    fontFamily: 'monospace',
  },
  addButton: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  addButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
  },
  addButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Theme.colors.text.primary,
    marginLeft: 8,
    letterSpacing: 1,
    fontFamily: 'monospace',
  },
  workoutStatsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  workoutStatCard: {
    width: '48%',
    borderRadius: 16,
    overflow: 'hidden',
  },
  workoutStatGradient: {
    padding: 20,
    alignItems: 'center',
  },
  workoutStatNumber: {
    fontSize: 32,
    fontWeight: 'bold',
    color: Theme.colors.text.primary,
    marginVertical: 8,
    fontFamily: 'monospace',
  },
  workoutStatLabel: {
    fontSize: 10,
    color: Theme.colors.text.primary,
    letterSpacing: 1,
    fontFamily: 'monospace',
  },
  emptyState: {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: 16,
    padding: 40,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
  },
  emptyText: {
    fontSize: 16,
    color: Theme.colors.text.primary,
    marginTop: 16,
    fontWeight: '600',
  },
  emptySubtext: {
    fontSize: 12,
    color: Theme.colors.text.secondary,
    marginTop: 4,
    textAlign: 'center',
  },
  loadingContainer: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  loadingText: {
    color: Theme.colors.text.secondary,
    fontSize: 14,
    marginTop: 12,
    fontFamily: 'monospace',
  },
  volumeSection: {
    marginTop: 24,
  },
  volumeSectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: Theme.colors.text.secondary,
    letterSpacing: 2,
    marginBottom: 16,
    fontFamily: 'monospace',
    textTransform: 'uppercase',
  },
  volumeMainCard: {
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 16,
  },
  volumeMainGradient: {
    padding: 24,
  },
  volumeMainContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  volumeMainLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  volumeMainText: {
    marginLeft: 16,
    flex: 1,
  },
  volumeMainLabel: {
    fontSize: 12,
    color: Theme.colors.text.primary,
    fontFamily: 'monospace',
    letterSpacing: 1,
    opacity: 0.9,
  },
  volumeMainValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: Theme.colors.text.primary,
    fontFamily: 'monospace',
    marginTop: 4,
  },
  volumeMainRight: {
    alignItems: 'flex-end',
  },
  volumeMainWorkouts: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Theme.colors.text.primary,
    fontFamily: 'monospace',
  },
  volumeMainWorkoutsLabel: {
    fontSize: 10,
    color: Theme.colors.text.primary,
    fontFamily: 'monospace',
    letterSpacing: 1,
    marginTop: 2,
    opacity: 0.8,
  },
  volumeSecondaryGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  volumeSecondaryCard: {
    flex: 1,
    borderRadius: 16,
    overflow: 'hidden',
  },
  volumeSecondaryGradient: {
    padding: 16,
    alignItems: 'center',
    minHeight: 100,
    justifyContent: 'center',
  },
  volumeSecondaryNumber: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Theme.colors.text.primary,
    fontFamily: 'monospace',
    marginVertical: 8,
  },
  volumeSecondaryLabel: {
    fontSize: 10,
    color: Theme.colors.text.primary,
    fontFamily: 'monospace',
    letterSpacing: 1,
    textAlign: 'center',
    opacity: 0.9,
  },
  // Nutrition-specific styles
  nutritionGoal: {
    fontSize: 10,
    color: Theme.colors.text.primary,
    opacity: 0.7,
    fontFamily: 'monospace',
    marginTop: 2,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  quickActionCard: {
    width: '48%',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 16,
  },
  quickActionGradient: {
    padding: 16,
    alignItems: 'center',
    minHeight: 80,
    justifyContent: 'center',
  },
  quickActionText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: Theme.colors.text.primary,
    marginTop: 8,
    letterSpacing: 1,
    fontFamily: 'monospace',
    textAlign: 'center',
  },
  mealsContainer: {
    gap: 12,
  },
  mealCard: {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  mealInfo: {
    flex: 1,
  },
  mealName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Theme.colors.text.primary,
    marginBottom: 4,
  },
  mealMacros: {
    fontSize: 12,
    color: Theme.colors.text.secondary,
  },
  mealTime: {
    fontSize: 12,
    color: Theme.colors.text.secondary,
    fontFamily: 'monospace',
  },
}); 