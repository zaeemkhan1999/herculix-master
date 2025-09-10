import React from 'react';
import {
  View,
  Text,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HerculixColors } from '../../theme/colors';

interface MealPlanFoodItemProps {
  foodItem: {
    id: string;
    food_name: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    serving_size: string;
    serving_weight_grams: number;
    is_completed: boolean;
    logged_as_food_log_id?: string;
  };
}

export default function MealPlanFoodItem({ foodItem }: MealPlanFoodItemProps) {

  return (
    <View 
      style={[styles.container, foodItem.is_completed && styles.completedContainer]}
    >
      <View style={styles.checkbox}>
        {foodItem.is_completed ? (
          <Ionicons name="checkmark-circle" size={20} color={HerculixColors.accent.emerald} />
        ) : (
          <Ionicons name="ellipse-outline" size={20} color={HerculixColors.secondary.silver} />
        )}
      </View>

      <View style={styles.content}>
        <Text style={[styles.foodName, foodItem.is_completed && styles.completedText]}>
          {foodItem.food_name}
        </Text>
        <Text style={styles.servingSize}>{foodItem.serving_size}</Text>
        <View style={styles.macros}>
          <Text style={styles.macroText}>{foodItem.calories} cal</Text>
          <Text style={styles.macroText}>P: {foodItem.protein}g</Text>
          <Text style={styles.macroText}>C: {foodItem.carbs}g</Text>
          <Text style={styles.macroText}>F: {foodItem.fat}g</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: HerculixColors.opacity.white10,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: HerculixColors.opacity.white20,
  },
  completedContainer: {
    backgroundColor: HerculixColors.opacity.emerald10,
    borderColor: HerculixColors.accent.emerald,
  },
  checkbox: {
    marginRight: 12,
  },
  content: {
    flex: 1,
  },
  foodName: {
    fontSize: 14,
    fontWeight: '600',
    color: HerculixColors.light.snow,
    marginBottom: 2,
  },
  completedText: {
    textDecorationLine: 'line-through',
    color: HerculixColors.secondary.silver,
  },
  servingSize: {
    fontSize: 12,
    color: HerculixColors.secondary.silver,
    marginBottom: 4,
  },
  macros: {
    flexDirection: 'row',
    gap: 12,
  },
  macroText: {
    fontSize: 11,
    color: HerculixColors.light.pearl,
    fontFamily: 'monospace',
  },
}); 