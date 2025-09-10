import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  SafeAreaView,
  ActivityIndicator,
  FlatList,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { HerculixColors, HerculixGradients } from '../../theme/colors';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../config/supabase';
import { searchFallbackFoods, FallbackFood } from '../../lib/api/fallback-foods';

interface MealReplacementModalProps {
  visible: boolean;
  onClose: () => void;
  originalMeal: {
    id: string;
    meal_name: string;
    meal_type: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
  onReplaced: () => void;
}

interface ReplacementOption {
  id: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  reason: string;
  category: string;
}

export default function MealReplacementModal({ 
  visible, 
  onClose, 
  originalMeal,
  onReplaced 
}: MealReplacementModalProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [replacementOptions, setReplacementOptions] = useState<ReplacementOption[]>([]);

  useEffect(() => {
    if (visible && originalMeal) {
      generateReplacements();
    }
  }, [visible, originalMeal]);

  const generateReplacements = () => {
    setLoading(true);
    
    // Generate bodybuilding-focused replacements based on meal type and macros
    const options: ReplacementOption[] = [];
    
    if (originalMeal.meal_type === 'breakfast') {
      options.push(
        { id: '1', name: 'Greek Yogurt with Berries & Granola', calories: 320, protein: 25, carbs: 35, fat: 8, reason: 'High protein breakfast with probiotics', category: 'High Protein' },
        { id: '2', name: 'Scrambled Eggs with Oatmeal', calories: 340, protein: 22, carbs: 38, fat: 12, reason: 'Complete amino acids + complex carbs', category: 'Balanced' },
        { id: '3', name: 'Protein Pancakes with Banana', calories: 315, protein: 28, carbs: 32, fat: 9, reason: 'Muscle-building breakfast treat', category: 'High Protein' }
      );
    } else if (originalMeal.meal_type === 'lunch') {
      options.push(
        { id: '4', name: 'Grilled Chicken with Sweet Potato', calories: 380, protein: 35, carbs: 28, fat: 12, reason: 'Lean protein + quality carbs', category: 'Lean & Clean' },
        { id: '5', name: 'Salmon with Quinoa & Vegetables', calories: 420, protein: 32, carbs: 30, fat: 18, reason: 'Omega-3s for recovery', category: 'Anti-inflammatory' },
        { id: '6', name: 'Turkey & Avocado Wrap', calories: 360, protein: 30, carbs: 25, fat: 16, reason: 'Portable high-protein option', category: 'Convenient' }
      );
    } else if (originalMeal.meal_type === 'dinner') {
      options.push(
        { id: '7', name: 'Lean Beef with Brown Rice', calories: 450, protein: 38, carbs: 35, fat: 15, reason: 'Iron + creatine for strength', category: 'Muscle Building' },
        { id: '8', name: 'Baked Cod with Vegetables', calories: 285, protein: 32, carbs: 20, fat: 8, reason: 'Light evening protein', category: 'Low Fat' },
        { id: '9', name: 'Chicken Stir-fry with Broccoli', calories: 365, protein: 35, carbs: 22, fat: 14, reason: 'Micronutrient-dense dinner', category: 'Nutrient Dense' }
      );
    } else if (originalMeal.meal_type === 'pre_workout') {
      options.push(
        { id: '10', name: 'Banana with Whey Protein', calories: 250, protein: 25, carbs: 30, fat: 2, reason: 'Fast-acting fuel for training', category: 'Pre-Workout' },
        { id: '11', name: 'Rice Cakes with Honey', calories: 180, protein: 5, carbs: 38, fat: 1, reason: 'Quick energy boost', category: 'Quick Energy' },
        { id: '12', name: 'Oatmeal with Protein Powder', calories: 280, protein: 22, carbs: 35, fat: 4, reason: 'Sustained energy release', category: 'Sustained Energy' }
      );
    } else if (originalMeal.meal_type === 'post_workout') {
      options.push(
        { id: '13', name: 'Whey Shake with Banana', calories: 320, protein: 30, carbs: 35, fat: 3, reason: 'Optimal recovery ratio', category: 'Recovery' },
        { id: '14', name: 'Chocolate Milk + Protein', calories: 380, protein: 28, carbs: 40, fat: 8, reason: 'Proven recovery drink', category: 'Recovery' },
        { id: '15', name: 'Greek Yogurt with Honey', calories: 260, protein: 25, carbs: 30, fat: 5, reason: 'Natural recovery option', category: 'Natural' }
      );
    } else {
      // Snacks
      options.push(
        { id: '16', name: 'Almonds & Apple', calories: 220, protein: 8, carbs: 18, fat: 14, reason: 'Healthy fats + fiber', category: 'Healthy Fats' },
        { id: '17', name: 'Cottage Cheese with Berries', calories: 180, protein: 20, carbs: 15, fat: 3, reason: 'Casein protein for sustained release', category: 'Slow Protein' },
        { id: '18', name: 'Protein Bar', calories: 240, protein: 20, carbs: 20, fat: 8, reason: 'Convenient protein boost', category: 'Convenient' }
      );
    }

    setReplacementOptions(options);
    setLoading(false);
  };

  const handleReplace = async (replacement: ReplacementOption) => {
    setLoading(true);
    try {
      // Update the scheduled meal with replacement
      const { error } = await supabase
        .from('scheduled_meals')
        .update({
          meal_name: replacement.name,
          calories: replacement.calories,
          protein: replacement.protein,
          carbs: replacement.carbs,
          fat: replacement.fat,
        })
        .eq('id', originalMeal.id);

      if (error) throw error;

      Alert.alert(
        '✅ Meal Replaced',
        `${originalMeal.meal_name} has been replaced with ${replacement.name}`,
        [{ text: 'OK', onPress: () => { onReplaced(); onClose(); } }]
      );
    } catch (error) {
      console.error('Error replacing meal:', error);
      Alert.alert('Error', 'Failed to replace meal. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const renderReplacementOption = ({ item }: { item: ReplacementOption }) => (
    <TouchableOpacity
      style={styles.optionCard}
      onPress={() => handleReplace(item)}
      disabled={loading}
    >
      <LinearGradient
        colors={[HerculixColors.dark.charcoal, HerculixColors.dark.slate]}
        style={styles.optionGradient}
      >
        <View style={styles.optionHeader}>
          <Text style={styles.optionName}>{item.name}</Text>
          <View style={[styles.categoryBadge, { backgroundColor: getCategoryColor(item.category) }]}>
            <Text style={styles.categoryText}>{item.category}</Text>
          </View>
        </View>
        
        <Text style={styles.optionReason}>{item.reason}</Text>
        
        <View style={styles.macroRow}>
          <Text style={styles.macroText}>{item.calories} cal</Text>
          <Text style={styles.macroText}>P: {item.protein}g</Text>
          <Text style={styles.macroText}>C: {item.carbs}g</Text>
          <Text style={styles.macroText}>F: {item.fat}g</Text>
        </View>
        
        <View style={styles.comparisonRow}>
          <Text style={styles.comparisonText}>
            vs Original: {item.calories - originalMeal.calories > 0 ? '+' : ''}{item.calories - originalMeal.calories} cal, 
            P: {item.protein - originalMeal.protein > 0 ? '+' : ''}{item.protein - originalMeal.protein}g
          </Text>
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      'High Protein': HerculixColors.accent.emerald,
      'Balanced': HerculixColors.primary.ocean,
      'Lean & Clean': HerculixColors.accent.mint,
      'Anti-inflammatory': HerculixColors.accent.amber,
      'Convenient': HerculixColors.secondary.silver,
      'Muscle Building': HerculixColors.accent.coral,
      'Low Fat': HerculixColors.accent.neon,
      'Nutrient Dense': HerculixColors.accent.sunset,
      'Pre-Workout': HerculixColors.accent.coral,
      'Quick Energy': HerculixColors.accent.amber,
      'Sustained Energy': HerculixColors.primary.ocean,
      'Recovery': HerculixColors.accent.emerald,
      'Natural': HerculixColors.accent.mint,
      'Healthy Fats': HerculixColors.accent.sunset,
      'Slow Protein': HerculixColors.accent.emerald,
    };
    return colors[category] || HerculixColors.secondary.silver;
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <LinearGradient colors={HerculixGradients.dark as any} style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.header}>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={HerculixColors.light.snow} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Replace Meal</Text>
            <View style={styles.headerRight} />
          </View>

          <View style={styles.originalMealCard}>
            <Text style={styles.originalTitle}>Current Meal:</Text>
            <Text style={styles.originalName}>{originalMeal.meal_name}</Text>
            <View style={styles.originalMacros}>
              <Text style={styles.macroText}>{originalMeal.calories} cal</Text>
              <Text style={styles.macroText}>P: {originalMeal.protein}g</Text>
              <Text style={styles.macroText}>C: {originalMeal.carbs}g</Text>
              <Text style={styles.macroText}>F: {originalMeal.fat}g</Text>
            </View>
          </View>

          <Text style={styles.sectionTitle}>💪 Bodybuilding Alternatives</Text>

          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator color={HerculixColors.primary.ocean} />
              <Text style={styles.loadingText}>Finding optimal replacements...</Text>
            </View>
          ) : (
            <FlatList
              data={replacementOptions}
              renderItem={renderReplacementOption}
              keyExtractor={(item) => item.id}
              style={styles.optionsList}
              showsVerticalScrollIndicator={false}
            />
          )}
        </SafeAreaView>
      </LinearGradient>
    </Modal>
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: HerculixColors.opacity.white10,
  },
  closeButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
  },
  headerRight: {
    width: 40,
  },
  originalMealCard: {
    margin: 20,
    padding: 16,
    backgroundColor: HerculixColors.dark.charcoal,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: HerculixColors.primary.ocean,
  },
  originalTitle: {
    fontSize: 14,
    color: HerculixColors.secondary.silver,
    marginBottom: 4,
  },
  originalName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
    marginBottom: 8,
  },
  originalMacros: {
    flexDirection: 'row',
    gap: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: HerculixColors.primary.ocean,
    marginHorizontal: 20,
    marginBottom: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: HerculixColors.secondary.silver,
    marginTop: 8,
  },
  optionsList: {
    flex: 1,
    paddingHorizontal: 20,
  },
  optionCard: {
    marginBottom: 12,
    borderRadius: 12,
    overflow: 'hidden',
  },
  optionGradient: {
    padding: 16,
  },
  optionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  optionName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
    flex: 1,
    marginRight: 8,
  },
  categoryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  categoryText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
  },
  optionReason: {
    fontSize: 14,
    color: HerculixColors.secondary.silver,
    marginBottom: 12,
    fontStyle: 'italic',
  },
  macroRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 8,
  },
  macroText: {
    fontSize: 12,
    color: HerculixColors.light.snow,
    fontWeight: '500',
  },
  comparisonRow: {
    borderTopWidth: 1,
    borderTopColor: HerculixColors.opacity.white10,
    paddingTop: 8,
  },
  comparisonText: {
    fontSize: 11,
    color: HerculixColors.accent.amber,
    fontFamily: 'monospace',
  },
}); 