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
  Animated,
  Dimensions,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Slider from '@react-native-community/slider';
import { HerculixColors, HerculixGradients } from '../../theme/colors';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../config/supabase';
import { generateMealPlan as generateMealPlanFromLib } from '../../lib/nutrition/mealPlanGeneratorClient';
import { convertMealsToCalendarEvents } from '../../lib/nutrition/mealPlanIntegration';

const { width, height } = Dimensions.get('window');

interface ModernMealPlanGeneratorProps {
  visible: boolean;
  onClose: () => void;
  onPlanGenerated?: (plan: any) => void;
}

interface PlanConfig {
  planName: string;
  durationDays: number;
  dailyCalorieTarget: number;
  proteinPerKg: number;
  carbRatio: number;
  fatRatio: number;
  goalType: 'cutting' | 'bulking' | 'maintaining' | 'recomp';
  dietaryRestrictions: string[];
  trainingDays: number[];
  useAIGeneration: boolean;
  targetWeight: number;
  currentWeight: number;
  activityLevel: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
  mealsPerDay: number;
}

const GOAL_TYPES = [
  { 
    id: 'cutting', 
    label: 'Cutting', 
    subtitle: 'Lose fat while preserving muscle',
    icon: 'trending-down', 
    color: HerculixColors.accent.amber,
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
    color: HerculixColors.accent.emerald,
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
    color: HerculixColors.primary.ocean,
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
    color: HerculixColors.accent.purple,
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

export default function ModernMealPlanGenerator({ 
  visible, 
  onClose, 
  onPlanGenerated 
}: ModernMealPlanGeneratorProps) {
  
  const { user } = useAuth();
  const [currentStep, setCurrentStep] = useState<'config' | 'preview' | 'generating' | 'success'>('config');
  const [loading, setLoading] = useState(false);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [slideAnim] = useState(new Animated.Value(0));
  const [generatedPlan, setGeneratedPlan] = useState<any>(null);
  
  const [config, setConfig] = useState<PlanConfig>({
    planName: '',
    durationDays: 7,
    dailyCalorieTarget: 2500,
    proteinPerKg: 2.2,
    carbRatio: 0.45,
    fatRatio: 0.25,
    goalType: 'maintaining',
    dietaryRestrictions: [],
    trainingDays: [1, 3, 5],
    useAIGeneration: true,
    targetWeight: 80,
    currentWeight: 80,
    activityLevel: 'moderate',
    mealsPerDay: 4
  });

  useEffect(() => {
    if (visible && user) {
      loadUserData();
      animateSlide();
    }
  }, [visible, user]);

  useEffect(() => {
    if (currentStep === 'generating') {
      generateMealPlan();
    }
  }, [currentStep]);

  const animateSlide = () => {
    Animated.spring(slideAnim, {
      toValue: 1,
      useNativeDriver: true,
      tension: 50,
      friction: 8,
    }).start();
  };

  const loadUserData = async () => {
    if (!user) return;

    try {
      console.log('🔍 Loading user data for user ID:', user.id);
      
      // Load user profile from the 'user' table
      const { data: userData, error: userError } = await supabase
        .from('user')
        .select('height_cm, weight_kg, gender, fitness_goal, fitness_level, training_frequency_per_week, date_of_birth')
        .eq('user_id', user.id)
        .single();

      if (userError) {
        console.error('❌ Error loading user data:', userError);
        return;
      }

      console.log('✅ User data loaded:', userData);

      if (userData) {
        // Calculate age from date_of_birth
        const age = userData.date_of_birth 
          ? new Date().getFullYear() - new Date(userData.date_of_birth).getFullYear()
          : 25;

        const userProfile = {
          height_cm: userData.height_cm || 175,
          weight_kg: userData.weight_kg || 70,
          age,
          gender: userData.gender || 'male',
          fitness_level: userData.fitness_level || 'intermediate',
          fitness_goal: userData.fitness_goal || 'increase_muscle_mass',
        };

        setUserProfile(userProfile);
        
        // Calculate BMR and TDEE
        const bmr = calculateBMR(userProfile.weight_kg, userProfile.height_cm, userProfile.age, userProfile.gender);
        const tdee = bmr * ACTIVITY_LEVELS.find(a => a.id === config.activityLevel)?.multiplier || 1.55;
        
        console.log('📊 Calculated BMR:', bmr, 'TDEE:', tdee);
        
        setConfig(prev => ({
          ...prev,
          currentWeight: userProfile.weight_kg || 80,
          dailyCalorieTarget: Math.round(tdee)
        }));
      }

      // Load nutrition goals
      const { data: nutritionGoals, error: goalsError } = await supabase
        .from('nutrition_goals')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (nutritionGoals) {
        console.log('✅ Nutrition goals loaded:', nutritionGoals);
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
      } else {
        console.log('ℹ️ No nutrition goals found, using defaults');
      }
    } catch (error) {
      console.error('❌ Error loading user data:', error);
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

  const generateMealPlan = async () => {
    if (!userProfile) {
      console.error('❌ No user profile available for meal plan generation');
      Alert.alert('Error', 'User profile not found. Please try again.');
      return;
    }

    console.log('🚀 Starting AI-powered meal plan generation...');
    console.log('👤 User profile:', userProfile);
    console.log('⚙️ Current config:', config);
    
    setLoading(true);
    setCurrentStep('generating');

    try {
      // Calculate macros
      const proteinGrams = Math.round(userProfile.weight_kg * config.proteinPerKg);
      const proteinCalories = proteinGrams * 4;
      const fatCalories = Math.round(config.dailyCalorieTarget * config.fatRatio);
      const fatGrams = Math.round(fatCalories / 9);
      const carbCalories = config.dailyCalorieTarget - proteinCalories - fatCalories;
      const carbGrams = Math.round(carbCalories / 4);

      console.log('📊 Calculated macros:', {
        protein: proteinGrams,
        carbs: carbGrams,
        fat: fatGrams,
        calories: config.dailyCalorieTarget
      });

      // Map frontend goal types to backend goal types
      const goalTypeMap = {
        'cutting': 'fat_loss',
        'bulking': 'muscle_gain', 
        'maintaining': 'maintenance'
      };
      
      const mappedGoalType = goalTypeMap[config.goalType as keyof typeof goalTypeMap] || 'maintenance';

      // Create meal plan config for the library function
      const mealPlanConfig = {
        durationDays: config.durationDays,
        mealsPerDay: config.mealsPerDay,
        targetCalories: config.dailyCalorieTarget,
        targetProtein: proteinGrams,
        targetCarbs: carbGrams,
        targetFat: fatGrams,
        dietaryRestrictions: config.dietaryRestrictions,
        goalType: mappedGoalType,
        planName: config.planName || 'Personalized Meal Plan',
        mealTimingStrategy: 'late_training' as any,
        trainingDays: config.trainingDays,
        userStats: {
          weight_kg: userProfile.weight_kg,
          height_cm: userProfile.height_cm,
          age: userProfile.age,
          gender: userProfile.gender,
          fitness_level: userProfile.fitness_level || 'intermediate'
        }
      };

      console.log('📊 Meal plan config:', mealPlanConfig);
      
      // Call the edge function for meal plan generation
      console.log('🚀 Now calling edge function for meal generation...');
      const generatedPlan = await generateMealPlanFromLib(mealPlanConfig);
      
      console.log('✅ AI-powered meal plan generated successfully!');
      console.log('📋 Generated plan structure:', {
        planId: generatedPlan?.plan_id,
        days: generatedPlan?.days?.length || 0,
        totalMeals: generatedPlan?.days?.reduce((acc: number, day: any) => acc + (day.meals?.length || 0), 0) || 0
      });
      console.log('📊 Full generated plan object:', JSON.stringify(generatedPlan, null, 2));

      // The edge function already saves to database, no need to save again
      
      setGeneratedPlan(generatedPlan);
      console.log('🎯 Setting current step to success...');
      setCurrentStep('success');
      
    } catch (error) {
      console.error('❌ Error generating meal plan:', error);
      console.error('❌ Error details:', {
        message: error.message,
        stack: error.stack,
        name: error.name
      });
      Alert.alert('Error', 'Failed to generate meal plan. Please try again.');
      setCurrentStep('config');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAndClose = () => {
    if (generatedPlan) {
      onPlanGenerated?.(generatedPlan);
    }
    onClose();
  };

  const renderConfigStep = () => (
    <Animated.View 
      style={[
        styles.stepContainer, 
        { 
          transform: [{ 
            translateY: slideAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [50, 0]
            })
          }],
          opacity: slideAnim
        }
      ]}
    >
      <LinearGradient
        colors={['#1e3c72', '#2a5298', '#1e3c72']}
        style={styles.headerGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <Text style={styles.pageTitle}>🎯 Create Your Perfect Plan</Text>
        <Text style={styles.subtitle}>Science-backed nutrition tailored to your goals</Text>
      </LinearGradient>

      <ScrollView style={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        {/* Plan Name */}
        <View style={styles.inputSection}>
          <Text style={styles.sectionTitle}>Plan Name</Text>
          <TextInput
            style={styles.textInput}
            placeholder="My Transformation Plan"
            placeholderTextColor={HerculixColors.secondary.silver}
            value={config.planName}
            onChangeText={(text) => setConfig(prev => ({ ...prev, planName: text }))}
          />
        </View>

        {/* Goal Type Selection */}
        <View style={styles.inputSection}>
          <Text style={styles.sectionTitle}>Fitness Goal</Text>
          <Text style={styles.sectionSubtitle}>Choose your primary objective</Text>
          
          <View style={styles.goalGrid}>
            {GOAL_TYPES.map((goal) => (
              <TouchableOpacity
                key={goal.id}
                style={[
                  styles.goalCard,
                  config.goalType === goal.id && styles.goalCardSelected
                ]}
                onPress={() => handleGoalTypeChange(goal.id)}
              >
                <LinearGradient
                  colors={config.goalType === goal.id 
                    ? [goal.color, `${goal.color}80`] 
                    : [HerculixColors.dark.cardBackground, HerculixColors.dark.cardBorder]
                  }
                  style={styles.goalCardGradient}
                >
                  <Ionicons 
                    name={goal.icon as any} 
                    size={24} 
                    color={config.goalType === goal.id ? HerculixColors.light.snow : HerculixColors.secondary.silver} 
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
                </LinearGradient>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Calorie Target */}
        <View style={styles.inputSection}>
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
            minimumTrackTintColor={HerculixColors.accent.emerald}
            maximumTrackTintColor={HerculixColors.secondary.silver}
          />
          
          <View style={styles.calorieLabels}>
            <Text style={styles.calorieLabel}>1,200</Text>
            <Text style={styles.calorieLabel}>10,500</Text>
          </View>
        </View>

        {/* Duration */}
        <View style={styles.inputSection}>
          <Text style={styles.sectionTitle}>Plan Duration</Text>
          <Text style={styles.sectionSubtitle}>How many days should this plan run?</Text>
          
          <View style={styles.durationContainer}>
            {[3, 7, 14, 21, 30].map(days => (
              <TouchableOpacity
                key={days}
                style={[
                  styles.durationButton,
                  config.durationDays === days && styles.durationButtonSelected
                ]}
                onPress={() => setConfig(prev => ({ ...prev, durationDays: days }))}
              >
                <Text style={[
                  styles.durationButtonText,
                  config.durationDays === days && styles.durationButtonTextSelected
                ]}>
                  {days}d
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </ScrollView>

      <TouchableOpacity
        style={styles.continueButton}
        onPress={() => setCurrentStep('preview')}
      >
        <LinearGradient
          colors={HerculixGradients.primary}
          style={styles.continueButtonGradient}
        >
          <Text style={styles.continueButtonText}>Preview Plan</Text>
          <Ionicons name="arrow-forward" size={20} color={HerculixColors.light.snow} />
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
  );

  const renderPreviewStep = () => {
    const proteinGrams = Math.round(config.currentWeight * config.proteinPerKg);
    const proteinCalories = proteinGrams * 4;
    const fatCalories = Math.round(config.dailyCalorieTarget * config.fatRatio);
    const fatGrams = Math.round(fatCalories / 9);
    const carbCalories = config.dailyCalorieTarget - proteinCalories - fatCalories;
    const carbGrams = Math.round(carbCalories / 4);

    return (
      <Animated.View style={[styles.stepContainer, { opacity: slideAnim }]}>
        <LinearGradient
          colors={['#1e3c72', '#2a5298', '#1e3c72']}
          style={styles.headerGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <TouchableOpacity style={styles.backButton} onPress={() => setCurrentStep('config')}>
            <Ionicons name="arrow-back" size={24} color={HerculixColors.light.snow} />
          </TouchableOpacity>
          <Text style={styles.pageTitle}>📊 Plan Preview</Text>
          <Text style={styles.subtitle}>Review your meal plan configuration</Text>
        </LinearGradient>

        <ScrollView style={styles.scrollContainer} showsVerticalScrollIndicator={false}>
          {/* Plan Summary */}
          <View style={styles.planSummaryContainer}>
            <Text style={styles.planSummaryTitle}>{config.planName || 'My Meal Plan'}</Text>
            <Text style={styles.planSummarySubtitle}>
              {config.durationDays} days • {config.goalType} goal • {config.mealsPerDay} meals/day
            </Text>
          </View>

          {/* Macro Summary */}
          <View style={styles.macroSummaryContainer}>
            <View style={styles.macroSummaryRow}>
              <View style={styles.macroSummaryItem}>
                <Text style={styles.macroSummaryLabel}>Protein</Text>
                <Text style={styles.macroSummaryValue}>{proteinGrams}g</Text>
                <Text style={styles.macroSummaryPercent}>{Math.round((proteinCalories / config.dailyCalorieTarget) * 100)}%</Text>
              </View>
              <View style={styles.macroSummaryItem}>
                <Text style={styles.macroSummaryLabel}>Carbs</Text>
                <Text style={styles.macroSummaryValue}>{carbGrams}g</Text>
                <Text style={styles.macroSummaryPercent}>{Math.round((carbCalories / config.dailyCalorieTarget) * 100)}%</Text>
              </View>
              <View style={styles.macroSummaryItem}>
                <Text style={styles.macroSummaryLabel}>Fat</Text>
                <Text style={styles.macroSummaryValue}>{fatGrams}g</Text>
                <Text style={styles.macroSummaryPercent}>{Math.round((fatCalories / config.dailyCalorieTarget) * 100)}%</Text>
              </View>
            </View>
          </View>

          {/* Plan Details */}
          <View style={styles.planDetailsContainer}>
            <Text style={styles.planDetailsTitle}>Plan Details</Text>
            
            <View style={styles.detailRow}>
              <Ionicons name="calendar" size={20} color={HerculixColors.accent.emerald} />
              <Text style={styles.detailLabel}>Duration:</Text>
              <Text style={styles.detailValue}>{config.durationDays} days</Text>
            </View>
            
            <View style={styles.detailRow}>
              <Ionicons name="restaurant" size={20} color={HerculixColors.accent.amber} />
              <Text style={styles.detailLabel}>Meals per day:</Text>
              <Text style={styles.detailValue}>{config.mealsPerDay}</Text>
            </View>
            
            <View style={styles.detailRow}>
              <Ionicons name="flame" size={20} color={HerculixColors.accent.emerald} />
              <Text style={styles.detailLabel}>Daily calories:</Text>
              <Text style={styles.detailValue}>{config.dailyCalorieTarget.toLocaleString()}</Text>
            </View>
            
            <View style={styles.detailRow}>
              <Ionicons name="fitness" size={20} color={HerculixColors.accent.purple} />
              <Text style={styles.detailLabel}>Goal type:</Text>
              <Text style={styles.detailValue}>{config.goalType}</Text>
            </View>
          </View>
        </ScrollView>

        <TouchableOpacity
          style={styles.continueButton}
          onPress={() => setCurrentStep('generating')}
        >
          <LinearGradient
            colors={HerculixGradients.primary}
            style={styles.continueButtonGradient}
          >
            <Text style={styles.continueButtonText}>Generate Plan</Text>
            <Ionicons name="flash" size={20} color={HerculixColors.light.snow} />
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  const renderGeneratingStep = () => (
    <View style={styles.generatingContainer}>
      <LinearGradient
        colors={HerculixGradients.primary}
        style={styles.generatingGradient}
      >
        <ActivityIndicator size="large" color={HerculixColors.light.snow} />
        <Text style={styles.generatingTitle}>🤖 AI Chef Working...</Text>
        <Text style={styles.generatingSubtitle}>
          Creating your personalized {config.durationDays}-day meal plan with {config.mealsPerDay} meals per day
        </Text>
        <Text style={styles.generatingDetails}>
          {config.dailyCalorieTarget} calories • {config.goalType} goal
        </Text>
        <Text style={styles.generatingStatus}>
          🔥 Calling OpenAI API for meal enrichment...
        </Text>
        
        {/* Debug info */}
        <View style={{ marginTop: 20, padding: 16, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 12 }}>
          <Text style={{ color: HerculixColors.light.snow, fontSize: 12, textAlign: 'center' }}>
            🔍 Debug Info:
          </Text>
          <Text style={{ color: HerculixColors.light.snow, fontSize: 10, textAlign: 'center', marginTop: 4 }}>
            OpenAI Key: {process.env.EXPO_PUBLIC_OPENAI_API_KEY ? '✅ Present' : '❌ Missing'}
          </Text>
          <Text style={{ color: HerculixColors.light.snow, fontSize: 10, textAlign: 'center' }}>
            User Profile: {userProfile ? '✅ Loaded' : '❌ Missing'}
          </Text>
          <Text style={{ color: HerculixColors.light.snow, fontSize: 10, textAlign: 'center' }}>
            Config: {config.dailyCalorieTarget > 0 ? '✅ Valid' : '❌ Invalid'}
          </Text>
        </View>
      </LinearGradient>
    </View>
  );

  const renderSuccessStep = () => (
    <View style={styles.successContainer}>
      <LinearGradient
        colors={HerculixGradients.primary}
        style={styles.successGradient}
      >
        <View style={styles.successIconContainer}>
          <Ionicons name="checkmark-circle" size={80} color={HerculixColors.accent.emerald} />
        </View>
        <Text style={styles.successTitle}>🎉 Plan Generated!</Text>
        <Text style={styles.successSubtitle}>
          Your {config.durationDays}-day meal plan has been created and saved to your account
        </Text>
        
        {generatedPlan && (
          <View style={styles.planSummary}>
            <Text style={styles.planSummaryTitle}>
              {config.planName || `${config.goalType} Meal Plan`}
            </Text>
            <Text style={styles.planSummaryDetails}>
              {generatedPlan.total_days} days • {generatedPlan.meals_per_day} meals/day • {generatedPlan.daily_totals.calories} calories
            </Text>
          </View>
        )}
        
        <TouchableOpacity
          style={styles.successButton}
          onPress={handleSaveAndClose}
        >
          <LinearGradient
            colors={[HerculixColors.accent.emerald, HerculixColors.accent.emerald + '80']}
            style={styles.successButtonGradient}
          >
            <Text style={styles.successButtonText}>View My Plan</Text>
            <Ionicons name="arrow-forward" size={20} color={HerculixColors.light.snow} />
          </LinearGradient>
        </TouchableOpacity>
      </LinearGradient>
    </View>
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.container}>
        <LinearGradient
          colors={['#0a0a0a', '#1a1a2e', '#16213e', '#0f0f23']}
          style={styles.backgroundGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          {currentStep === 'config' && renderConfigStep()}
          {currentStep === 'preview' && renderPreviewStep()}
          {currentStep === 'generating' && renderGeneratingStep()}
          {currentStep === 'success' && renderSuccessStep()}
          
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Ionicons name="close" size={24} color={HerculixColors.light.snow} />
          </TouchableOpacity>
        </LinearGradient>
      </SafeAreaView>
    </Modal>
  );
} 

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  backgroundGradient: {
    flex: 1,
  },
  stepContainer: {
    flex: 1,
  },
  headerGradient: {
    paddingTop: 40,
    paddingBottom: 40,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 24,
  },
  pageTitle: {
    fontSize: 32,
    fontWeight: '900',
    color: HerculixColors.light.snow,
    marginBottom: 12,
    textAlign: 'center',
    letterSpacing: -0.5,
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  subtitle: {
    fontSize: 18,
    color: HerculixColors.light.snow,
    opacity: 0.9,
    textAlign: 'center',
    marginBottom: 16,
    fontWeight: '500',
    letterSpacing: 0.2,
  },
  backButton: {
    position: 'absolute',
    left: 24,
    top: 45,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    backdropFilter: 'blur(20px)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
  },
  scrollContainer: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 8,
  },
  inputSection: {
    marginBottom: 36,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: HerculixColors.light.snow,
    marginBottom: 12,
    letterSpacing: -0.3,
  },
  sectionSubtitle: {
    fontSize: 16,
    color: HerculixColors.secondary.silver,
    marginBottom: 24,
    lineHeight: 24,
    opacity: 0.8,
    fontWeight: '500',
  },
  textInput: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 16,
    padding: 20,
    fontSize: 18,
    color: HerculixColors.light.snow,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.1)',
    backdropFilter: 'blur(20px)',
    fontWeight: '600',
  },
  goalGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 16,
  },
  goalCard: {
    width: (width - 72) / 2,
    marginBottom: 20,
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 12,
  },
  goalCardSelected: {
    transform: [{ scale: 1.05 }],
    shadowColor: HerculixColors.accent.emerald,
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 16,
  },
  goalCardGradient: {
    padding: 24,
    alignItems: 'center',
    minHeight: 140,
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  goalLabel: {
    fontSize: 18,
    fontWeight: '700',
    color: HerculixColors.secondary.silver,
    marginTop: 16,
    marginBottom: 8,
    letterSpacing: -0.2,
  },
  goalLabelSelected: {
    color: HerculixColors.light.snow,
    fontWeight: '800',
  },
  goalSubtitle: {
    fontSize: 13,
    color: HerculixColors.secondary.silver,
    textAlign: 'center',
    opacity: 0.7,
    lineHeight: 18,
    fontWeight: '500',
  },
  goalSubtitleSelected: {
    color: HerculixColors.light.snow,
    opacity: 0.95,
    fontWeight: '600',
  },
  calorieContainer: {
    alignItems: 'center',
    marginBottom: 32,
    backgroundColor: 'rgba(0,255,150,0.08)',
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(0,255,150,0.2)',
  },
  calorieValue: {
    fontSize: 56,
    fontWeight: '900',
    color: HerculixColors.accent.emerald,
    letterSpacing: -2,
    textShadowColor: 'rgba(0,255,150,0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  calorieUnit: {
    fontSize: 18,
    color: HerculixColors.accent.emerald,
    marginTop: -4,
    fontWeight: '600',
    opacity: 0.8,
    letterSpacing: 1,
  },
  slider: {
    width: '100%',
    height: 48,
    marginVertical: 8,
  },
  calorieLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  calorieLabel: {
    fontSize: 12,
    color: HerculixColors.secondary.silver,
  },
  durationContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  durationButton: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.1)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    minHeight: 64,
    justifyContent: 'center',
  },
  durationButtonSelected: {
    backgroundColor: HerculixColors.accent.emerald,
    borderColor: HerculixColors.accent.emerald,
    shadowColor: HerculixColors.accent.emerald,
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
    transform: [{ scale: 1.02 }],
  },
  durationButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: HerculixColors.secondary.silver,
    letterSpacing: -0.2,
  },
  durationButtonTextSelected: {
    color: HerculixColors.light.snow,
    fontWeight: '800',
  },
  continueButton: {
    margin: 24,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: HerculixColors.accent.emerald,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 12,
  },
  continueButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    minHeight: 64,
  },
  continueButtonText: {
    fontSize: 20,
    fontWeight: '800',
    color: HerculixColors.light.snow,
    marginRight: 16,
    letterSpacing: -0.2,
  },
  planSummaryContainer: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 20,
    padding: 24,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  planSummaryTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: HerculixColors.light.snow,
    marginBottom: 8,
    textAlign: 'center',
  },
  planSummarySubtitle: {
    fontSize: 16,
    color: HerculixColors.secondary.silver,
    textAlign: 'center',
    opacity: 0.8,
  },
  macroSummaryContainer: {
    backgroundColor: HerculixColors.dark.cardBackground,
    borderRadius: 16,
    padding: 20,
    marginBottom: 30,
    borderWidth: 1,
    borderColor: HerculixColors.opacity.white10,
  },
  macroSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  macroSummaryItem: {
    alignItems: 'center',
  },
  macroSummaryLabel: {
    fontSize: 14,
    color: HerculixColors.secondary.silver,
    marginBottom: 8,
  },
  macroSummaryValue: {
    fontSize: 24,
    fontWeight: '700',
    color: HerculixColors.light.snow,
    marginBottom: 4,
  },
  macroSummaryPercent: {
    fontSize: 12,
    color: HerculixColors.accent.emerald,
    fontWeight: '600',
  },
  planDetailsContainer: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  planDetailsTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: HerculixColors.light.snow,
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  detailLabel: {
    fontSize: 16,
    color: HerculixColors.secondary.silver,
    marginLeft: 12,
    flex: 1,
  },
  detailValue: {
    fontSize: 16,
    fontWeight: '600',
    color: HerculixColors.light.snow,
  },
  generatingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  generatingGradient: {
    borderRadius: 20,
    padding: 40,
    alignItems: 'center',
    width: '100%',
  },
  generatingTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: HerculixColors.light.snow,
    marginTop: 20,
    marginBottom: 12,
    textAlign: 'center',
  },
  generatingSubtitle: {
    fontSize: 16,
    color: HerculixColors.light.snow,
    opacity: 0.8,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 8,
  },
  generatingDetails: {
    fontSize: 14,
    color: HerculixColors.light.snow,
    opacity: 0.6,
    textAlign: 'center',
  },
  generatingStatus: {
    fontSize: 14,
    color: HerculixColors.accent.emerald,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 16,
    opacity: 0.9,
  },
  successContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  successGradient: {
    borderRadius: 20,
    padding: 40,
    alignItems: 'center',
    width: '100%',
  },
  successIconContainer: {
    marginBottom: 20,
  },
  successTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: HerculixColors.light.snow,
    marginBottom: 12,
    textAlign: 'center',
  },
  successSubtitle: {
    fontSize: 16,
    color: HerculixColors.light.snow,
    opacity: 0.8,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  planSummary: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 16,
    padding: 20,
    marginBottom: 32,
    width: '100%',
  },
  planSummaryDetails: {
    fontSize: 14,
    color: HerculixColors.secondary.silver,
    textAlign: 'center',
    marginTop: 8,
  },
  successButton: {
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: HerculixColors.accent.emerald,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 12,
  },
  successButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    minHeight: 64,
  },
  successButtonText: {
    fontSize: 20,
    fontWeight: '800',
    color: HerculixColors.light.snow,
    marginRight: 16,
    letterSpacing: -0.2,
  },
  closeButton: {
    position: 'absolute',
    top: 64,
    right: 24,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(0,0,0,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    backdropFilter: 'blur(20px)',
  },
}); 