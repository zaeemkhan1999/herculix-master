import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { HerculixColors, HerculixGradients } from '../../theme/colors';
import { supabase } from '../../config/supabase';
import { useAuth } from '../../contexts/AuthContext';
import MealReplacementModal from './MealReplacementModal';
import { trackNutritionActivity } from '../../lib/progress/activityTracker';
import { FoodMacros } from '../../lib/api/usda';

interface SuggestedFood {
  id: string;
  food_name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  serving_size: string;
  meal_type: string;
  suggested_time?: string;
  is_completed: boolean;
  created_at: string;
  source?: string;
}

interface MealChecklistProps {
  selectedDate: string;
  onFoodCompleted: () => void;
}

export default function MealChecklistComponent({ 
  selectedDate, 
  onFoodCompleted 
}: MealChecklistProps) {
  const { user } = useAuth();
  const [suggestedFoods, setSuggestedFoods] = useState<SuggestedFood[]>([]);
  const [loading, setLoading] = useState(false);
  const [showReplacementModal, setShowReplacementModal] = useState(false);
  const [selectedMealForReplacement, setSelectedMealForReplacement] = useState<SuggestedFood | null>(null);

  useEffect(() => {
    loadSuggestedFoods();
  }, [selectedDate]);

  const loadSuggestedFoods = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      // Load from both suggested_foods and scheduled_meals
      const [suggestedResponse, scheduledResponse] = await Promise.all([
        supabase
          .from('suggested_foods')
          .select('*')
          .eq('user_id', user.id)
          .eq('date', selectedDate)
          .order('created_at', { ascending: true }),
        supabase
          .from('scheduled_meals')
          .select('*')
          .eq('user_id', user.id)
          .eq('scheduled_date', selectedDate)
          .order('scheduled_time', { ascending: true })
      ]);

      const suggestedFoods = suggestedResponse.data || [];
      const scheduledMeals = scheduledResponse.data || [];

      // Convert scheduled meals to suggested food format
      const convertedScheduledMeals = scheduledMeals.map(meal => ({
        id: meal.id,
        user_id: meal.user_id,
        food_name: meal.meal_name,
        calories: meal.calories,
        protein: meal.protein,
        carbs: meal.carbs,
        fat: meal.fat,
        serving_size: '1 serving',
        meal_type: meal.meal_type,
        suggested_time: meal.scheduled_time,
        date: meal.scheduled_date,
        is_completed: meal.is_completed,
        created_at: meal.created_at,
        updated_at: meal.updated_at,
        source: 'meal_plan'
      }));

      // Combine both data sources
      const allFoods = [...suggestedFoods, ...convertedScheduledMeals];
      setSuggestedFoods(allFoods);
    } catch (error) {
      console.error('Error loading suggested foods:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFoodCheck = async (food: SuggestedFood) => {
    try {
      // Determine source table and update accordingly
      const isFromMealPlan = food.source === 'meal_plan';
      const tableName = isFromMealPlan ? 'scheduled_meals' : 'suggested_foods';
      
      // Mark as completed in the appropriate table
      const { error: updateError } = await supabase
        .from(tableName)
        .update({ is_completed: true })
        .eq('id', food.id);

      if (updateError) throw updateError;

      // Log to food_log
      const { error: logError } = await supabase
        .from('food_log')
        .insert({
          user_id: user.id,
          food_name: food.food_name,
          calories: food.calories,
          protein: food.protein,
          carbs: food.carbs,
          fat: food.fat,
          serving_size: food.serving_size,
          meal_type: ['breakfast', 'lunch', 'dinner', 'snack', 'pre_workout', 'post_workout', 'other'].includes(food.meal_type) ? food.meal_type : 'other',
          date: selectedDate,
          source: isFromMealPlan ? 'meal_plan' : 'ai_coach_suggestion'
        });

      if (logError) throw logError;

      // Track nutrition activity for progress streaks
      await trackNutritionActivity(user.id, selectedDate);

      // Refresh the list
      await loadSuggestedFoods();
      onFoodCompleted();

      Alert.alert('✅ Food Logged', `${food.food_name} added to your nutrition!`);
    } catch (error) {
      console.error('Error checking off food:', error);
      Alert.alert('Error', 'Failed to log food. Please try again.');
    }
  };

  const handleFoodUncheck = async (food: SuggestedFood) => {
    try {
      // Determine source table and update accordingly
      const isFromMealPlan = food.source === 'meal_plan';
      const tableName = isFromMealPlan ? 'scheduled_meals' : 'suggested_foods';
      
      // Mark as not completed in the appropriate table
      const { error: updateError } = await supabase
        .from(tableName)
        .update({ is_completed: false })
        .eq('id', food.id);

      if (updateError) throw updateError;

      // Remove from food_log
      const { error: deleteError } = await supabase
        .from('food_log')
        .delete()
        .eq('user_id', user.id)
        .eq('food_name', food.food_name)
        .eq('date', selectedDate)
        .eq('source', isFromMealPlan ? 'meal_plan' : 'ai_coach_suggestion');

      if (deleteError) throw deleteError;

      // Refresh the list
      await loadSuggestedFoods();
      onFoodCompleted();

      Alert.alert('❌ Food Removed', `${food.food_name} removed from your nutrition.`);
    } catch (error) {
      console.error('Error unchecking food:', error);
      Alert.alert('Error', 'Failed to remove food. Please try again.');
    }
  };

  const removeSuggestion = async (foodId: string) => {
    try {
      // Find the food item to determine which table to delete from
      const food = suggestedFoods.find(f => f.id === foodId);
      if (!food) return;

      const isFromMealPlan = food.source === 'meal_plan';
      const tableName = isFromMealPlan ? 'scheduled_meals' : 'suggested_foods';

      // Delete from appropriate table
      const { error } = await supabase
        .from(tableName)
        .delete()
        .eq('id', foodId);

      if (error) throw error;

      // Also remove from food_log if it was logged
      if (food.is_completed) {
        await supabase
          .from('food_log')
          .delete()
          .eq('user_id', user.id)
          .eq('food_name', food.food_name)
          .eq('date', selectedDate)
          .eq('source', isFromMealPlan ? 'meal_plan' : 'ai_coach_suggestion');
      }

      await loadSuggestedFoods();
      onFoodCompleted();
      
      Alert.alert(
        '🗑️ Meal Removed', 
        `${food.food_name} has been removed from your ${isFromMealPlan ? 'meal plan' : 'suggestions'}.`
      );
    } catch (error) {
      console.error('Error removing suggestion:', error);
      Alert.alert('Error', 'Failed to remove meal. Please try again.');
    }
  };

  const groupedFoods = suggestedFoods.reduce((groups, food) => {
    const mealType = food.meal_type || 'snack';
    if (!groups[mealType]) {
      groups[mealType] = [];
    }
    groups[mealType].push(food);
    return groups;
  }, {} as Record<string, SuggestedFood[]>);

  const mealTypeOrder = ['breakfast', 'lunch', 'dinner', 'snack'];
  const orderedMealTypes = mealTypeOrder.filter(type => groupedFoods[type]?.length > 0);

  if (suggestedFoods.length === 0) {
    return (
      <View style={styles.emptyState}>
        <Ionicons name="restaurant-outline" size={48} color={HerculixColors.secondary.silver} />
        <Text style={styles.emptyText}>No meal suggestions yet</Text>
        <Text style={styles.emptySubtext}>Chat with the AI coach to get food recommendations</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🍽️ Coach's Food Plan</Text>
      <Text style={styles.subtitle}>Check off foods as you eat them</Text>
      
      <ScrollView showsVerticalScrollIndicator={false}>
        {orderedMealTypes.map((mealType) => (
          <View key={mealType} style={styles.mealSection}>
            <Text style={styles.mealTypeTitle}>
              {mealType.charAt(0).toUpperCase() + mealType.slice(1)}
            </Text>
            
            {groupedFoods[mealType].map((food) => (
              <TouchableOpacity
                key={food.id}
                style={[
                  styles.foodItem,
                  food.is_completed && styles.foodItemCompleted
                ]}
                onPress={() => food.is_completed ? handleFoodUncheck(food) : handleFoodCheck(food)}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={food.is_completed 
                    ? [HerculixColors.accent.emerald, HerculixColors.accent.mint] 
                    : [HerculixColors.opacity.white10, HerculixColors.opacity.white05]
                  }
                  style={styles.foodItemGradient}
                >
                  <View style={styles.foodItemContent}>
                    <View style={styles.checkboxContainer}>
                      <View style={[
                        styles.checkbox,
                        food.is_completed && styles.checkboxChecked
                      ]}>
                        {food.is_completed && (
                          <Ionicons name="checkmark" size={16} color={HerculixColors.light.snow} />
                        )}
                      </View>
                    </View>
                    
                    <View style={styles.foodInfo}>
                      <Text style={[
                        styles.foodName,
                        food.is_completed && styles.foodNameCompleted
                      ]}>
                        {food.food_name}
                      </Text>
                      <Text style={[
                        styles.foodMacros,
                        food.is_completed && styles.foodMacrosCompleted
                      ]}>
                        {food.calories} cal • P: {food.protein}g • C: {food.carbs}g • F: {food.fat}g
                      </Text>
                      <Text style={[
                        styles.servingSize,
                        food.is_completed && styles.servingSizeCompleted
                      ]}>
                        {food.serving_size}
                        {food.suggested_time && ` • ${food.suggested_time}`}
                      </Text>
                    </View>
                    
                    <View style={styles.actionButtons}>
                      {food.source === 'meal_plan' && (
                        <TouchableOpacity
                          onPress={(e) => {
                            e.stopPropagation();
                            setSelectedMealForReplacement(food);
                            setShowReplacementModal(true);
                          }}
                          style={styles.replaceButton}
                        >
                          <Ionicons name="swap-horizontal" size={16} color={HerculixColors.primary.ocean} />
                        </TouchableOpacity>
                      )}
                      <TouchableOpacity
                        onPress={(e) => {
                          e.stopPropagation();
                          removeSuggestion(food.id);
                        }}
                        style={styles.removeButton}
                      >
                        <Ionicons name="close" size={16} color={HerculixColors.secondary.silver} />
                      </TouchableOpacity>
                    </View>
                  </View>
                </LinearGradient>
              </TouchableOpacity>
            ))}
          </View>
        ))}
      </ScrollView>

      {/* Meal Replacement Modal */}
      {selectedMealForReplacement && (
        <MealReplacementModal
          visible={showReplacementModal}
          onClose={() => {
            setShowReplacementModal(false);
            setSelectedMealForReplacement(null);
          }}
          originalMeal={{
            id: selectedMealForReplacement.id,
            meal_name: selectedMealForReplacement.food_name,
            meal_type: selectedMealForReplacement.meal_type || 'snack',
            calories: selectedMealForReplacement.calories,
            protein: selectedMealForReplacement.protein,
            carbs: selectedMealForReplacement.carbs,
            fat: selectedMealForReplacement.fat,
          }}
          onReplaced={() => {
            loadSuggestedFoods();
            onFoodCompleted();
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
    marginBottom: 4,
    fontFamily: 'monospace',
  },
  subtitle: {
    fontSize: 14,
    color: HerculixColors.secondary.silver,
    marginBottom: 20,
    fontFamily: 'monospace',
  },
  mealSection: {
    marginBottom: 24,
  },
  mealTypeTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: HerculixColors.primary.ocean,
    marginBottom: 12,
    fontFamily: 'monospace',
    textTransform: 'uppercase',
  },
  foodItem: {
    marginBottom: 12,
    borderRadius: 12,
    overflow: 'hidden',
  },
  foodItemCompleted: {
    opacity: 0.8,
  },
  foodItemGradient: {
    padding: 16,
  },
  foodItemContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkboxContainer: {
    marginRight: 12,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: HerculixColors.secondary.silver,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    backgroundColor: HerculixColors.accent.emerald,
    borderColor: HerculixColors.accent.emerald,
  },
  foodInfo: {
    flex: 1,
  },
  foodName: {
    fontSize: 16,
    fontWeight: '600',
    color: HerculixColors.light.snow,
    marginBottom: 4,
    fontFamily: 'monospace',
  },
  foodNameCompleted: {
    textDecorationLine: 'line-through',
    color: HerculixColors.secondary.silver,
  },
  foodMacros: {
    fontSize: 14,
    color: HerculixColors.secondary.silver,
    marginBottom: 2,
    fontFamily: 'monospace',
  },
  foodMacrosCompleted: {
    color: HerculixColors.opacity.white60,
  },
  servingSize: {
    fontSize: 12,
    color: HerculixColors.secondary.silver,
    fontFamily: 'monospace',
  },
  servingSizeCompleted: {
    color: HerculixColors.opacity.white60,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 4,
  },
  replaceButton: {
    padding: 4,
    borderRadius: 12,
    backgroundColor: HerculixColors.opacity.ocean20,
  },
  removeButton: {
    padding: 8,
    marginLeft: 8,
  },
  emptyState: {
    backgroundColor: HerculixColors.opacity.white10,
    borderRadius: 16,
    padding: 40,
    alignItems: 'center',
    marginTop: 20,
  },
  emptyText: {
    fontSize: 16,
    color: HerculixColors.light.snow,
    marginTop: 16,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  emptySubtext: {
    fontSize: 14,
    color: HerculixColors.secondary.silver,
    textAlign: 'center',
    marginTop: 8,
    fontFamily: 'monospace',
  },
}); 