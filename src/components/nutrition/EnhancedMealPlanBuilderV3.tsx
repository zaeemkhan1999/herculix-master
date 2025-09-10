import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../../config/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Theme } from '../../theme';
import { HCard, HButton, HInput, HChip, HProgressRing } from '../ui';
import { generateMealPlan } from '../../lib/nutrition/mealPlanGeneratorClient';

interface UserProfile {
  user_id: string;
  weight_kg: number;
  height_cm: number;
  age: number;
  gender: string;
  fitness_level: string;
  goals?: string[];
}

interface MealPlanConfig {
  planName: string;
  durationDays: number;
  mealsPerDay: number;
  targetCalories: number;
  targetProtein: number;
  targetCarbs: number;
  targetFat: number;
  goalType: 'muscle_gain' | 'fat_loss' | 'maintenance';
  dietaryRestrictions: string[];
  mealTimingStrategy: 'regular' | 'intermittent_fasting' | 'pre_post_workout' | 'early_training' | 'late_training';
  trainingDays: number[];
  userStats: {
    weight_kg: number;
    height_cm: number;
    age: number;
    gender: string;
    fitness_level: string;
  };
}

interface EnhancedMealPlanBuilderProps {
  visible: boolean;
  onClose: () => void;
  onPlanCreated?: () => void;
}

const GOAL_TYPES = [
  { value: 'muscle_gain', label: 'Muscle Gain', icon: 'fitness', color: Theme.colors.accent.success },
  { value: 'fat_loss', label: 'Fat Loss', icon: 'flame', color: Theme.colors.accent.warning },
  { value: 'maintenance', label: 'Maintenance', icon: 'scale-outline', color: Theme.colors.primary[500] },
];

const DIETARY_RESTRICTIONS = [
  'None', 'Vegetarian', 'Vegan', 'Gluten-Free', 'Dairy-Free', 'Keto', 'Paleo', 'Low-Carb'
];

const MEAL_TIMING_STRATEGIES = [
  { value: 'regular', label: 'Regular Meals', description: 'Evenly spaced throughout day' },
  { value: 'intermittent_fasting', label: 'Intermittent Fasting', description: '16:8 or similar pattern' },
  { value: 'pre_post_workout', label: 'Pre/Post Workout', description: 'Optimized around training' },
  { value: 'early_training', label: 'Early Training', description: 'Morning workout focus' },
  { value: 'late_training', label: 'Evening Training', description: 'Evening workout focus' },
];

