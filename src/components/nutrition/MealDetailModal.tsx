import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../../config/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { HerculixColors, HerculixGradients } from '../../theme/colors';
import { trackNutritionActivity } from '../../lib/progress/activityTracker';

interface MealDetailModalProps {
  visible: boolean;
  onClose: () => void;
  meal: {
    id: string;
    meal_name: string;
    meal_type: string;
    scheduled_time: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    foods?: Array<{
      food_name: string;
      portion: string;
      calories: number;
      protein: number;
      carbs: number;
      fat: number;
      usda_id?: string;
    }>;
    prep_instructions?: string;
    timing_notes?: string;
    bodybuilder_benefits?: string;
    is_completed?: boolean;
  };
  onMealLogged?: () => void;
}

export default function MealDetailModal({
  visible,
  onClose,
  meal,
  onMealLogged,
}: MealDetailModalProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);

  const handleLogMeal = async () => {
    if (!user || meal.is_completed) return;

    setLoading(true);
    try {
      // Log the meal to food_log
      const { data: foodLogEntry, error: logError } = await supabase
        .from('food_log')
        .insert({
          user_id: user.id,
          food_name: meal.meal_name,
          calories: meal.calories,
          protein: meal.protein,
          carbs: meal.carbs,
          fat: meal.fat,
          meal_type: meal.meal_type,
          date: new Date().toISOString().split('T')[0],
          source: 'meal_plan'
        })
        .select('id')
        .single();

      if (logError) throw logError;

      // Update scheduled meal as completed
      const { error: updateError } = await supabase
        .from('scheduled_meals')
        .update({
          is_completed: true,
          logged_as_food_log_id: foodLogEntry.id
        })
        .eq('id', meal.id);

      if (updateError) throw updateError;

      // Track nutrition activity for progress streaks
      await trackNutritionActivity(user.id);

      Alert.alert('Success', 'Meal logged successfully!');
      onMealLogged?.();
      onClose();
    } catch (error) {
      console.error('Error logging meal:', error);
      Alert.alert('Error', 'Failed to log meal. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getMealTypeIcon = () => {
    const icons = {
      breakfast: 'sunny',
      lunch: 'restaurant',
      dinner: 'moon',
      snack: 'fast-food',
      pre_workout: 'fitness',
      post_workout: 'barbell',
    };
    return icons[meal.meal_type as keyof typeof icons] || 'restaurant';
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalContainer}>
        <LinearGradient
          colors={HerculixGradients.dark as any}
          style={styles.contentContainer}
        >
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={HerculixColors.light.snow} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Meal Details</Text>
            {!meal.is_completed && (
              <TouchableOpacity
                style={styles.logButton}
                onPress={handleLogMeal}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color={HerculixColors.light.snow} />
                ) : (
                  <Text style={styles.logButtonText}>Log Meal</Text>
                )}
              </TouchableOpacity>
            )}
          </View>

          <ScrollView style={styles.scrollContent}>
            {/* Meal Header */}
            <View style={styles.mealHeader}>
              <Ionicons
                name={getMealTypeIcon() as any}
                size={32}
                color={HerculixColors.primary.ocean}
              />
              <Text style={styles.mealName}>{meal.meal_name}</Text>
              <Text style={styles.mealTime}>
                {new Date(`2000-01-01T${meal.scheduled_time}`).toLocaleTimeString([], {
                  hour: 'numeric',
                  minute: '2-digit',
                })}
              </Text>
            </View>

            {/* Macro Summary */}
            <View style={styles.macroSummary}>
              <View style={styles.macroItem}>
                <Text style={styles.macroValue}>{meal.calories}</Text>
                <Text style={styles.macroLabel}>Calories</Text>
              </View>
              <View style={styles.macroItem}>
                <Text style={styles.macroValue}>{meal.protein}g</Text>
                <Text style={styles.macroLabel}>Protein</Text>
              </View>
              <View style={styles.macroItem}>
                <Text style={styles.macroValue}>{meal.carbs}g</Text>
                <Text style={styles.macroLabel}>Carbs</Text>
              </View>
              <View style={styles.macroItem}>
                <Text style={styles.macroValue}>{meal.fat}g</Text>
                <Text style={styles.macroLabel}>Fat</Text>
              </View>
            </View>

            {/* Foods List */}
            {meal.foods && meal.foods.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Foods</Text>
                {meal.foods.map((food, index) => (
                  <View key={index} style={styles.foodItem}>
                    <View style={styles.foodHeader}>
                      <Text style={styles.foodName}>{food.food_name}</Text>
                      <Text style={styles.foodPortion}>{food.portion}</Text>
                    </View>
                    <Text style={styles.foodMacros}>
                      {food.calories} cal • P: {food.protein}g • C: {food.carbs}g • F: {food.fat}g
                    </Text>
                    {food.usda_id && (
                      <Text style={styles.usdaRef}>USDA ID: {food.usda_id}</Text>
                    )}
                  </View>
                ))}
              </View>
            )}

            {/* Preparation Instructions */}
            {meal.prep_instructions && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Preparation</Text>
                <Text style={styles.instructions}>{meal.prep_instructions}</Text>
              </View>
            )}

            {/* Timing Notes */}
            {meal.timing_notes && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Timing</Text>
                <Text style={styles.timingNotes}>{meal.timing_notes}</Text>
              </View>
            )}

            {/* Bodybuilder Benefits */}
            {meal.bodybuilder_benefits && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Why Bodybuilders Eat This</Text>
                <Text style={styles.benefitsText}>{meal.bodybuilder_benefits}</Text>
              </View>
            )}
          </ScrollView>
        </LinearGradient>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  contentContainer: {
    flex: 1,
    marginTop: 50,
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: HerculixColors.dark.charcoal,
  },
  closeButton: {
    padding: 5,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
  },
  logButton: {
    backgroundColor: HerculixColors.primary.ocean,
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 8,
  },
  logButtonText: {
    color: HerculixColors.light.snow,
    fontWeight: '600',
  },
  scrollContent: {
    flex: 1,
    padding: 20,
  },
  mealHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  mealName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
    marginVertical: 10,
    textAlign: 'center',
  },
  mealTime: {
    fontSize: 16,
    color: HerculixColors.secondary.silver,
  },
  macroSummary: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: HerculixColors.dark.abyss,
    borderRadius: 15,
    padding: 15,
    marginBottom: 20,
  },
  macroItem: {
    alignItems: 'center',
  },
  macroValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: HerculixColors.primary.ocean,
  },
  macroLabel: {
    fontSize: 12,
    color: HerculixColors.secondary.silver,
    marginTop: 4,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: HerculixColors.light.snow,
    marginBottom: 10,
  },
  foodItem: {
    backgroundColor: HerculixColors.dark.abyss,
    borderRadius: 10,
    padding: 15,
    marginBottom: 10,
  },
  foodHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  foodName: {
    fontSize: 16,
    fontWeight: '500',
    color: HerculixColors.light.snow,
    flex: 1,
  },
  foodPortion: {
    fontSize: 14,
    color: HerculixColors.secondary.silver,
  },
  foodMacros: {
    fontSize: 14,
    color: HerculixColors.secondary.silver,
  },
  usdaRef: {
    fontSize: 12,
    color: HerculixColors.primary.ocean,
    marginTop: 5,
  },
  instructions: {
    fontSize: 14,
    color: HerculixColors.light.snow,
    lineHeight: 20,
  },
  timingNotes: {
    fontSize: 14,
    color: HerculixColors.light.snow,
    fontStyle: 'italic',
  },
  benefitsText: {
    fontSize: 14,
    color: HerculixColors.accent.emerald,
    lineHeight: 20,
    fontWeight: '500',
  },
}); 