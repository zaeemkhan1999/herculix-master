import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Theme } from '../../theme';
import { HerculixGradients } from '../../theme/colors';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../config/supabase';
import ScientificMealGenerator from './ScientificMealGenerator';
import InteractiveGoalSetting from './InteractiveGoalSetting';
import EnhancedFoodSearchModal from './EnhancedFoodSearchModal';
import NutritionCoachModal from './NutritionCoachModal';
import { validateMealNutrition, generateNutritionRecommendations } from '../../lib/nutrition/usdaValidator';

interface NutritionStats {
  today_calories: number;
  today_protein: number;
  today_carbs: number;
  today_fat: number;
  goal_calories: number;
  goal_protein: number;
  goal_carbs: number;
  goal_fat: number;
}

interface MealSuggestion {
  id: string;
  meal_name: string;
  meal_type: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  confidence_score: number;
  scientific_notes: string;
}

export default function EnhancedNutritionDashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<NutritionStats | null>(null);
  const [mealSuggestions, setMealSuggestions] = useState<MealSuggestion[]>([]);
  const [showMealGenerator, setShowMealGenerator] = useState(false);
  const [showGoalSetting, setShowGoalSetting] = useState(false);
  const [showFoodSearch, setShowFoodSearch] = useState(false);
  const [showNutritionCoach, setShowNutritionCoach] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    if (user) {
      loadNutritionData();
    }
  }, [user, selectedDate]);

  const loadNutritionData = async () => {
    if (!user) return;

    setLoading(true);
    try {
      // Load today's nutrition data
      const { data: todayFoods } = await supabase
        .from('food_log')
        .select('calories, protein, carbs, fat')
        .eq('user_id', user.id)
        .gte('logged_at', `${selectedDate}T00:00:00`)
        .lte('logged_at', `${selectedDate}T23:59:59`);

      // Load nutrition goals
      const { data: goals } = await supabase
        .from('nutrition_goals')
        .select('calories_goal, protein_goal, carbs_goal, fat_goal')
        .eq('user_id', user.id)
        .single();

      // Calculate today's totals
      const todayTotals = todayFoods?.reduce((acc, food) => ({
        calories: acc.calories + (food.calories || 0),
        protein: acc.protein + (food.protein || 0),
        carbs: acc.carbs + (food.carbs || 0),
        fat: acc.fat + (food.fat || 0)
      }), { calories: 0, protein: 0, carbs: 0, fat: 0 }) || { calories: 0, protein: 0, carbs: 0, fat: 0 };

      setStats({
        today_calories: Math.round(todayTotals.calories),
        today_protein: Math.round(todayTotals.protein * 10) / 10,
        today_carbs: Math.round(todayTotals.carbs * 10) / 10,
        today_fat: Math.round(todayTotals.fat * 10) / 10,
        goal_calories: goals?.calories_goal || 2000,
        goal_protein: goals?.protein_goal || 150,
        goal_carbs: goals?.carbs_goal || 250,
        goal_fat: goals?.fat_goal || 67
      });

      // Generate meal suggestions based on remaining macros
      generateMealSuggestions(todayTotals, goals);

    } catch (error) {
      console.error('Error loading nutrition data:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateMealSuggestions = (
    todayTotals: { calories: number; protein: number; carbs: number; fat: number },
    goals: any
  ) => {
    const remainingCalories = (goals?.calories_goal || 2000) - todayTotals.calories;
    const remainingProtein = (goals?.protein_goal || 150) - todayTotals.protein;
    const remainingCarbs = (goals?.carbs_goal || 250) - todayTotals.carbs;
    const remainingFat = (goals?.fat_goal || 67) - todayTotals.fat;

    const suggestions: MealSuggestion[] = [];

    // Generate suggestions for different meal types based on remaining macros
    const mealTypes = ['breakfast', 'lunch', 'dinner', 'snack'];
    const currentHour = new Date().getHours();

    mealTypes.forEach((mealType, index) => {
      const isAppropriateTime = 
        (mealType === 'breakfast' && currentHour < 11) ||
        (mealType === 'lunch' && currentHour >= 11 && currentHour < 16) ||
        (mealType === 'dinner' && currentHour >= 16 && currentHour < 22) ||
        (mealType === 'snack' && (currentHour < 11 || currentHour >= 22));

      if (isAppropriateTime && remainingCalories > 200) {
        const mealCalories = Math.min(remainingCalories * 0.4, 600);
        const mealProtein = Math.min(remainingProtein * 0.4, 40);
        const mealCarbs = Math.min(remainingCarbs * 0.4, 60);
        const mealFat = Math.min(remainingFat * 0.4, 20);

        const recommendations = generateNutritionRecommendations(
          mealType,
          { calories: mealCalories, protein: mealProtein, carbs: mealCarbs, fat: mealFat },
          'maintenance'
        );

        suggestions.push({
          id: `suggestion_${index}`,
          meal_name: `Smart ${mealType.charAt(0).toUpperCase() + mealType.slice(1)}`,
          meal_type: mealType,
          calories: Math.round(mealCalories),
          protein: Math.round(mealProtein * 10) / 10,
          carbs: Math.round(mealCarbs * 10) / 10,
          fat: Math.round(mealFat * 10) / 10,
          confidence_score: 0.85,
          scientific_notes: recommendations[0] || 'Optimized for your nutrition goals'
        });
      }
    });

    setMealSuggestions(suggestions);
  };

  const handleMealGenerated = async (meal: any) => {
    if (!user) return;

    try {
      // Validate the generated meal
      const validation = validateMealNutrition(meal.foods.map((food: any) => ({
        food_name: food.food_name,
        portion: food.portion,
        calories: food.calories,
        protein: food.protein,
        carbs: food.carbs,
        fat: food.fat
      })));

      if (!validation.isValid) {
        Alert.alert(
          'Nutrition Validation Warning',
          `Some nutrition data may need verification:\n\n${validation.issues.slice(0, 2).join('\n')}`,
          [
            { text: 'Continue Anyway', onPress: () => saveGeneratedMeal(meal) },
            { text: 'Regenerate', style: 'cancel' }
          ]
        );
        return;
      }

      await saveGeneratedMeal(meal);
    } catch (error) {
      console.error('Error handling generated meal:', error);
      Alert.alert('Error', 'Failed to save generated meal');
    }
  };

  const saveGeneratedMeal = async (meal: any) => {
    if (!user) return;

    try {
      // Save each food item to the food log
      const foodLogEntries = meal.foods.map((food: any) => ({
        user_id: user.id,
        food_name: food.food_name,
        calories: food.calories,
        protein: food.protein,
        carbs: food.carbs,
        fat: food.fat,
        serving_size: food.portion,
        serving_unit: 'g',
        meal_type: meal.meal_type,
        source: 'scientific_generator',
        usda_fdc_id: food.usda_id !== 'fallback' ? parseInt(food.usda_id) : null,
        logged_at: new Date().toISOString()
      }));

      const { error } = await supabase
        .from('food_log')
        .insert(foodLogEntries);

      if (error) throw error;

      Alert.alert('Success!', 'Your scientific meal has been added to your food log!');
      loadNutritionData(); // Refresh data
    } catch (error) {
      console.error('Error saving meal:', error);
      Alert.alert('Error', 'Failed to save meal to food log');
    }
  };

  const getProgressPercentage = (current: number, goal: number): number => {
    return Math.min(Math.max((current / goal) * 100, 0), 100);
  };

  const getProgressColor = (percentage: number): string => {
    if (percentage >= 90) return Theme.colors.accent.success;
    if (percentage >= 70) return Theme.colors.accent.warning;
    return Theme.colors.accent.error;
  };

  const renderNutritionStats = () => {
    if (!stats) return null;

    const macros = [
      { label: 'Calories', current: stats.today_calories, goal: stats.goal_calories, unit: 'cal' },
      { label: 'Protein', current: stats.today_protein, goal: stats.goal_protein, unit: 'g' },
      { label: 'Carbs', current: stats.today_carbs, goal: stats.goal_carbs, unit: 'g' },
      { label: 'Fat', current: stats.today_fat, goal: stats.goal_fat, unit: 'g' }
    ];

    return (
      <View style={styles.statsContainer}>
        <Text style={styles.statsTitle}>Today's Progress</Text>
        <View style={styles.macroGrid}>
          {macros.map((macro, index) => {
            const percentage = getProgressPercentage(macro.current, macro.goal);
            const color = getProgressColor(percentage);
            
            return (
              <View key={index} style={styles.macroCard}>
                <View style={styles.macroHeader}>
                  <Text style={styles.macroLabel}>{macro.label}</Text>
                  <Text style={styles.macroPercentage}>{percentage.toFixed(0)}%</Text>
                </View>
                <View style={styles.progressBar}>
                  <View 
                    style={[
                      styles.progressFill, 
                      { width: `${percentage}%`, backgroundColor: color }
                    ]} 
                  />
                </View>
                <Text style={styles.macroValues}>
                  {macro.current}/{macro.goal} {macro.unit}
                </Text>
              </View>
            );
          })}
        </View>
      </View>
    );
  };

  const renderMealSuggestions = () => {
    if (mealSuggestions.length === 0) return null;

    return (
      <View style={styles.suggestionsContainer}>
        <Text style={styles.sectionTitle}>Smart Meal Suggestions</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {mealSuggestions.map((suggestion) => (
            <TouchableOpacity
              key={suggestion.id}
              style={styles.suggestionCard}
              onPress={() => setShowMealGenerator(true)}
            >
              <View style={styles.suggestionHeader}>
                <Text style={styles.suggestionName}>{suggestion.meal_name}</Text>
                <View style={styles.confidenceBadge}>
                  <Text style={styles.confidenceText}>
                    {(suggestion.confidence_score * 100).toFixed(0)}%
                  </Text>
                </View>
              </View>
              <Text style={styles.suggestionType}>{suggestion.meal_type.toUpperCase()}</Text>
              <View style={styles.suggestionMacros}>
                <Text style={styles.suggestionMacro}>{suggestion.calories} cal</Text>
                <Text style={styles.suggestionMacro}>{suggestion.protein}g protein</Text>
              </View>
              <Text style={styles.suggestionNote}>{suggestion.scientific_notes}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    );
  };

  const renderActionButtons = () => (
    <View style={styles.actionButtonsContainer}>
      <Text style={styles.sectionTitle}>Quick Actions</Text>
      <View style={styles.actionGrid}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => setShowMealGenerator(true)}
        >
          <LinearGradient
            colors={[Theme.colors.primary[500], Theme.colors.accent.success]}
            style={styles.actionButtonGradient}
          >
            <Ionicons name="flask" size={24} color={Theme.colors.text.primary} />
            <Text style={styles.actionButtonText}>Scientific Meal Generator</Text>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => setShowFoodSearch(true)}
        >
          <LinearGradient
            colors={[Theme.colors.accent.success, Theme.colors.accent.successLight]}
            style={styles.actionButtonGradient}
          >
            <Ionicons name="search" size={24} color={Theme.colors.text.primary} />
            <Text style={styles.actionButtonText}>Log Food</Text>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => setShowNutritionCoach(true)}
        >
          <LinearGradient
            colors={[Theme.colors.accent.warning, Theme.colors.accent.warningLight]}
            style={styles.actionButtonGradient}
          >
            <Ionicons name="chatbubble" size={24} color={Theme.colors.text.primary} />
            <Text style={styles.actionButtonText}>Nutrition Coach</Text>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => setShowGoalSetting(true)}
        >
          <LinearGradient
            colors={[Theme.colors.accent.info, Theme.colors.accent.infoLight]}
            style={styles.actionButtonGradient}
          >
            <Ionicons name="settings" size={24} color={Theme.colors.text.primary} />
            <Text style={styles.actionButtonText}>Adjust Goals</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Theme.colors.primary[500]} />
        <Text style={styles.loadingText}>Loading your nutrition data...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient colors={HerculixGradients.dark as any} style={styles.gradient}>
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Nutrition Dashboard</Text>
            <Text style={styles.subtitle}>Evidence-based meal planning & tracking</Text>
          </View>

          {/* Nutrition Stats */}
          {renderNutritionStats()}

          {/* Meal Suggestions */}
          {renderMealSuggestions()}

          {/* Action Buttons */}
          {renderActionButtons()}
        </ScrollView>

        {/* Modals */}
        <ScientificMealGenerator
          visible={showMealGenerator}
          onClose={() => setShowMealGenerator(false)}
          onMealGenerated={handleMealGenerated}
        />

        <InteractiveGoalSetting
          visible={showGoalSetting}
          onClose={() => setShowGoalSetting(false)}
          onSave={loadNutritionData}
        />

        <EnhancedFoodSearchModal
          visible={showFoodSearch}
          onClose={() => setShowFoodSearch(false)}
          onFoodLogged={loadNutritionData}
        />

        <NutritionCoachModal
          visible={showNutritionCoach}
          onClose={() => setShowNutritionCoach(false)}
          initialAction="meal_plan"
        />
      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Theme.colors.background.primary,
  },
  loadingText: {
    fontSize: 16,
    color: Theme.colors.text.primary,
    marginTop: 16,
    fontFamily: 'monospace',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: Theme.colors.text.primary,
    fontFamily: 'monospace',
  },
  subtitle: {
    fontSize: 14,
    color: Theme.colors.text.secondary,
    marginTop: 4,
    fontFamily: 'monospace',
  },
  statsContainer: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  statsTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Theme.colors.text.primary,
    marginBottom: 16,
    fontFamily: 'monospace',
  },
  macroGrid: {
    gap: 12,
  },
  macroCard: {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: 12,
    padding: 16,
  },
  macroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  macroLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Theme.colors.text.primary,
    fontFamily: 'monospace',
  },
  macroPercentage: {
    fontSize: 12,
    color: Theme.colors.primary[500],
    fontFamily: 'monospace',
  },
  progressBar: {
    height: 6,
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
    borderRadius: 3,
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  macroValues: {
    fontSize: 12,
    color: Theme.colors.text.secondary,
    fontFamily: 'monospace',
  },
  suggestionsContainer: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Theme.colors.text.primary,
    marginBottom: 16,
    fontFamily: 'monospace',
  },
  suggestionCard: {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: 12,
    padding: 16,
    marginRight: 12,
    minWidth: 200,
  },
  suggestionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  suggestionName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Theme.colors.text.primary,
    fontFamily: 'monospace',
  },
  confidenceBadge: {
    backgroundColor: Theme.colors.accent.success,
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  confidenceText: {
    fontSize: 10,
    color: Theme.colors.text.primary,
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },
  suggestionType: {
    fontSize: 12,
    color: Theme.colors.primary[500],
    marginBottom: 8,
    fontFamily: 'monospace',
  },
  suggestionMacros: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  suggestionMacro: {
    fontSize: 12,
    color: Theme.colors.text.secondary,
    fontFamily: 'monospace',
  },
  suggestionNote: {
    fontSize: 11,
    color: Theme.colors.accent.warning,
    fontFamily: 'monospace',
  },
  actionButtonsContainer: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  actionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  actionButton: {
    width: '48%',
    borderRadius: 12,
    overflow: 'hidden',
  },
  actionButtonGradient: {
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 16,
  },
  actionButtonText: {
    color: Theme.colors.text.primary,
    fontSize: 14,
    fontWeight: '600',
    marginTop: 8,
    textAlign: 'center',
    fontFamily: 'monospace',
  },
});