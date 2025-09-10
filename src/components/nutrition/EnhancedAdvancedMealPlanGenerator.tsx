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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Slider from '@react-native-community/slider';
import { HerculixColors, HerculixGradients } from '../../theme/colors';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../config/supabase';
import { generateMealPlan as generateMealPlanFromLib } from '../../lib/nutrition/mealPlanGeneratorClient';

const { width, height } = Dimensions.get('window');

interface EnhancedMealPlanGeneratorProps {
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
  mealSlots: MealSlot[];
  useAIGeneration: boolean;
  targetWeight: number;
  currentWeight: number;
  activityLevel: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
  autoCalculateMeals: boolean;
  mealsPerDay: number;
}

interface MealSlot {
  id: string;
  name: string;
  time: string;
  type: 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'pre_workout' | 'post_workout';
  targetCalories: number;
  proteinRatio: number;
  carbRatio: number;
  fatRatio: number;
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

export default function EnhancedAdvancedMealPlanGenerator({ 
  visible, 
  onClose, 
  onPlanGenerated 
}: EnhancedMealPlanGeneratorProps) {
  
  const { user } = useAuth();
  const [currentStep, setCurrentStep] = useState<'config' | 'macros' | 'generating' | 'review'>('config');
  const [loading, setLoading] = useState(false);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [slideAnim] = useState(new Animated.Value(0));
  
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
    mealSlots: [],
    useAIGeneration: true,
    targetWeight: 80,
    currentWeight: 80,
    activityLevel: 'moderate',
    autoCalculateMeals: true,
    mealsPerDay: 4
  });

  useEffect(() => {
    if (visible && user) {
      loadUserData();
      animateSlide();
      
      // Debug: Check environment variables
      console.log('🔍 Environment check:');
      console.log('🔑 OpenAI API Key exists:', !!process.env.EXPO_PUBLIC_OPENAI_API_KEY);
      console.log('🔑 API Key length:', process.env.EXPO_PUBLIC_OPENAI_API_KEY?.length || 0);
      console.log('🔑 API Key preview:', process.env.EXPO_PUBLIC_OPENAI_API_KEY?.substring(0, 10) + '...');
    }
  }, [visible, user]);

  useEffect(() => {
    if (config.autoCalculateMeals) {
      calculateOptimalMeals();
    }
  }, [config.dailyCalorieTarget, config.autoCalculateMeals]);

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
      
      // Load user profile from the 'user' table (not 'user_profiles')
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

  const calculateOptimalMeals = () => {
    // 1 meal per 1500 calories, min 3, max 7
    const optimalMeals = Math.min(7, Math.max(3, Math.ceil(config.dailyCalorieTarget / 1500)));
    
    setConfig(prev => ({
      ...prev,
      mealsPerDay: optimalMeals
    }));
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

  const generateMealSlots = () => {
    const slots: MealSlot[] = [];
    const caloriesPerMeal = Math.round(config.dailyCalorieTarget / config.mealsPerDay);
    
    const mealTypes = ['breakfast', 'snack', 'lunch', 'snack', 'dinner', 'snack', 'pre_workout'];
    const mealTimes = ['07:00', '09:30', '12:00', '15:00', '18:00', '20:30', '16:30'];
    
    for (let i = 0; i < config.mealsPerDay; i++) {
      const isMainMeal = i === 0 || i === Math.floor(config.mealsPerDay / 2) || i === config.mealsPerDay - 1;
      const calories = isMainMeal ? caloriesPerMeal * 1.2 : caloriesPerMeal * 0.8;
      
      slots.push({
        id: `meal_${i + 1}`,
        name: mealTypes[i] || 'snack',
        time: mealTimes[i] || '12:00',
        type: (mealTypes[i] as any) || 'snack',
        targetCalories: Math.round(calories),
        proteinRatio: config.goalType === 'cutting' ? 0.35 : 0.30,
        carbRatio: config.carbRatio,
        fatRatio: config.fatRatio
      });
    }
    
    setConfig(prev => ({ ...prev, mealSlots: slots }));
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
      // Generate meal slots if not already done
      if (config.mealSlots.length === 0) {
        console.log('🍽️ Generating meal slots...');
        generateMealSlots();
      }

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

      // Create meal plan config for the library function
      const mealPlanConfig = {
        durationDays: config.durationDays,
        mealsPerDay: config.mealsPerDay,
        targetCalories: config.dailyCalorieTarget,
        targetProtein: proteinGrams,
        targetCarbs: carbGrams,
        targetFat: fatGrams,
        dietaryRestrictions: config.dietaryRestrictions,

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
      console.log('🔑 OpenAI API Key available:', !!process.env.EXPO_PUBLIC_OPENAI_API_KEY);
      console.log('🔑 API Key length:', process.env.EXPO_PUBLIC_OPENAI_API_KEY?.length || 0);
      
      // Show loading state for AI generation
      setLoading(true);
      
      console.log('🤖 Calling edge function for AI-powered meal plan generation...');
      
      // Add goal type and plan name to config
      const fullConfig = {
        ...mealPlanConfig,
        goalType: config.goalType as 'muscle_gain' | 'fat_loss' | 'maintenance',
        planName: config.planName || 'AI Generated Meal Plan'
      };
      
      // Call the edge function for meal plan generation
      const generatedPlan = await generateMealPlanFromLib(fullConfig);
      
      console.log('✅ AI-powered meal plan generated successfully!');
      console.log('📋 Generated plan structure:', {
        planId: generatedPlan?.plan_id,
        days: generatedPlan?.days?.length || 0,
        totalMeals: generatedPlan?.days?.reduce((acc: number, day: any) => acc + (day.meals?.length || 0), 0) || 0
      });
      
      // Call the callback with the generated plan
      onPlanGenerated?.(generatedPlan);
      
      // Close the modal
      onClose();
      
    } catch (error) {
      console.error('❌ Error generating meal plan:', error);
      console.error('❌ Error details:', {
        message: error.message,
        stack: error.stack,
        name: error.name
      });
      Alert.alert('Error', 'Failed to generate meal plan. Please try again.');
    } finally {
      setLoading(false);
    }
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
            {GOAL_TYPES.map((goal, index) => (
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
          <Text style={styles.sectionSubtitle}>
            {config.autoCalculateMeals ? 'Auto-calculated based on your goal' : 'Set your target calories (1200-10500)'}
          </Text>
          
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
            maximumTrackTintColor={HerculixColors.dark.cardBorder}
            thumbStyle={styles.sliderThumb}
          />
          
          <View style={styles.calorieLabels}>
            <Text style={styles.calorieLabel}>1,200</Text>
            <Text style={styles.calorieLabel}>10,500</Text>
          </View>
        </View>

        {/* Meals Per Day */}
        <View style={styles.inputSection}>
          <Text style={styles.sectionTitle}>Meals Per Day</Text>
          <Text style={styles.sectionSubtitle}>
            {config.autoCalculateMeals 
              ? `Auto: ${config.mealsPerDay} meals (1 per 1,500 calories)` 
              : 'Choose number of meals (3-7)'
            }
          </Text>
          
          <View style={styles.mealCountContainer}>
            <Text style={styles.mealCountValue}>{config.mealsPerDay}</Text>
            <Text style={styles.mealCountUnit}>meals</Text>
          </View>
          
          <TouchableOpacity
            style={styles.autoButton}
            onPress={() => setConfig(prev => ({ ...prev, autoCalculateMeals: !prev.autoCalculateMeals }))}
          >
            <Ionicons 
              name={config.autoCalculateMeals ? 'checkmark-circle' : 'ellipse-outline'} 
              size={20} 
              color={config.autoCalculateMeals ? HerculixColors.accent.emerald : HerculixColors.secondary.silver} 
            />
            <Text style={[styles.autoButtonText, config.autoCalculateMeals && styles.autoButtonTextActive]}>
              Auto-calculate optimal meal count
            </Text>
          </TouchableOpacity>
          
          {!config.autoCalculateMeals && (
            <Slider
              style={styles.slider}
              minimumValue={3}
              maximumValue={7}
              step={1}
              value={config.mealsPerDay}
              onValueChange={(value) => setConfig(prev => ({ ...prev, mealsPerDay: Math.round(value) }))}
              minimumTrackTintColor={HerculixColors.accent.emerald}
              maximumTrackTintColor={HerculixColors.secondary.silver}
              thumbStyle={styles.sliderThumb}
            />
          )}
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
        onPress={() => {
          generateMealSlots();
          setCurrentStep('macros');
        }}
      >
        <LinearGradient
          colors={HerculixGradients.primary}
          style={styles.continueButtonGradient}
        >
          <Text style={styles.continueButtonText}>Continue to Macros</Text>
          <Ionicons name="arrow-forward" size={20} color={HerculixColors.light.snow} />
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
  );

  const renderMacrosStep = () => {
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
          <Text style={styles.pageTitle}>📊 Fine-tune Macros</Text>
          <Text style={styles.subtitle}>Adjust your macro ratios for optimal results</Text>
        </LinearGradient>

        <ScrollView style={styles.scrollContainer} showsVerticalScrollIndicator={false}>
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

          {/* Protein Slider */}
          <View style={styles.macroSliderSection}>
            <Text style={styles.macroSliderTitle}>Protein per kg bodyweight</Text>
            <Text style={styles.macroSliderSubtitle}>{config.proteinPerKg.toFixed(1)}g/kg</Text>
            <Slider
              style={styles.macroSlider}
              minimumValue={1.6}
              maximumValue={3.0}
              step={0.1}
              value={config.proteinPerKg}
              onValueChange={(value) => setConfig(prev => ({ ...prev, proteinPerKg: value }))}
              minimumTrackTintColor={HerculixColors.accent.emerald}
              maximumTrackTintColor={HerculixColors.dark.cardBorder}
              thumbStyle={styles.sliderThumb}
            />
            <View style={styles.sliderLabels}>
              <Text style={styles.sliderLabel}>1.6g/kg</Text>
              <Text style={styles.sliderLabel}>3.0g/kg</Text>
            </View>
          </View>

          {/* Carb Slider */}
          <View style={styles.macroSliderSection}>
            <Text style={styles.macroSliderTitle}>Carbohydrate Ratio</Text>
            <Text style={styles.macroSliderSubtitle}>{Math.round(config.carbRatio * 100)}% of calories</Text>
            <Slider
              style={styles.macroSlider}
              minimumValue={0.2}
              maximumValue={0.6}
              step={0.05}
              value={config.carbRatio}
              onValueChange={(value) => setConfig(prev => ({ ...prev, carbRatio: value }))}
              minimumTrackTintColor={HerculixColors.accent.amber}
              maximumTrackTintColor={HerculixColors.secondary.silver}
              thumbStyle={styles.sliderThumb}
            />
            <View style={styles.sliderLabels}>
              <Text style={styles.sliderLabel}>20%</Text>
              <Text style={styles.sliderLabel}>60%</Text>
            </View>
          </View>

          {/* Fat Slider */}
          <View style={styles.macroSliderSection}>
            <Text style={styles.macroSliderTitle}>Fat Ratio</Text>
            <Text style={styles.macroSliderSubtitle}>{Math.round(config.fatRatio * 100)}% of calories</Text>
            <Slider
              style={styles.macroSlider}
              minimumValue={0.15}
              maximumValue={0.4}
              step={0.05}
              value={config.fatRatio}
              onValueChange={(value) => setConfig(prev => ({ ...prev, fatRatio: value }))}
              minimumTrackTintColor={HerculixColors.accent.purple}
              maximumTrackTintColor={HerculixColors.secondary.silver}
              thumbStyle={styles.sliderThumb}
            />
            <View style={styles.sliderLabels}>
              <Text style={styles.sliderLabel}>15%</Text>
              <Text style={styles.sliderLabel}>40%</Text>
            </View>
          </View>
        </ScrollView>

        <TouchableOpacity
          style={styles.continueButton}
          onPress={() => {
            setCurrentStep('generating');
            generateMealPlan();
          }}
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
          {currentStep === 'macros' && renderMacrosStep()}
          {currentStep === 'generating' && renderGeneratingStep()}
          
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
  sliderThumb: {
    width: 28,
    height: 28,
    backgroundColor: HerculixColors.accent.emerald,
    borderRadius: 14,
    shadowColor: HerculixColors.accent.emerald,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
    borderWidth: 3,
    borderColor: '#fff',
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
  mealCountContainer: {
    alignItems: 'center',
    marginBottom: 32,
    backgroundColor: 'rgba(255,193,7,0.08)',
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,193,7,0.2)',
  },
  mealCountValue: {
    fontSize: 48,
    fontWeight: '900',
    color: HerculixColors.accent.amber,
    letterSpacing: -1,
    textShadowColor: 'rgba(255,193,7,0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  mealCountUnit: {
    fontSize: 18,
    color: HerculixColors.accent.amber,
    marginTop: -4,
    fontWeight: '600',
    opacity: 0.8,
    letterSpacing: 1,
  },
  autoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.1)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  autoButtonText: {
    fontSize: 17,
    color: HerculixColors.secondary.silver,
    marginLeft: 16,
    fontWeight: '600',
  },
  autoButtonTextActive: {
    color: HerculixColors.accent.emerald,
    fontWeight: '700',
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
  macroSliderSection: {
    marginBottom: 30,
  },
  macroSliderTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: HerculixColors.light.snow,
    marginBottom: 8,
  },
  macroSliderSubtitle: {
    fontSize: 16,
    color: HerculixColors.accent.emerald,
    fontWeight: '600',
    marginBottom: 20,
  },
  macroSlider: {
    width: '100%',
    height: 40,
  },
  sliderLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  sliderLabel: {
    fontSize: 12,
    color: HerculixColors.secondary.silver,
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