export default function EnhancedMealPlanBuilderV3({ 
  visible, 
  onClose, 
  onPlanCreated 
}: EnhancedMealPlanBuilderProps) {
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  
  const [config, setConfig] = useState<MealPlanConfig>({
    planName: '',
    durationDays: 7,
    mealsPerDay: 4,
    targetCalories: 2000,
    targetProtein: 150,
    targetCarbs: 200,
    targetFat: 67,
    goalType: 'maintenance',
    dietaryRestrictions: [],
    mealTimingStrategy: 'regular',
    trainingDays: [1, 3, 5], // Default: Mon, Wed, Fri
    userStats: {
      weight_kg: 70,
      height_cm: 175,
      age: 30,
      gender: 'male',
      fitness_level: 'intermediate'
    }
  });

  const steps = [
    { title: 'Goal & Basics', description: 'Set your fitness goal and plan duration' },
    { title: 'Nutrition Targets', description: 'Customize your macro targets' },
    { title: 'Preferences', description: 'Dietary restrictions and timing' },
    { title: 'Generate', description: 'Create your personalized plan' },
  ];

  useEffect(() => {
    if (visible && user) {
      loadUserProfile();
      resetConfig();
    }
  }, [visible, user]);

  const resetConfig = () => {
    setStep(1);
    setConfig(prev => ({
      ...prev,
      planName: '',
      durationDays: 7,
      mealsPerDay: 4,
      targetCalories: 2000,
      targetProtein: 150,
      targetCarbs: 200,
      targetFat: 67,
      goalType: 'maintenance',
      dietaryRestrictions: [],
      mealTimingStrategy: 'regular',
      trainingDays: [1, 3, 5],
    }));
  };

  const loadUserProfile = async () => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase
        .from('user')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error) throw error;
      
      if (data) {
        setUserProfile(data);
        
        // Calculate recommended calories based on user profile
        const bmr = calculateBMR(data);
        const tdee = bmr * getActivityMultiplier(data.fitness_level);
        
        const userStats = {
          weight_kg: data.weight_kg || 70,
          height_cm: data.height_cm || 175,
          age: data.age || 30,
          gender: data.gender || 'male',
          fitness_level: data.fitness_level || 'intermediate'
        };
        
        setConfig(prev => ({
          ...prev,
          targetCalories: Math.round(tdee),
          targetProtein: Math.round(userStats.weight_kg * 2.2), // 2.2g per kg for muscle building
          targetCarbs: Math.round(tdee * 0.4 / 4), // 40% of calories from carbs
          targetFat: Math.round(tdee * 0.25 / 9), // 25% of calories from fat
          userStats: userStats
        }));
      }
    } catch (error) {
      console.error('Error loading user profile:', error);
    }
  };

  const calculateBMR = (profile: UserProfile) => {
    // Mifflin-St Jeor Equation
    const { weight_kg, height_cm, age, gender } = profile;
    
    if (gender === 'male') {
      return (10 * weight_kg) + (6.25 * height_cm) - (5 * age) + 5;
    } else {
      return (10 * weight_kg) + (6.25 * height_cm) - (5 * age) - 161;
    }
  };

  const getActivityMultiplier = (fitnessLevel: string) => {
    const multipliers = {
      'beginner': 1.4,
      'intermediate': 1.6,
      'advanced': 1.8,
    };
    return multipliers[fitnessLevel as keyof typeof multipliers] || 1.5;
  };

  const generateMealPlanAction = async () => {
    if (!userProfile) {
      Alert.alert('Error', 'User profile not loaded');
      return;
    }

    if (!config.planName.trim()) {
      Alert.alert('Error', 'Please enter a plan name');
      return;
    }

    setLoading(true);
    try {
      console.log('🚀 Starting meal plan generation with config:', config);
      
      // Use the working meal plan generator
      const result = await generateMealPlan(config);
      
      console.log('✅ Meal plan generated successfully:', result);

      Alert.alert(
        'Success! 🎉',
        'Your personalized meal plan has been created successfully!',
        [{ text: 'OK', onPress: () => {
          onClose();
          onPlanCreated?.();
        }}]
      );
    } catch (error: any) {
      console.error('❌ Error generating meal plan:', error);
      Alert.alert(
        'Generation Failed',
        error.message || 'Failed to generate meal plan. Please try again.',
        [{ text: 'OK' }]
      );
    } finally {
      setLoading(false);
    }
  };

  const toggleDietaryRestriction = (restriction: string) => {
    if (restriction === 'None') {
      setConfig(prev => ({ ...prev, dietaryRestrictions: [] }));
      return;
    }
    
    setConfig(prev => ({
      ...prev,
      dietaryRestrictions: prev.dietaryRestrictions.includes(restriction)
        ? prev.dietaryRestrictions.filter(r => r !== restriction)
        : [...prev.dietaryRestrictions.filter(r => r !== 'None'), restriction]
    }));
  };

  const toggleTrainingDay = (day: number) => {
    setConfig(prev => ({
      ...prev,
      trainingDays: prev.trainingDays.includes(day)
        ? prev.trainingDays.filter(d => d !== day)
        : [...prev.trainingDays, day].sort()
    }));
  };

  const renderStepIndicator = () => (
    <View style={styles.stepIndicator}>
      {steps.map((stepInfo, index) => (
        <View key={index} style={styles.stepItem}>
          <View style={[
            styles.stepCircle,
            index + 1 <= step && styles.stepCircleActive,
            index + 1 < step && styles.stepCircleCompleted
          ]}>
            {index + 1 < step ? (
              <Ionicons name="checkmark" size={16} color="white" />
            ) : (
              <Text style={[
                styles.stepNumber,
                index + 1 <= step && styles.stepNumberActive
              ]}>
                {index + 1}
              </Text>
            )}
          </View>
          <Text style={[
            styles.stepLabel,
            index + 1 === step && styles.stepLabelActive
          ]}>
            {stepInfo.title}
          </Text>
        </View>
      ))}
    </View>
  );

  const renderStep1 = () => (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>Goal & Plan Basics</Text>
      
      {/* Plan Name */}
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Plan Name *</Text>
        <HInput
          value={config.planName}
          onChangeText={(text) => setConfig(prev => ({ ...prev, planName: text }))}
          placeholder="My Nutrition Plan"
        />
      </View>

      {/* Goal Type */}
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Primary Goal</Text>
        <View style={styles.goalGrid}>
          {GOAL_TYPES.map((goal) => (
            <TouchableOpacity
              key={goal.value}
              style={[
                styles.goalPill,
                config.goalType === goal.value && styles.goalPillSelected
              ]}
              onPress={() => {
                // Update goal type and adjust calories/macros based on user stats
                setConfig(prev => {
                  const updated = { ...prev, goalType: goal.value as any } as any;
                  // Recalculate recommended targets using existing userStats
                  const weight = prev.userStats.weight_kg || 70;
                  const bmr = prev.userStats.gender === 'male'
                    ? (10 * weight) + (6.25 * (prev.userStats.height_cm || 175)) - (5 * (prev.userStats.age || 30)) + 5
                    : (10 * weight) + (6.25 * (prev.userStats.height_cm || 165)) - (5 * (prev.userStats.age || 30)) - 161;
                  const multiplier = prev.userStats.fitness_level === 'advanced' ? 1.8 : prev.userStats.fitness_level === 'beginner' ? 1.4 : 1.6;
                  const tdee = bmr * multiplier;
                  const adjust = goal.value === 'fat_loss' ? 0.8 : goal.value === 'muscle_gain' ? 1.1 : 1.0;
                  const calories = Math.round(tdee * adjust);
                  const protein = Math.round(weight * (goal.value === 'muscle_gain' ? 2.2 : goal.value === 'fat_loss' ? 2.0 : 2.0));
                  const fat = Math.round((calories * 0.25) / 9);
                  const carbs = Math.max(0, Math.round((calories - (protein * 4) - (fat * 9)) / 4));
                  updated.targetCalories = calories;
                  updated.targetProtein = protein;
                  updated.targetFat = fat;
                  updated.targetCarbs = carbs;
                  return updated;
                });
              }}
            >
              <Text style={[
                styles.goalPillText,
                config.goalType === goal.value && styles.goalPillTextSelected
              ]}>
                {goal.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Duration and Meals */}
      <View style={styles.inputRow}>
        <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
          <Text style={styles.inputLabel}>Duration (Days)</Text>
          <View style={styles.numberInput}>
            <TouchableOpacity
              style={styles.numberButton}
              onPress={() => setConfig(prev => ({ 
                ...prev, 
                durationDays: Math.max(1, prev.durationDays - 1) 
              }))}
            >
              <Ionicons name="remove" size={16} color={Theme.colors.text.primary} />
            </TouchableOpacity>
            <Text style={styles.numberValue}>{config.durationDays}</Text>
            <TouchableOpacity
              style={styles.numberButton}
              onPress={() => setConfig(prev => ({ 
                ...prev, 
                durationDays: Math.min(30, prev.durationDays + 1) 
              }))}
            >
              <Ionicons name="add" size={16} color={Theme.colors.text.primary} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
          <Text style={styles.inputLabel}>Meals per Day</Text>
          <View style={styles.numberInput}>
            <TouchableOpacity
              style={styles.numberButton}
              onPress={() => setConfig(prev => ({ 
                ...prev, 
                mealsPerDay: Math.max(2, prev.mealsPerDay - 1) 
              }))}
            >
              <Ionicons name="remove" size={16} color={Theme.colors.text.primary} />
            </TouchableOpacity>
            <Text style={styles.numberValue}>{config.mealsPerDay}</Text>
            <TouchableOpacity
              style={styles.numberButton}
              onPress={() => setConfig(prev => ({ 
                ...prev, 
                mealsPerDay: Math.min(6, prev.mealsPerDay + 1) 
              }))}
            >
              <Ionicons name="add" size={16} color={Theme.colors.text.primary} />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );

  const renderStep2 = () => (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>Nutrition Targets</Text>
      
      {/* Calories */}
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Daily Calories</Text>
        <HInput
          value={config.targetCalories.toString()}
          onChangeText={(text) => setConfig(prev => ({ 
            ...prev, 
            targetCalories: parseInt(text) || 2000 
          }))}
          keyboardType="numeric"
          placeholder="2000"
        />
      </View>

      {/* Macros */}
      <View style={styles.macroGrid}>
        <View style={styles.macroItem}>
          <Text style={styles.macroLabel}>Protein (g)</Text>
          <HInput
            value={config.targetProtein.toString()}
            onChangeText={(text) => setConfig(prev => ({ 
              ...prev, 
              targetProtein: parseInt(text) || 150 
            }))}
            keyboardType="numeric"
            placeholder="150"
          />
          <Text style={styles.macroPercent}>
            {config.targetCalories > 0 ? Math.round((config.targetProtein * 4 / config.targetCalories) * 100) : 0}%
          </Text>
        </View>

        <View style={styles.macroItem}>
          <Text style={styles.macroLabel}>Carbs (g)</Text>
          <HInput
            value={config.targetCarbs.toString()}
            onChangeText={(text) => setConfig(prev => ({ 
              ...prev, 
              targetCarbs: parseInt(text) || 200 
            }))}
            keyboardType="numeric"
            placeholder="200"
          />
          <Text style={styles.macroPercent}>
            {config.targetCalories > 0 ? Math.round((config.targetCarbs * 4 / config.targetCalories) * 100) : 0}%
          </Text>
        </View>

        <View style={styles.macroItem}>
          <Text style={styles.macroLabel}>Fat (g)</Text>
          <HInput
            value={config.targetFat.toString()}
            onChangeText={(text) => setConfig(prev => ({ 
              ...prev, 
              targetFat: parseInt(text) || 67 
            }))}
            keyboardType="numeric"
            placeholder="67"
          />
          <Text style={styles.macroPercent}>
            {config.targetCalories > 0 ? Math.round((config.targetFat * 9 / config.targetCalories) * 100) : 0}%
          </Text>
        </View>
      </View>
    </View>
  );

  const renderStep3 = () => (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>Preferences</Text>
      
      {/* Dietary Restrictions */}
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Dietary Restrictions</Text>
        <View style={styles.chipGrid}>
          {DIETARY_RESTRICTIONS.map((restriction) => (
            <HChip
              key={restriction}
              label={restriction}
              variant={
                (restriction === 'None' && config.dietaryRestrictions.length === 0) ||
                config.dietaryRestrictions.includes(restriction) ? "filled" : "outlined"
              }
              onPress={() => toggleDietaryRestriction(restriction)}
              style={styles.dietaryChip}
            />
          ))}
        </View>
      </View>

      {/* Meal Timing Strategy */}
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Meal Timing Strategy</Text>
        <View style={styles.timingGrid}>
          {MEAL_TIMING_STRATEGIES.map((strategy) => (
            <TouchableOpacity
              key={strategy.value}
              style={[
                styles.timingCard,
                config.mealTimingStrategy === strategy.value && styles.timingCardSelected
              ]}
              onPress={() => setConfig(prev => ({ ...prev, mealTimingStrategy: strategy.value as any }))}
            >
              <Text style={[
                styles.timingLabel,
                config.mealTimingStrategy === strategy.value && styles.timingLabelSelected
              ]}>
                {strategy.label}
              </Text>
              <Text style={[
                styles.timingDescription,
                config.mealTimingStrategy === strategy.value && styles.timingDescriptionSelected
              ]}>
                {strategy.description}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Training Days */}
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Training Days</Text>
        <View style={styles.dayGrid}>
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, index) => (
            <TouchableOpacity
              key={day}
              style={[
                styles.dayCard,
                config.trainingDays.includes(index + 1) && styles.dayCardSelected
              ]}
              onPress={() => toggleTrainingDay(index + 1)}
            >
              <Text style={[
                styles.dayLabel,
                config.trainingDays.includes(index + 1) && styles.dayLabelSelected
              ]}>
                {day}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </View>
  );

  const renderStep4 = () => (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>Review & Generate</Text>
      
      <HCard variant="outlined" style={styles.reviewCard}>
        <View style={styles.reviewHeader}>
          <Ionicons name="restaurant" size={24} color={Theme.colors.primary[500]} />
          <Text style={styles.reviewTitle}>{config.planName}</Text>
        </View>
        
        <View style={styles.reviewGrid}>
          <View style={styles.reviewItem}>
            <Text style={styles.reviewLabel}>Duration</Text>
            <Text style={styles.reviewValue}>{config.durationDays} days</Text>
          </View>
          <View style={styles.reviewItem}>
            <Text style={styles.reviewLabel}>Meals/Day</Text>
            <Text style={styles.reviewValue}>{config.mealsPerDay}</Text>
          </View>
          <View style={styles.reviewItem}>
            <Text style={styles.reviewLabel}>Calories</Text>
            <Text style={styles.reviewValue}>{config.targetCalories}</Text>
          </View>
          <View style={styles.reviewItem}>
            <Text style={styles.reviewLabel}>Goal</Text>
            <Text style={styles.reviewValue}>
              {GOAL_TYPES.find(g => g.value === config.goalType)?.label}
            </Text>
          </View>
        </View>

        {config.dietaryRestrictions.length > 0 && (
          <View style={styles.reviewRestrictions}>
            <Text style={styles.reviewLabel}>Dietary Restrictions:</Text>
            <Text style={styles.reviewValue}>{config.dietaryRestrictions.join(', ')}</Text>
          </View>
        )}

        <View style={styles.reviewRestrictions}>
          <Text style={styles.reviewLabel}>Training Days:</Text>
          <Text style={styles.reviewValue}>
            {config.trainingDays.map(d => ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][d-1]).join(', ')}
          </Text>
        </View>
      </HCard>

      <View style={styles.generateSection}>
        <HButton
          title={loading ? "Generating..." : "Generate Meal Plan"}
          onPress={generateMealPlanAction}
          variant="primary"
          disabled={loading || !config.planName.trim()}
          style={styles.generateButton}
          leftIcon={loading ? 
            <ActivityIndicator color="white" size="small" /> : 
            <Ionicons name="sparkles" size={20} color="white" />
          }
        />
        
        <Text style={styles.generateNote}>
          This will create a personalized meal plan using AI based on your preferences and goals.
        </Text>
      </View>
    </View>
  );

  const renderCurrentStep = () => {
    switch (step) {
      case 1: return renderStep1();
      case 2: return renderStep2();
      case 3: return renderStep3();
      case 4: return renderStep4();
      default: return renderStep1();
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen">
      <LinearGradient colors={Theme.colors.gradients.primary as any} style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color="white" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Create Meal Plan</Text>
            <View style={{ width: 24 }} />
          </View>

          {renderStepIndicator()}

          <KeyboardAvoidingView 
            style={styles.content}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          >
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: Theme.spacing.xl }}>
              <HCard variant="elevated" style={styles.card}>
                {renderCurrentStep()}
              </HCard>
            </ScrollView>

            {/* Navigation */}
            <View style={styles.navigation}>
              <HButton
                title="Back"
                variant="secondary"
                onPress={() => setStep(Math.max(1, step - 1))}
                disabled={step === 1}
                style={styles.navButton}
              />
              
              {step < 4 ? (
                <HButton
                  title="Next"
                  variant="primary"
                  onPress={() => setStep(Math.min(4, step + 1))}
                  disabled={step === 1 && !config.planName.trim()}
                  style={styles.navButton}
                />
              ) : null}
            </View>
          </KeyboardAvoidingView>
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
    paddingHorizontal: Theme.spacing.lg,
    paddingVertical: Theme.spacing.md,
  },
  headerTitle: {
    ...Theme.typography.heading.h5,
    color: 'white',
    fontWeight: 'bold',
  },
  stepIndicator: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: Theme.spacing.lg,
    paddingVertical: Theme.spacing.md,
  },
  stepItem: {
    alignItems: 'center',
    flex: 1,
  },
  stepCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Theme.spacing.xs,
  },
  stepCircleActive: {
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  stepCircleCompleted: {
    backgroundColor: Theme.colors.accent.success,
  },
  stepNumber: {
    ...Theme.typography.caption.medium,
    color: 'rgba(255,255,255,0.7)',
    fontWeight: '600',
  },
  stepNumberActive: {
    color: 'white',
  },
  stepLabel: {
    ...Theme.typography.caption.small,
    color: 'rgba(255,255,255,0.7)',
    textAlign: 'center',
  },
  stepLabelActive: {
    color: 'white',
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  card: {
    marginHorizontal: Theme.spacing.lg,
    marginTop: Theme.spacing.lg,
    marginBottom: Theme.spacing.xxl,
    backgroundColor: 'rgba(255,255,255,0.95)',
  },
  stepContent: {
    padding: Theme.spacing.lg,
  },
  stepTitle: {
    ...Theme.typography.heading.h5,
    color: Theme.colors.text.primary,
    fontWeight: 'bold',
    marginBottom: Theme.spacing.xl,
  },
  inputGroup: {
    marginBottom: Theme.spacing.lg,
  },
  inputRow: {
    flexDirection: 'row',
    marginBottom: Theme.spacing.lg,
  },
  inputLabel: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.primary,
    fontWeight: '600',
    marginBottom: Theme.spacing.sm,
  },
  goalGrid: {
    flexDirection: 'row',
    gap: Theme.spacing.sm,
  },
  goalPill: {
    flex: 1,
    paddingVertical: Theme.spacing.md,
    borderRadius: Theme.radius.xl,
    borderWidth: 2,
    borderColor: Theme.colors.neutral[200],
    backgroundColor: Theme.colors.background.primary,
    alignItems: 'center',
  },
  goalPillSelected: {
    borderColor: Theme.colors.primary[500],
    backgroundColor: Theme.colors.primary[500],
  },
  goalPillText: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.primary,
    fontWeight: '700',
  },
  goalPillTextSelected: {
    color: 'white',
  },
  numberInput: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Theme.colors.neutral[200],
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.background.primary,
  },
  numberButton: {
    padding: Theme.spacing.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  numberValue: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.primary,
    fontWeight: '600',
    minWidth: 40,
    textAlign: 'center',
  },
  macroGrid: {
    flexDirection: 'row',
    gap: Theme.spacing.md,
    flexWrap: 'wrap',
  },
  macroItem: {
    flex: 1,
    minWidth: '46%',
  },
  macroLabel: {
    ...Theme.typography.caption.medium,
    color: Theme.colors.text.secondary,
    fontWeight: '600',
    marginBottom: Theme.spacing.xs,
  },
  macroPercent: {
    ...Theme.typography.caption.small,
    color: Theme.colors.primary[500],
    fontWeight: '600',
    marginTop: Theme.spacing.xs,
    textAlign: 'center',
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Theme.spacing.sm,
  },
  dietaryChip: {
    marginBottom: Theme.spacing.xs,
  },
  timingGrid: {
    gap: Theme.spacing.md,
  },
  timingCard: {
    padding: Theme.spacing.lg,
    borderRadius: Theme.radius.md,
    borderWidth: 1,
    borderColor: Theme.colors.neutral[200],
    backgroundColor: Theme.colors.background.primary,
  },
  timingCardSelected: {
    borderColor: Theme.colors.primary[500],
    backgroundColor: Theme.colors.primary[50],
  },
  timingLabel: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.primary,
    fontWeight: '600',
    marginBottom: Theme.spacing.xs,
  },
  timingLabelSelected: {
    color: Theme.colors.primary[500],
  },
  timingDescription: {
    ...Theme.typography.caption.medium,
    color: Theme.colors.text.secondary,
  },
  timingDescriptionSelected: {
    color: Theme.colors.primary[400],
  },
  dayGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Theme.spacing.sm,
  },
  dayCard: {
    flexBasis: '13%',
    flexGrow: 1,
    paddingVertical: Theme.spacing.md,
    borderRadius: Theme.radius.md,
    borderWidth: 1,
    borderColor: Theme.colors.neutral[200],
    alignItems: 'center',
    backgroundColor: Theme.colors.background.primary,
  },
  dayCardSelected: {
    borderColor: Theme.colors.primary[500],
    backgroundColor: Theme.colors.primary[500],
  },
  dayLabel: {
    ...Theme.typography.caption.medium,
    color: Theme.colors.text.primary,
    fontWeight: '600',
  },
  dayLabelSelected: {
    color: 'white',
  },
  reviewCard: {
    padding: Theme.spacing.lg,
    marginBottom: Theme.spacing.xl,
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Theme.spacing.lg,
  },
  reviewTitle: {
    ...Theme.typography.heading.h6,
    color: Theme.colors.text.primary,
    fontWeight: 'bold',
    marginLeft: Theme.spacing.md,
  },
  reviewGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Theme.spacing.md,
    marginBottom: Theme.spacing.md,
  },
  reviewItem: {
    flex: 1,
    minWidth: '45%',
  },
  reviewLabel: {
    ...Theme.typography.caption.medium,
    color: Theme.colors.text.secondary,
    fontWeight: '600',
  },
  reviewValue: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.primary,
    fontWeight: '600',
    marginTop: Theme.spacing.xxs,
  },
  reviewRestrictions: {
    marginTop: Theme.spacing.md,
    paddingTop: Theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.neutral[100],
  },
  generateSection: {
    alignItems: 'center',
  },
  generateButton: {
    minWidth: 200,
    marginBottom: Theme.spacing.md,
  },
  generateNote: {
    ...Theme.typography.caption.medium,
    color: Theme.colors.text.secondary,
    textAlign: 'center',
    maxWidth: 280,
  },
  navigation: {
    flexDirection: 'row',
    paddingHorizontal: Theme.spacing.lg,
    paddingVertical: Theme.spacing.md,
    gap: Theme.spacing.md,
    backgroundColor: 'rgba(255,255,255,0.95)',
  },
  navButton: {
    flex: 1,
  },
});
