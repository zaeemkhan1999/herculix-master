import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../config/supabase';
import { Theme } from '../../theme';
import { HCard, HButton, HProgressRing, HChip } from '../../components/ui';

// Import nutrition components
import MealPlanViewerV3 from '../../components/nutrition/MealPlanViewerV3';
import FoodSearchModal from '../../components/nutrition/FoodSearchModal';

import MacroGoalsModal from '../../components/nutrition/MacroGoalsModal';

const { width } = Dimensions.get('window');

interface NutritionData {
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  caloriesGoal: number;
  proteinGoal: number;
  carbsGoal: number;
  fatsGoal: number;
}

interface FoodLog {
  id: string;
  food_name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  serving_size: string;
  created_at: string;
}

export default function NutritionScreenV2() {
  const navigation = useNavigation();
  const { user } = useAuth();
  
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [nutritionData, setNutritionData] = useState<NutritionData>({
    calories: 0,
    protein: 0,
    carbs: 0,
    fats: 0,
    caloriesGoal: 2150,
    proteinGoal: 150,
    carbsGoal: 250,
    fatsGoal: 67,
  });
  const [todayLogs, setTodayLogs] = useState<FoodLog[]>([]);
  
  // Modal states
  const [showMealPlanner, setShowMealPlanner] = useState(false);
  const [showFoodSearch, setShowFoodSearch] = useState(false);

  const [showMacroGoals, setShowMacroGoals] = useState(false);

  useEffect(() => {
    loadNutritionData();
  }, [user]);

  const loadNutritionData = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      
      // Load today's nutrition logs
      const { data: logs, error: logsError } = await supabase
        .from('food_log')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', today)
        .order('created_at', { ascending: false });
      
      if (logsError) throw logsError;
      
      // Calculate totals
      const totals = (logs || []).reduce((acc, log) => ({
        calories: acc.calories + (log.calories || 0),
        protein: acc.protein + (log.protein || 0),
        carbs: acc.carbs + (log.carbs || 0),
        fats: acc.fats + (log.fat || 0),
      }), { calories: 0, protein: 0, carbs: 0, fats: 0 });
      
      // Load user's nutrition goals
      const { data: goals, error: goalsError } = await supabase
        .from('user_macro_goals')
        .select('*')
        .eq('user_id', user.id)
        .single();
      
      // Always update goals, using defaults if not set
      setNutritionData({
        ...totals,
        caloriesGoal: goals?.calories_goal || 2150,
        proteinGoal: goals?.protein_goal || 150,
        carbsGoal: goals?.carbs_goal || 250,
        fatsGoal: goals?.fat_goal || 67,
      });
      
      setTodayLogs(logs || []);
    } catch (error) {
      console.error('Error loading nutrition data:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadNutritionData();
    setRefreshing(false);
  };

  const getMealTypeForTime = () => {
    const hour = new Date().getHours();
    if (hour < 11) return 'Breakfast';
    if (hour < 15) return 'Lunch';
    if (hour < 18) return 'Snack';
    return 'Dinner';
  };

  const getProgressColor = (current: number, goal: number) => {
    const percentage = (current / goal) * 100;
    if (percentage < 50) return Theme.colors.accent.error;
    if (percentage < 80) return Theme.colors.accent.warning;
    return Theme.colors.accent.success;
  };

  if (loading && !refreshing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Theme.colors.primary[500]} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={Theme.colors.primary[500]}
            />
          }
          contentContainerStyle={styles.scrollContent}
        >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Nutrition</Text>
          <Text style={styles.headerSubtitle}>
            {nutritionData.caloriesGoal - nutritionData.calories} calories remaining
          </Text>
        </View>

        {/* Daily Overview Card */}
        <HCard variant="gradient" gradientColors={Theme.colors.gradients.primary} style={styles.overviewCard}>
          <Text style={styles.overviewTitle}>Today's Progress</Text>
          
          <View style={styles.caloriesSection}>
            <HProgressRing
              progress={(nutritionData.calories / nutritionData.caloriesGoal) * 100}
              size={120}
              strokeWidth={12}
              color={getProgressColor(nutritionData.calories, nutritionData.caloriesGoal)}
              label={`${nutritionData.calories}`}
              sublabel={`/ ${nutritionData.caloriesGoal} cal`}
            />
          </View>

          {/* Macros */}
          <View style={styles.macrosGrid}>
            <View style={styles.macroItem}>
              <View style={styles.macroHeader}>
                <View style={[styles.macroDot, { backgroundColor: Theme.colors.nutrition.protein }]} />
                <Text style={styles.macroLabel}>Protein</Text>
              </View>
              <Text style={styles.macroValue}>{nutritionData.protein}g</Text>
              <View style={styles.macroBar}>
                <View 
                  style={[
                    styles.macroProgress,
                    { 
                      backgroundColor: Theme.colors.nutrition.protein,
                      width: `${Math.min((nutritionData.protein / nutritionData.proteinGoal) * 100, 100)}%`
                    }
                  ]} 
                />
              </View>
              <Text style={styles.macroGoal}>of {nutritionData.proteinGoal}g</Text>
            </View>

            <View style={styles.macroItem}>
              <View style={styles.macroHeader}>
                <View style={[styles.macroDot, { backgroundColor: Theme.colors.nutrition.carbs }]} />
                <Text style={styles.macroLabel}>Carbs</Text>
              </View>
              <Text style={styles.macroValue}>{nutritionData.carbs}g</Text>
              <View style={styles.macroBar}>
                <View 
                  style={[
                    styles.macroProgress,
                    { 
                      backgroundColor: Theme.colors.nutrition.carbs,
                      width: `${Math.min((nutritionData.carbs / nutritionData.carbsGoal) * 100, 100)}%`
                    }
                  ]} 
                />
              </View>
              <Text style={styles.macroGoal}>of {nutritionData.carbsGoal}g</Text>
            </View>

            <View style={styles.macroItem}>
              <View style={styles.macroHeader}>
                <View style={[styles.macroDot, { backgroundColor: Theme.colors.nutrition.fats }]} />
                <Text style={styles.macroLabel}>Fats</Text>
              </View>
              <Text style={styles.macroValue}>{nutritionData.fats}g</Text>
              <View style={styles.macroBar}>
                <View 
                  style={[
                    styles.macroProgress,
                    { 
                      backgroundColor: Theme.colors.nutrition.fats,
                      width: `${Math.min((nutritionData.fats / nutritionData.fatsGoal) * 100, 100)}%`
                    }
                  ]} 
                />
              </View>
              <Text style={styles.macroGoal}>of {nutritionData.fatsGoal}g</Text>
            </View>
          </View>
        </HCard>

        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => setShowFoodSearch(true)}
          >
            <LinearGradient
              colors={Theme.colors.gradients.success}
              style={styles.actionGradient}
            >
              <Ionicons name="add-circle" size={28} color={Theme.colors.text.primary} />
              <Text style={styles.actionTitle}>Log Food</Text>
              <Text style={styles.actionSubtitle}>{getMealTypeForTime()}</Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => setShowMealPlanner(true)}
          >
            <LinearGradient
              colors={Theme.colors.gradients.purple}
              style={styles.actionGradient}
            >
              <Ionicons name="calendar" size={28} color={Theme.colors.text.primary} />
              <Text style={styles.actionTitle}>Meal Plans</Text>
              <Text style={styles.actionSubtitle}>View & Create</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* Secondary Actions */}
        <View style={styles.secondaryActions}>
          <HButton
            title="Set Macro Goals"
            variant="outlined"
            leftIcon={<Ionicons name="analytics" size={20} color={Theme.colors.primary[500]} />}
            onPress={() => setShowMacroGoals(true)}
            fullWidth
          />
        </View>

        {/* Today's Food Log */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Today's Food</Text>
            <TouchableOpacity>
              <Text style={styles.viewAllText}>View All</Text>
            </TouchableOpacity>
          </View>

          {todayLogs.length > 0 ? (
            <View style={styles.foodLogs}>
              {todayLogs.slice(0, 3).map((log) => (
                <HCard key={log.id} variant="elevated" style={styles.foodLogCard}>
                  <View style={styles.foodLogContent}>
                    <View style={styles.foodInfo}>
                      <Text style={styles.foodName}>{log.food_name}</Text>
                      <Text style={styles.foodDetails}>
                        {log.serving_size} • {new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </Text>
                    </View>
                    <View style={styles.foodMacros}>
                      <Text style={styles.foodCalories}>{log.calories} cal</Text>
                      <View style={styles.foodMacroDetails}>
                        <Text style={styles.foodMacroText}>P: {log.protein}g</Text>
                        <Text style={styles.foodMacroText}>C: {log.carbs}g</Text>
                        <Text style={styles.foodMacroText}>F: {log.fat}g</Text>
                      </View>
                    </View>
                  </View>
                </HCard>
              ))}
              {todayLogs.length > 3 && (
                <TouchableOpacity style={styles.moreItemsButton}>
                  <Text style={styles.moreItemsText}>+{todayLogs.length - 3} more items</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            <HCard variant="elevated" style={styles.emptyCard}>
              <Ionicons name="restaurant-outline" size={48} color={Theme.colors.text.tertiary} />
              <Text style={styles.emptyText}>No food logged today</Text>
              <Text style={styles.emptySubtext}>Start tracking your nutrition</Text>
            </HCard>
          )}
        </View>
      </ScrollView>

      {/* Modals */}
      <MealPlanViewerV3
        visible={showMealPlanner}
        onClose={() => setShowMealPlanner(false)}
      />
      
      <FoodSearchModal
        visible={showFoodSearch}
        onClose={() => {
          setShowFoodSearch(false);
          loadNutritionData();
        }}
        onFoodLogged={() => {
          loadNutritionData();
        }}
      />
      

      <MacroGoalsModal
        visible={showMacroGoals}
        onClose={() => {
          setShowMacroGoals(false);
          loadNutritionData();
        }}
        onSaved={() => {
          loadNutritionData();
        }}
      />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background.secondary,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: Theme.spacing.xl * 2,
    flexGrow: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Theme.colors.background.secondary,
  },
  header: {
    padding: Theme.spacing.lg,
    paddingTop: Theme.spacing.xl,
    backgroundColor: Theme.colors.background.primary,
  },
  headerTitle: {
    ...Theme.typography.heading.h3,
    color: Theme.colors.text.primary,
  },
  headerSubtitle: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.secondary,
    marginTop: Theme.spacing.xs,
  },
  overviewCard: {
    margin: Theme.spacing.md,
    padding: Theme.spacing.lg,
  },
  overviewTitle: {
    ...Theme.typography.heading.h5,
    color: Theme.colors.text.primary,
    textAlign: 'center',
    marginBottom: Theme.spacing.md,
  },
  caloriesSection: {
    alignItems: 'center',
    marginBottom: Theme.spacing.lg,
  },
  macrosGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  macroItem: {
    alignItems: 'center',
    flex: 1,
  },
  macroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Theme.spacing.xs,
  },
  macroDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: Theme.spacing.xs,
  },
  macroLabel: {
    ...Theme.typography.caption.small,
    color: 'rgba(255, 255, 255, 0.9)',
  },
  macroValue: {
    ...Theme.typography.heading.h6,
    color: Theme.colors.text.primary,
    marginBottom: Theme.spacing.xs,
  },
  macroBar: {
    width: 80,
    height: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: Theme.spacing.xs,
  },
  macroProgress: {
    height: '100%',
    borderRadius: 3,
  },
  macroGoal: {
    ...Theme.typography.caption.small,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  quickActions: {
    flexDirection: 'row',
    paddingHorizontal: Theme.spacing.md,
    gap: Theme.spacing.sm,
    marginBottom: Theme.spacing.md,
  },
  actionCard: {
    flex: 1,
    height: 100,
    borderRadius: Theme.radius.lg,
    overflow: 'hidden',
  },
  actionGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Theme.spacing.md,
  },
  actionTitle: {
    ...Theme.typography.heading.h6,
    color: Theme.colors.text.primary,
    marginTop: Theme.spacing.xs,
  },
  actionSubtitle: {
    ...Theme.typography.caption.small,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  secondaryActions: {
    paddingHorizontal: Theme.spacing.md,
    marginBottom: Theme.spacing.lg,
  },
  secondaryButton: {
    marginTop: Theme.spacing.sm,
  },
  section: {
    paddingHorizontal: Theme.spacing.md,
    marginBottom: Theme.spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Theme.spacing.md,
  },
  sectionTitle: {
    ...Theme.typography.heading.h5,
    color: Theme.colors.text.primary,
  },
  viewAllText: {
    ...Theme.typography.body.small,
    color: Theme.colors.primary[500],
  },
  foodLogs: {
    gap: Theme.spacing.sm,
  },
  foodLogCard: {
    marginBottom: Theme.spacing.sm,
  },
  foodLogContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  foodInfo: {
    flex: 1,
  },
  foodName: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.primary,
    fontWeight: '600',
  },
  foodDetails: {
    ...Theme.typography.caption.small,
    color: Theme.colors.text.secondary,
    marginTop: Theme.spacing.xxs,
  },
  foodMacros: {
    alignItems: 'flex-end',
  },
  foodCalories: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.primary,
    fontWeight: '600',
  },
  foodMacroDetails: {
    flexDirection: 'row',
    gap: Theme.spacing.xs,
    marginTop: Theme.spacing.xxs,
  },
  foodMacroText: {
    ...Theme.typography.caption.small,
    color: Theme.colors.text.secondary,
  },
  emptyCard: {
    alignItems: 'center',
    padding: Theme.spacing.xl,
  },
  emptyText: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.primary,
    marginTop: Theme.spacing.md,
  },
  emptySubtext: {
    ...Theme.typography.body.small,
    color: Theme.colors.text.secondary,
    marginTop: Theme.spacing.xs,
  },
  moreItemsButton: {
    alignItems: 'center',
    paddingVertical: Theme.spacing.sm,
    marginTop: Theme.spacing.xs,
  },
  moreItemsText: {
    ...Theme.typography.caption.medium,
    color: Theme.colors.primary[500],
  },
});