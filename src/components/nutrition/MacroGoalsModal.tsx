import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  SafeAreaView,
  ActivityIndicator,
  Alert,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { HerculixColors, HerculixGradients } from '../../theme/colors';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../config/supabase';

interface MacroGoalsModalProps {
  visible: boolean;
  onClose: () => void;
  onSaved?: () => void;
}

interface MacroGoals {
  calories_goal: number;
  protein_goal: number;
  carbs_goal: number;
  fat_goal: number;
  fiber_goal: number;
  activity_level: 'sedentary' | 'lightly_active' | 'moderately_active' | 'very_active' | 'extremely_active';
  goal_type: 'cut' | 'bulk' | 'maintain';
}

interface UserPhysicalData {
  height_cm: number;
  weight_kg: number;
  gender: string;
  age: number;
  fitness_goal: string;
  training_frequency_per_week: string;
}

const ACTIVITY_LEVELS = [
  { id: 'sedentary', label: 'Sedentary', description: 'Little to no exercise' },
  { id: 'lightly_active', label: 'Lightly Active', description: 'Light exercise 1-3 days/week' },
  { id: 'moderately_active', label: 'Moderately Active', description: 'Moderate exercise 3-5 days/week' },
  { id: 'very_active', label: 'Very Active', description: 'Heavy exercise 6-7 days/week' },
  { id: 'extremely_active', label: 'Extremely Active', description: 'Very heavy exercise, physical job' },
];

const GOAL_TYPES = [
  { id: 'cut', label: 'Cut (Fat Loss)', description: 'Lose weight and fat', icon: 'trending-down', color: HerculixColors.accent.amber },
  { id: 'bulk', label: 'Bulk (Muscle Gain)', description: 'Gain muscle mass', icon: 'trending-up', color: HerculixColors.accent.emerald },
  { id: 'maintain', label: 'Maintain', description: 'Maintain current weight', icon: 'remove', color: HerculixColors.primary.ocean },
];

