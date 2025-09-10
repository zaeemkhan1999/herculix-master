import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  SafeAreaView,
  ActivityIndicator,
  Alert,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Slider from '@react-native-community/slider';
import { Theme } from '../../theme';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../config/supabase';
import ModernMealPlanGenerator from './ModernMealPlanGenerator';

const OPENAI_API_KEY = process.env.EXPO_PUBLIC_OPENAI_API_KEY;

interface InteractiveGoalSettingProps {
  visible: boolean;
  onClose: () => void;
  onGoalSet?: (goal: any) => void;
}

interface GoalConfig {
  goalType: 'cutting' | 'bulking' | 'maintaining' | 'recomp';
  targetWeight: number;
  currentWeight: number;
  dailyCalorieTarget: number;
  proteinPerKg: number;
  carbRatio: number;
  fatRatio: number;
  activityLevel: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
  dietaryRestrictions: string[];
  useAIGeneration: boolean;
}

const GOAL_TYPES = [
  { 
    id: 'cutting', 
    label: 'Cutting', 
    subtitle: 'Lose fat while preserving muscle',
    icon: 'trending-down', 
    color: Theme.colors.accent.warning,
    calorieMultiplier: 0.8,
    proteinRatio: 0.35,
    carbRatio: 0.35,
    fatRatio: 0.30
  },
  { 
    id: 'bulking', 
    label: 'Bulking', 
    subtitle: 'Build muscle with calorie surplus',
    icon: 'trending-up', 
    color: Theme.colors.accent.success,
    calorieMultiplier: 1.2,
    proteinRatio: 0.30,
    carbRatio: 0.45,
    fatRatio: 0.25
  },
  { 
    id: 'maintaining', 
    label: 'Maintaining', 
    subtitle: 'Maintain current physique',
    icon: 'remove', 
    color: Theme.colors.primary[500],
    calorieMultiplier: 1.0,
    proteinRatio: 0.30,
    carbRatio: 0.40,
    fatRatio: 0.30
  },
  { 
    id: 'recomp', 
    label: 'Recomposition', 
    subtitle: 'Build muscle while losing fat',
    icon: 'refresh', 
    color: Theme.colors.accent.info,
    calorieMultiplier: 0.95,
    proteinRatio: 0.35,
    carbRatio: 0.35,
    fatRatio: 0.30
  }
];

const ACTIVITY_LEVELS = [
  { id: 'sedentary', label: 'Sedentary', subtitle: 'Desk job, little exercise', multiplier: 1.2 },
  { id: 'light', label: 'Light Activity', subtitle: 'Light exercise 1-3 days/week', multiplier: 1.375 },
  { id: 'moderate', label: 'Moderate', subtitle: 'Moderate exercise 3-5 days/week', multiplier: 1.55 },
  { id: 'active', label: 'Active', subtitle: 'Heavy exercise 6-7 days/week', multiplier: 1.725 },
  { id: 'very_active', label: 'Very Active', subtitle: 'Physical job + exercise', multiplier: 1.9 }
];