export default function MacroGoalsModal({ visible, onClose, onSaved }: MacroGoalsModalProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [userPhysicalData, setUserPhysicalData] = useState<UserPhysicalData | null>(null);
  const [goals, setGoals] = useState<MacroGoals>({
    calories_goal: 2000,
    protein_goal: 150,
    carbs_goal: 250,
    fat_goal: 67,
    fiber_goal: 25,
    activity_level: 'moderately_active',
    goal_type: 'maintain',
  });

  useEffect(() => {
    if (visible) {
      loadCurrentGoals();
      loadUserPhysicalData();
    }
  }, [visible]);

  const loadUserPhysicalData = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('user')
        .select('height_cm, weight_kg, gender, date_of_birth, fitness_goal, training_frequency_per_week')
        .eq('user_id', user.id)
        .single();

      if (data && data.height_cm && data.weight_kg && data.date_of_birth) {
        const birthDate = new Date(data.date_of_birth);
        const age = new Date().getFullYear() - birthDate.getFullYear();
        
        const physicalData: UserPhysicalData = {
          height_cm: data.height_cm,
          weight_kg: data.weight_kg,
          gender: data.gender || 'male',
          age,
          fitness_goal: data.fitness_goal || 'maintain',
          training_frequency_per_week: data.training_frequency_per_week || '3-4'
        };
        
        setUserPhysicalData(physicalData);
        
        // Auto-calculate macros based on physical data
        calculateMacrosFromPhysicalData(physicalData);
      }
    } catch (error) {
      console.error('Error loading user physical data:', error);
    }
  };

  const [initialGoals, setInitialGoals] = useState<MacroGoals | null>(null);

  const loadCurrentGoals = async () => {
    if (!user) return;

    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('user_macro_goals')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (data) {
        const currentGoals = {
          calories_goal: data.calories_goal,
          protein_goal: data.protein_goal,
          carbs_goal: data.carbs_goal,
          fat_goal: data.fat_goal,
          fiber_goal: data.fiber_goal || 25,
          activity_level: data.activity_level || 'moderately_active',
          goal_type: data.goal_type || 'maintain',
        };
        setGoals(currentGoals);
        setInitialGoals(currentGoals);
      } else if (userPhysicalData) {
        // If no existing goals but we have physical data, calculate from scratch
        calculateMacrosFromPhysicalData(userPhysicalData);
      }
    } catch (error) {
      console.log('No existing macro goals found, using calculated values from physical data');
    } finally {
      setLoading(false);
    }
  };

  const calculateMacrosFromPhysicalData = (physicalData: UserPhysicalData) => {
    // Calculate BMR using Mifflin-St Jeor equation
    let bmr: number;
    if (physicalData.gender.toLowerCase() === 'male') {
      bmr = 10 * physicalData.weight_kg + 6.25 * physicalData.height_cm - 5 * physicalData.age + 5;
    } else {
      bmr = 10 * physicalData.weight_kg + 6.25 * physicalData.height_cm - 5 * physicalData.age - 161;
    }

    // Activity multiplier based on training frequency
    let activityMultiplier = 1.4; // Default to lightly active
    let activityLevel: MacroGoals['activity_level'] = 'lightly_active';
    
    switch (physicalData.training_frequency_per_week) {
      case '1-2':
        activityMultiplier = 1.375;
        activityLevel = 'lightly_active';
        break;
      case '3-4':
        activityMultiplier = 1.55;
        activityLevel = 'moderately_active';
        break;
      case '5-6':
        activityMultiplier = 1.725;
        activityLevel = 'very_active';
        break;
      case '7+':
        activityMultiplier = 1.9;
        activityLevel = 'extremely_active';
        break;
      default:
        activityMultiplier = 1.55;
        activityLevel = 'moderately_active';
    }

    // Calculate TDEE (Total Daily Energy Expenditure)
    const tdee = bmr * activityMultiplier;

    // Determine goal type and calorie adjustment
    let goalType: MacroGoals['goal_type'] = 'maintain';
    let calorieGoal = tdee;

    switch (physicalData.fitness_goal.toLowerCase()) {
      case 'fat_loss':
      case 'weight_loss':
      case 'cut':
        goalType = 'cut';
        calorieGoal = tdee * 0.8; // 20% deficit
        break;
      case 'muscle_gain':
      case 'weight_gain':
      case 'bulk':
        goalType = 'bulk';
        calorieGoal = tdee * 1.15; // 15% surplus
        break;
      case 'maintain':
      case 'recomp':
      default:
        goalType = 'maintain';
        calorieGoal = tdee;
    }

    // Calculate macros
    // Protein: 1.6-2.2g per kg body weight (higher for cutting)
    const proteinMultiplier = goalType === 'cut' ? 2.2 : goalType === 'bulk' ? 1.8 : 2.0;
    const protein = Math.round(physicalData.weight_kg * proteinMultiplier);

    // Fat: 25-30% of calories
    const fatPercentage = goalType === 'cut' ? 0.25 : 0.28;
    const fat = Math.round((calorieGoal * fatPercentage) / 9);

    // Carbs: remaining calories
    const remainingCalories = calorieGoal - (protein * 4) - (fat * 9);
    const carbs = Math.round(Math.max(remainingCalories / 4, 100)); // Minimum 100g carbs

    // Fiber: 14g per 1000 calories
    const fiber = Math.round((calorieGoal / 1000) * 14);

    setGoals({
      calories_goal: Math.round(calorieGoal),
      protein_goal: protein,
      carbs_goal: carbs,
      fat_goal: fat,
      fiber_goal: fiber,
      activity_level: activityLevel,
      goal_type: goalType,
    });
  };

  const calculateMacros = () => {
    if (userPhysicalData) {
      calculateMacrosFromPhysicalData(userPhysicalData);
    } else {
      // Fallback to simple calculation if no physical data
      let baseCalories = goals.calories_goal;
      
      // Adjust calories based on goal
      if (goals.goal_type === 'cut') {
        baseCalories = Math.round(baseCalories * 0.85); // 15% deficit
      } else if (goals.goal_type === 'bulk') {
        baseCalories = Math.round(baseCalories * 1.15); // 15% surplus
      }

      // Protein: 1g per lb body weight (estimate based on calories)
      const estimatedWeight = baseCalories / 15; // Rough estimate
      const protein = Math.round(estimatedWeight * 1.2);

      // Fat: 25-30% of calories
      const fat = Math.round((baseCalories * 0.27) / 9);

      // Carbs: remaining calories
      const remainingCalories = baseCalories - (protein * 4) - (fat * 9);
      const carbs = Math.round(remainingCalories / 4);

      setGoals(prev => ({
        ...prev,
        calories_goal: baseCalories,
        protein_goal: protein,
        carbs_goal: Math.max(carbs, 100), // Minimum 100g carbs
        fat_goal: fat,
      }));
    }
  };

  const saveGoals = async () => {
    if (!user || JSON.stringify(initialGoals) === JSON.stringify(goals)) {
      onClose(); // No changes to save
      return;
    }

    setSaving(true);
    try {
      // Remove fiber_goal as it might not exist in the database
      const { fiber_goal, ...goalsWithoutFiber } = goals;
      
      const { error } = await supabase
        .from('user_macro_goals')
        .upsert({
          user_id: user.id,
          ...goalsWithoutFiber,
        }, {
          onConflict: 'user_id'
        });

      if (error) throw error;

      Alert.alert(
        'Success!',
        'Your macro goals have been saved successfully!',
        [
          {
            text: 'OK',
            onPress: () => {
              onSaved?.();
              onClose();
            },
          },
        ]
      );
    } catch (error) {
      console.error('Error saving macro goals:', error);
      Alert.alert('Error', 'Failed to save macro goals. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <LinearGradient colors={HerculixGradients.dark as any} style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={HerculixColors.light.snow} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Macro Goals</Text>
            <TouchableOpacity onPress={saveGoals} style={styles.saveButton} disabled={saving}>
              {saving ? (
                <ActivityIndicator size="small" color={HerculixColors.light.snow} />
              ) : (
                <Text style={styles.saveButtonText}>Save</Text>
              )}
            </TouchableOpacity>
          </View>

          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={HerculixColors.primary.ocean} />
              <Text style={styles.loadingText}>Loading your current goals...</Text>
            </View>
          ) : (
            <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
              {/* Goal Type */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Fitness Goal</Text>
                <View style={styles.goalTypesContainer}>
                  {GOAL_TYPES.map((goalType) => (
                    <TouchableOpacity
                      key={goalType.id}
                      style={[
                        styles.goalTypeCard,
                        goals.goal_type === goalType.id && styles.selectedCard
                      ]}
                      onPress={() => setGoals(prev => ({ ...prev, goal_type: goalType.id as any }))}
                    >
                      <View style={styles.goalTypeHeader}>
                        <Ionicons name={goalType.icon as any} size={24} color={goalType.color} />
                        <Text style={[
                          styles.goalTypeLabel,
                          goals.goal_type === goalType.id && styles.selectedText
                        ]}>
                          {goalType.label}
                        </Text>
                      </View>
                      <Text style={[
                        styles.goalTypeDescription,
                        goals.goal_type === goalType.id && styles.selectedSubtext
                      ]}>
                        {goalType.description}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Activity Level */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Activity Level</Text>
                <View style={styles.activityContainer}>
                  {ACTIVITY_LEVELS.map((level) => (
                    <TouchableOpacity
                      key={level.id}
                      style={[
                        styles.activityCard,
                        goals.activity_level === level.id && styles.selectedCard
                      ]}
                      onPress={() => setGoals(prev => ({ ...prev, activity_level: level.id as any }))}
                    >
                      <Text style={[
                        styles.activityLabel,
                        goals.activity_level === level.id && styles.selectedText
                      ]}>
                        {level.label}
                      </Text>
                      <Text style={[
                        styles.activityDescription,
                        goals.activity_level === level.id && styles.selectedSubtext
                      ]}>
                        {level.description}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* User Physical Data Display */}
              {userPhysicalData && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Your Profile Data</Text>
                  <View style={styles.physicalDataCard}>
                    <View style={styles.physicalDataRow}>
                      <View style={styles.physicalDataItem}>
                        <Text style={styles.physicalDataLabel}>Height</Text>
                        <Text style={styles.physicalDataValue}>{userPhysicalData.height_cm} cm</Text>
                      </View>
                      <View style={styles.physicalDataItem}>
                        <Text style={styles.physicalDataLabel}>Weight</Text>
                        <Text style={styles.physicalDataValue}>{userPhysicalData.weight_kg} kg</Text>
                      </View>
                    </View>
                    <View style={styles.physicalDataRow}>
                      <View style={styles.physicalDataItem}>
                        <Text style={styles.physicalDataLabel}>Age</Text>
                        <Text style={styles.physicalDataValue}>{userPhysicalData.age} years</Text>
                      </View>
                      <View style={styles.physicalDataItem}>
                        <Text style={styles.physicalDataLabel}>Gender</Text>
                        <Text style={styles.physicalDataValue}>{userPhysicalData.gender}</Text>
                      </View>
                    </View>
                    <View style={styles.physicalDataRow}>
                      <View style={styles.physicalDataItem}>
                        <Text style={styles.physicalDataLabel}>Goal</Text>
                        <Text style={styles.physicalDataValue}>{userPhysicalData.fitness_goal}</Text>
                      </View>
                      <View style={styles.physicalDataItem}>
                        <Text style={styles.physicalDataLabel}>Training</Text>
                        <Text style={styles.physicalDataValue}>{userPhysicalData.training_frequency_per_week}/week</Text>
                      </View>
                    </View>
                  </View>
                </View>
              )}

              {/* Auto Calculate Button */}
              <View style={styles.section}>
                <TouchableOpacity style={styles.calculateButton} onPress={calculateMacros}>
                  <LinearGradient
                    colors={[HerculixColors.accent.neon, HerculixColors.primary.ocean]}
                    style={styles.calculateButtonGradient}
                  >
                    <Ionicons name="calculator" size={20} color={HerculixColors.light.snow} />
                    <Text style={styles.calculateButtonText}>
                      {userPhysicalData ? 'Recalculate from Profile' : 'Auto Calculate Macros'}
                    </Text>
                  </LinearGradient>
                </TouchableOpacity>
                {userPhysicalData && (
                  <Text style={styles.calculationNote}>
                    Macros are automatically calculated using your height, weight, age, gender, and fitness goals from your profile.
                  </Text>
                )}
              </View>

              {/* Manual Macro Inputs */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Daily Macro Targets</Text>
                
                <View style={styles.macroInputsContainer}>
                  <View style={styles.macroRow}>
                    <View style={styles.macroInput}>
                      <Text style={styles.inputLabel}>Calories</Text>
                      <TextInput
                        style={styles.textInput}
                        value={goals.calories_goal.toString()}
                        onChangeText={(text) => setGoals(prev => ({ 
                          ...prev, 
                          calories_goal: parseInt(text) || 0 
                        }))}
                        keyboardType="number-pad"
                        placeholder="2000"
                        placeholderTextColor={HerculixColors.secondary.silver}
                      />
                    </View>
                    <View style={styles.macroInput}>
                      <Text style={styles.inputLabel}>Protein (g)</Text>
                      <TextInput
                        style={styles.textInput}
                        value={goals.protein_goal.toString()}
                        onChangeText={(text) => setGoals(prev => ({ 
                          ...prev, 
                          protein_goal: parseFloat(text) || 0 
                        }))}
                        keyboardType="decimal-pad"
                        placeholder="150"
                        placeholderTextColor={HerculixColors.secondary.silver}
                      />
                    </View>
                  </View>

                  <View style={styles.macroRow}>
                    <View style={styles.macroInput}>
                      <Text style={styles.inputLabel}>Carbs (g)</Text>
                      <TextInput
                        style={styles.textInput}
                        value={goals.carbs_goal.toString()}
                        onChangeText={(text) => setGoals(prev => ({ 
                          ...prev, 
                          carbs_goal: parseFloat(text) || 0 
                        }))}
                        keyboardType="decimal-pad"
                        placeholder="250"
                        placeholderTextColor={HerculixColors.secondary.silver}
                      />
                    </View>
                    <View style={styles.macroInput}>
                      <Text style={styles.inputLabel}>Fat (g)</Text>
                      <TextInput
                        style={styles.textInput}
                        value={goals.fat_goal.toString()}
                        onChangeText={(text) => setGoals(prev => ({ 
                          ...prev, 
                          fat_goal: parseFloat(text) || 0 
                        }))}
                        keyboardType="decimal-pad"
                        placeholder="67"
                        placeholderTextColor={HerculixColors.secondary.silver}
                      />
                    </View>
                  </View>

                  <View style={styles.macroInput}>
                    <Text style={styles.inputLabel}>Fiber (g)</Text>
                    <TextInput
                      style={styles.textInput}
                      value={goals.fiber_goal.toString()}
                      onChangeText={(text) => setGoals(prev => ({ 
                        ...prev, 
                        fiber_goal: parseFloat(text) || 0 
                      }))}
                      keyboardType="decimal-pad"
                      placeholder="25"
                      placeholderTextColor={HerculixColors.secondary.silver}
                    />
                  </View>
                </View>
              </View>

              {/* Macro Breakdown */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Macro Breakdown</Text>
                <View style={styles.breakdownContainer}>
                  <View style={styles.breakdownRow}>
                    <Text style={styles.breakdownLabel}>Protein:</Text>
                    <Text style={styles.breakdownValue}>
                      {Math.round((goals.protein_goal * 4 / goals.calories_goal) * 100)}%
                    </Text>
                  </View>
                  <View style={styles.breakdownRow}>
                    <Text style={styles.breakdownLabel}>Carbs:</Text>
                    <Text style={styles.breakdownValue}>
                      {Math.round((goals.carbs_goal * 4 / goals.calories_goal) * 100)}%
                    </Text>
                  </View>
                  <View style={styles.breakdownRow}>
                    <Text style={styles.breakdownLabel}>Fat:</Text>
                    <Text style={styles.breakdownValue}>
                      {Math.round((goals.fat_goal * 9 / goals.calories_goal) * 100)}%
                    </Text>
                  </View>
                </View>
              </View>
            </ScrollView>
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
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: HerculixColors.opacity.white10,
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: HerculixColors.opacity.white10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
    fontFamily: 'monospace',
    letterSpacing: 1,
  },
  saveButton: {
    backgroundColor: HerculixColors.primary.ocean,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    minWidth: 60,
    alignItems: 'center',
  },
  saveButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
    fontFamily: 'monospace',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  loadingText: {
    fontSize: 16,
    color: HerculixColors.secondary.silver,
    fontFamily: 'monospace',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
    marginBottom: 16,
    fontFamily: 'monospace',
  },
  goalTypesContainer: {
    gap: 12,
  },
  goalTypeCard: {
    backgroundColor: HerculixColors.opacity.white10,
    borderRadius: 12,
    padding: 16,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  selectedCard: {
    borderColor: HerculixColors.primary.ocean,
    backgroundColor: HerculixColors.opacity.ocean20,
  },
  goalTypeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 4,
  },
  goalTypeLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
  },
  selectedText: {
    color: HerculixColors.light.snow,
  },
  goalTypeDescription: {
    fontSize: 12,
    color: HerculixColors.secondary.silver,
  },
  selectedSubtext: {
    color: HerculixColors.light.pearl,
  },
  activityContainer: {
    gap: 8,
  },
  activityCard: {
    backgroundColor: HerculixColors.opacity.white10,
    borderRadius: 12,
    padding: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  activityLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
    marginBottom: 2,
  },
  activityDescription: {
    fontSize: 11,
    color: HerculixColors.secondary.silver,
  },
  calculateButton: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  calculateButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    gap: 8,
  },
  calculateButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
    fontFamily: 'monospace',
  },
  macroInputsContainer: {
    gap: 16,
  },
  macroRow: {
    flexDirection: 'row',
    gap: 16,
  },
  macroInput: {
    flex: 1,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
    marginBottom: 8,
    fontFamily: 'monospace',
  },
  textInput: {
    backgroundColor: HerculixColors.opacity.white10,
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    color: HerculixColors.light.snow,
    borderWidth: 1,
    borderColor: HerculixColors.opacity.white20,
    fontFamily: 'monospace',
  },
  breakdownContainer: {
    backgroundColor: HerculixColors.opacity.white10,
    borderRadius: 12,
    padding: 16,
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  breakdownLabel: {
    fontSize: 14,
    color: HerculixColors.secondary.silver,
    fontFamily: 'monospace',
  },
  breakdownValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
    fontFamily: 'monospace',
  },
  physicalDataCard: {
    backgroundColor: HerculixColors.opacity.white10,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: HerculixColors.opacity.white20,
  },
  physicalDataRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  physicalDataItem: {
    flex: 1,
    alignItems: 'center',
  },
  physicalDataLabel: {
    fontSize: 12,
    color: HerculixColors.secondary.silver,
    fontFamily: 'monospace',
    marginBottom: 4,
  },
  physicalDataValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
    fontFamily: 'monospace',
  },
  calculationNote: {
    fontSize: 11,
    color: HerculixColors.secondary.silver,
    fontFamily: 'monospace',
    textAlign: 'center',
    marginTop: 8,
    fontStyle: 'italic',
  },
}); 