export default function InteractiveGoalSetting({ 
  visible, 
  onClose, 
  onGoalSet 
}: InteractiveGoalSettingProps) {
  
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [showMealPlanGenerator, setShowMealPlanGenerator] = useState(false);
  
  const [config, setConfig] = useState<GoalConfig>({
    goalType: 'maintaining',
    targetWeight: 80,
    currentWeight: 80,
    dailyCalorieTarget: 2500,
    proteinPerKg: 2.2,
    carbRatio: 0.45,
    fatRatio: 0.25,
    activityLevel: 'moderate',
    dietaryRestrictions: [],
    useAIGeneration: true
  });

  useEffect(() => {
    if (visible && user) {
      loadUserData();
    }
  }, [visible, user]);

  const loadUserData = async () => {
    if (!user) return;

    try {
      const { data: profile, error: profileError } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (profileError && profileError.code !== 'PGRST116') {
        console.error('Error loading user profile:', profileError);
        return;
      }

      if (profile) {
        setUserProfile(profile);
        
        // Calculate BMR and TDEE
        const bmr = calculateBMR(profile.weight_kg, profile.height_cm, profile.age, profile.gender);
        const tdee = bmr * ACTIVITY_LEVELS.find(a => a.id === config.activityLevel)?.multiplier || 1.55;
        
        setConfig(prev => ({
          ...prev,
          currentWeight: profile.weight_kg || 80,
          targetWeight: profile.weight_kg || 80,
          dailyCalorieTarget: Math.round(tdee),
          dietaryRestrictions: profile.dietary_restrictions || []
        }));
      }

      // Load nutrition goals
      const { data: nutritionGoals, error: goalsError } = await supabase
        .from('nutrition_goals')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (nutritionGoals) {
        const goalTypeMap = {
          'lose_weight': 'cutting',
          'gain_weight': 'bulking',
          'maintain': 'maintaining'
        };
        
        const mappedGoalType = goalTypeMap[nutritionGoals.goal_type as keyof typeof goalTypeMap] || 'maintaining';
        
        setConfig(prev => ({
          ...prev,
          dailyCalorieTarget: nutritionGoals.calories_goal,
          goalType: mappedGoalType as any
        }));
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  const calculateBMR = (weight: number, height: number, age: number, gender: string): number => {
    // Mifflin-St Jeor Equation
    if (gender === 'male') {
      return (10 * weight) + (6.25 * height) - (5 * age) + 5;
    } else {
      return (10 * weight) + (6.25 * height) - (5 * age) - 161;
    }
  };

  const handleGoalTypeChange = (goalType: string) => {
    const goalData = GOAL_TYPES.find(g => g.id === goalType);
    if (!goalData) return;

    // Calculate new calorie target based on goal
    const baseTDEE = calculateBaseTDEE();
    const adjustedCalories = Math.round(baseTDEE * goalData.calorieMultiplier);
    
    // Ensure within limits (1200-10500)
    const finalCalories = Math.min(10500, Math.max(1200, adjustedCalories));

    setConfig(prev => ({
      ...prev,
      goalType: goalType as any,
      dailyCalorieTarget: finalCalories,
      proteinPerKg: goalType === 'cutting' ? 2.4 : goalType === 'bulking' ? 2.0 : 2.2,
      carbRatio: goalData.carbRatio,
      fatRatio: goalData.fatRatio
    }));
  };

  const calculateBaseTDEE = (): number => {
    const bmr = calculateBMR(
      config.currentWeight,
      userProfile?.height_cm || 175,
      userProfile?.age || 25,
      userProfile?.gender || 'male'
    );
    const activityMultiplier = ACTIVITY_LEVELS.find(a => a.id === config.activityLevel)?.multiplier || 1.55;
    return bmr * activityMultiplier;
  };

  const handleSaveGoal = async () => {
    if (!user) return;

    setLoading(true);
    try {
      // Save nutrition goals
      const { error: goalsError } = await supabase
        .from('nutrition_goals')
        .upsert({
          user_id: user.id,
          goal_type: config.goalType === 'cutting' ? 'lose_weight' : config.goalType === 'bulking' ? 'gain_weight' : 'maintain',
          calories_goal: config.dailyCalorieTarget,
          protein_goal: Math.round(config.currentWeight * config.proteinPerKg),
          carbs_goal: Math.round((config.dailyCalorieTarget * config.carbRatio) / 4),
          fat_goal: Math.round((config.dailyCalorieTarget * config.fatRatio) / 9),
          activity_level: config.activityLevel,
          updated_at: new Date().toISOString()
        });

      if (goalsError) {
        console.error('Error saving nutrition goals:', goalsError);
        Alert.alert('Error', 'Failed to save nutrition goals. Please try again.');
        return;
      }

      // Save dietary restrictions to user profile
      if (config.dietaryRestrictions && config.dietaryRestrictions.length > 0) {
        const { error: profileError } = await supabase
          .from('user_profiles')
          .upsert({
            user_id: user.id,
            dietary_restrictions: config.dietaryRestrictions,
            updated_at: new Date().toISOString()
          });

        if (profileError) {
          console.error('Error saving dietary restrictions:', profileError);
          // Don't block the goal saving for dietary restrictions error
        }
      }

      console.log('✅ Nutrition goals saved successfully');
      onGoalSet?.(config);
      onClose();
      
    } catch (error) {
      console.error('Error saving goal:', error);
      Alert.alert('Error', 'Failed to save goal. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateMealPlan = () => {
    setShowMealPlanGenerator(true);
  };

  const handleMealPlanGenerated = (plan: any) => {
    console.log('✅ Meal plan generated:', plan);
    onGoalSet?.({ ...config, mealPlan: plan });
    onClose();
  };

  // Calculate macros dynamically based on current config
  const proteinGrams = Math.round(config.currentWeight * config.proteinPerKg);
  const proteinCalories = proteinGrams * 4;
  const fatCalories = Math.round(config.dailyCalorieTarget * config.fatRatio);
  const fatGrams = Math.round(fatCalories / 9);
  const carbCalories = Math.max(0, config.dailyCalorieTarget - proteinCalories - fatCalories);
  const carbGrams = Math.round(carbCalories / 4);

  // Calculate percentages safely
  const proteinPercent = config.dailyCalorieTarget > 0 ? Math.round((proteinCalories / config.dailyCalorieTarget) * 100) : 0;
  const carbPercent = config.dailyCalorieTarget > 0 ? Math.round((carbCalories / config.dailyCalorieTarget) * 100) : 0;
  const fatPercent = config.dailyCalorieTarget > 0 ? Math.round((fatCalories / config.dailyCalorieTarget) * 100) : 0;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Ionicons name="close" size={24} color="white" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Set Your Nutrition Goals</Text>
          <Text style={styles.headerSubtitle}>Customize your fitness journey</Text>
        </View>

        <ScrollView style={styles.scrollContainer} showsVerticalScrollIndicator={false}>
          {/* Goal Type Selection */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Fitness Goal</Text>
            <Text style={styles.sectionSubtitle}>Choose your primary objective</Text>
            
            <View style={styles.goalGrid}>
              {GOAL_TYPES.map((goal) => {
                // Calculate preview calories for this goal
                const baseTDEE = calculateBaseTDEE();
                const previewCalories = Math.round(baseTDEE * goal.calorieMultiplier);
                const finalPreviewCalories = Math.min(10500, Math.max(1200, previewCalories));
                
                return (
                  <TouchableOpacity
                    key={goal.id}
                    style={[
                      styles.goalCard,
                      config.goalType === goal.id && styles.goalCardSelected
                    ]}
                    onPress={() => handleGoalTypeChange(goal.id)}
                  >
                    <View style={[
                      styles.goalCardContent,
                      config.goalType === goal.id && styles.goalCardContentSelected
                    ]}>
                      <Ionicons 
                        name={goal.icon as any} 
                        size={24} 
                        color={config.goalType === goal.id ? 'white' : Theme.colors.text.secondary} 
                      />
                      <Text style={[
                        styles.goalLabel,
                        config.goalType === goal.id && styles.goalLabelSelected
                      ]}>
                        {goal.label}
                      </Text>
                      <Text style={[
                        styles.goalSubtitle,
                        config.goalType === goal.id && styles.goalSubtitleSelected
                      ]}>
                        {goal.subtitle}
                      </Text>
                      <Text style={[
                        styles.goalCaloriePreview,
                        config.goalType === goal.id && styles.goalCaloriePreviewSelected
                      ]}>
                        {finalPreviewCalories} cal
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Weight Input */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Weight Information</Text>
            <Text style={styles.sectionSubtitle}>Set your current and target weights</Text>
            
            <View style={styles.weightContainer}>
              <View style={styles.weightInput}>
                <Text style={styles.weightLabel}>Current Weight (kg)</Text>
                <TextInput
                  style={styles.textInput}
                  value={config.currentWeight.toString()}
                  onChangeText={(text) => setConfig(prev => ({ ...prev, currentWeight: parseFloat(text) || 0 }))}
                  keyboardType="numeric"
                  placeholder="80"
                  placeholderTextColor={Theme.colors.text.tertiary}
                />
              </View>
              <View style={styles.weightInput}>
                <Text style={styles.weightLabel}>Target Weight (kg)</Text>
                <TextInput
                  style={styles.textInput}
                  value={config.targetWeight.toString()}
                  onChangeText={(text) => setConfig(prev => ({ ...prev, targetWeight: parseFloat(text) || 0 }))}
                  keyboardType="numeric"
                  placeholder="75"
                  placeholderTextColor={Theme.colors.text.tertiary}
                />
              </View>
            </View>
          </View>

          {/* Calorie Target */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Daily Calorie Target</Text>
            <Text style={styles.sectionSubtitle}>Set your target calories (1200-10500)</Text>
            
            <View style={styles.calorieContainer}>
              <Text style={styles.calorieValue}>{config.dailyCalorieTarget}</Text>
              <Text style={styles.calorieUnit}>calories</Text>
            </View>
            
            <Slider
              style={styles.slider}
              minimumValue={1200}
              maximumValue={10500}
              step={50}
              value={config.dailyCalorieTarget}
              onValueChange={(value) => setConfig(prev => ({ ...prev, dailyCalorieTarget: Math.round(value) }))}
              minimumTrackTintColor={Theme.colors.accent.success}
              maximumTrackTintColor={Theme.colors.text.tertiary}
            />
            
            <View style={styles.calorieLabels}>
              <Text style={styles.calorieLabel}>1,200</Text>
              <Text style={styles.calorieLabel}>10,500</Text>
            </View>
          </View>

          {/* Macro Summary */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Macro Breakdown</Text>
            <Text style={styles.sectionSubtitle}>Your daily macro targets</Text>
            
            <View style={styles.macroSummaryContainer}>
              <View style={styles.macroSummaryRow}>
                <View style={styles.macroSummaryItem}>
                  <Text style={styles.macroSummaryLabel}>Protein</Text>
                  <Text style={styles.macroSummaryValue}>{proteinGrams}g</Text>
                  <Text style={styles.macroSummaryPercent}>{proteinPercent}%</Text>
                </View>
                <View style={styles.macroSummaryItem}>
                  <Text style={styles.macroSummaryLabel}>Carbs</Text>
                  <Text style={styles.macroSummaryValue}>{carbGrams}g</Text>
                  <Text style={styles.macroSummaryPercent}>{carbPercent}%</Text>
                </View>
                <View style={styles.macroSummaryItem}>
                  <Text style={styles.macroSummaryLabel}>Fat</Text>
                  <Text style={styles.macroSummaryValue}>{fatGrams}g</Text>
                  <Text style={styles.macroSummaryPercent}>{fatPercent}%</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Activity Level */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Activity Level</Text>
            <Text style={styles.sectionSubtitle}>Select your activity level</Text>
            
            <View style={styles.activityContainer}>
              {ACTIVITY_LEVELS.map((level) => (
                <TouchableOpacity
                  key={level.id}
                  style={[
                    styles.activityButton,
                    config.activityLevel === level.id && styles.activityButtonSelected
                  ]}
                  onPress={() => setConfig(prev => ({ ...prev, activityLevel: level.id as any }))}
                >
                  <Text style={[
                    styles.activityButtonText,
                    config.activityLevel === level.id && styles.activityButtonTextSelected
                  ]}>
                    {level.label}
                  </Text>
                  <Text style={[
                    styles.activityButtonSubtitle,
                    config.activityLevel === level.id && styles.activityButtonSubtitleSelected
                  ]}>
                    {level.subtitle}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </ScrollView>

        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={styles.generateButton}
            onPress={handleGenerateMealPlan}
          >
            <LinearGradient
              colors={[Theme.colors.primary[500], Theme.colors.accent.success]}
              style={styles.generateButtonGradient}
            >
              <Text style={styles.generateButtonText}>Generate Meal Plan</Text>
              <Ionicons name="restaurant" size={20} color="white" />
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.saveButton}
            onPress={handleSaveGoal}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text style={styles.saveButtonText}>Save Goals</Text>
            )}
          </TouchableOpacity>
        </View>

        <ModernMealPlanGenerator
          visible={showMealPlanGenerator}
          onClose={() => setShowMealPlanGenerator(false)}
          onPlanGenerated={handleMealPlanGenerated}
        />
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'white',
  },
  header: {
    paddingTop: 20,
    paddingBottom: 20,
    paddingHorizontal: 24,
    backgroundColor: Theme.colors.primary[500],
    alignItems: 'center',
  },
  closeButton: {
    position: 'absolute',
    top: 20,
    right: 24,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: 'white',
    marginBottom: 8,
    textAlign: 'center',
  },
  headerSubtitle: {
    fontSize: 16,
    color: 'white',
    opacity: 0.9,
    textAlign: 'center',
  },
  scrollContainer: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 20,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Theme.colors.text.primary,
    marginBottom: 8,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: Theme.colors.text.secondary,
    marginBottom: 20,
    lineHeight: 20,
  },
  goalGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  goalCard: {
    width: '48%',
    marginBottom: 16,
    borderRadius: 20,
    backgroundColor: 'white',
    borderWidth: 2,
    borderColor: Theme.colors.neutral[200],
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  goalCardSelected: {
    borderColor: Theme.colors.accent.success,
    shadowColor: Theme.colors.accent.success,
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
    transform: [{ scale: 1.02 }],
  },
  goalCardContent: {
    padding: 24,
    alignItems: 'center',
    minHeight: 140,
    justifyContent: 'center',
  },
  goalCardContentSelected: {
    backgroundColor: Theme.colors.accent.success,
  },
  goalLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: Theme.colors.text.primary,
    marginTop: 12,
    marginBottom: 4,
    textAlign: 'center',
  },
  goalLabelSelected: {
    color: 'white',
  },
  goalSubtitle: {
    fontSize: 12,
    color: Theme.colors.text.secondary,
    textAlign: 'center',
    lineHeight: 16,
  },
  goalSubtitleSelected: {
    color: 'white',
    opacity: 0.9,
  },
  goalCaloriePreview: {
    fontSize: 14,
    fontWeight: '700',
    color: Theme.colors.accent.success,
    marginTop: 8,
    textAlign: 'center',
  },
  goalCaloriePreviewSelected: {
    color: 'white',
    opacity: 0.9,
  },
  weightContainer: {
    flexDirection: 'row',
    gap: 16,
  },
  weightInput: {
    flex: 1,
  },
  weightLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Theme.colors.text.primary,
    marginBottom: 8,
  },
  textInput: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 18,
    fontSize: 16,
    color: Theme.colors.text.primary,
    borderWidth: 2,
    borderColor: Theme.colors.neutral[200],
    fontWeight: '600',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  calorieContainer: {
    alignItems: 'center',
    marginBottom: 24,
    backgroundColor: Theme.colors.accent.success + '08',
    borderRadius: 24,
    padding: 32,
    borderWidth: 1,
    borderColor: Theme.colors.accent.success + '15',
    shadowColor: Theme.colors.accent.success,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  calorieValue: {
    fontSize: 56,
    fontWeight: '900',
    color: Theme.colors.accent.success,
    letterSpacing: -2,
  },
  calorieUnit: {
    fontSize: 18,
    color: Theme.colors.accent.success,
    marginTop: -8,
    fontWeight: '600',
    opacity: 0.8,
  },
  slider: {
    width: '100%',
    height: 40,
    marginVertical: 8,
  },
  sliderThumb: {
    width: 24,
    height: 24,
    backgroundColor: Theme.colors.accent.success,
    borderRadius: 12,
    shadowColor: Theme.colors.accent.success,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
    borderWidth: 2,
    borderColor: 'white',
  },
  calorieLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  calorieLabel: {
    fontSize: 12,
    color: Theme.colors.text.secondary,
  },
  macroSummaryContainer: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: Theme.colors.neutral[200],
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  macroSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  macroSummaryItem: {
    alignItems: 'center',
    flex: 1,
  },
  macroSummaryLabel: {
    fontSize: 12,
    color: Theme.colors.text.secondary,
    marginBottom: 8,
    fontWeight: '600',
  },
  macroSummaryValue: {
    fontSize: 24,
    fontWeight: '800',
    color: Theme.colors.text.primary,
    marginBottom: 4,
  },
  macroSummaryPercent: {
    fontSize: 11,
    color: Theme.colors.accent.success,
    fontWeight: '700',
  },
  activityContainer: {
    gap: 12,
  },
  activityButton: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    borderWidth: 2,
    borderColor: Theme.colors.neutral[200],
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  activityButtonSelected: {
    borderColor: Theme.colors.accent.success,
    backgroundColor: Theme.colors.accent.success + '08',
    shadowColor: Theme.colors.accent.success,
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 5,
  },
  activityButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: Theme.colors.text.primary,
    marginBottom: 4,
  },
  activityButtonTextSelected: {
    color: Theme.colors.accent.success,
    fontWeight: '700',
  },
  activityButtonSubtitle: {
    fontSize: 12,
    color: Theme.colors.text.secondary,
  },
  activityButtonSubtitleSelected: {
    color: Theme.colors.accent.success,
    opacity: 0.8,
  },
  buttonContainer: {
    padding: 24,
    gap: 16,
  },
  generateButton: {
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: Theme.colors.accent.success,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 8,
  },
  generateButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    minHeight: 60,
  },
  generateButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: 'white',
    marginRight: 12,
  },
  saveButton: {
    backgroundColor: Theme.colors.text.primary,
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 60,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  saveButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: 'white',
  },
}); 