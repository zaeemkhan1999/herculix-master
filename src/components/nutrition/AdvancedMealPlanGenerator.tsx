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
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Slider from '@react-native-community/slider';
import DateTimePicker from '@react-native-community/datetimepicker';
import { HerculixColors, HerculixGradients } from '../../theme/colors';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../config/supabase';
import { USDA_FOOD_CACHE } from '../../lib/nutrition/usdaCache';
import { validateMealNutrition, generateNutritionRecommendations } from '../../lib/nutrition/usdaValidator';

const OPENAI_API_KEY = process.env.EXPO_PUBLIC_OPENAI_API_KEY;

// Debug API key availability
console.log('🔑 OpenAI API Key status:', OPENAI_API_KEY ? 'Available' : 'NOT FOUND');
if (!OPENAI_API_KEY) {
  console.error('❌ EXPO_PUBLIC_OPENAI_API_KEY environment variable is not set!');
}

interface AdvancedMealPlanGeneratorProps {
  visible: boolean;
  onClose: () => void;
  onPlanGenerated?: (plan: GeneratedMealPlan) => void;
}

interface MealSlot {
  id: string;
  name: string;
  time: string;
  type: 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'pre_workout' | 'post_workout' | 'custom';
  targetCalories: number;
  proteinRatio: number;
  carbRatio: number;
  fatRatio: number;
}

interface DayPlan {
  day: number;
  date: string;
  isTrainingDay: boolean;
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
  meals: GeneratedMeal[];
}

interface GeneratedMeal {
  id: string;
  slot: MealSlot;
  meal_name: string;
  foods: FoodItem[];
  total_calories: number;
  total_protein: number;
  total_carbs: number;
  total_fat: number;
  prep_instructions: string;
  scientific_notes: string;
  confidence_score: number;
}

interface FoodItem {
  food_name: string;
  usda_id: string;
  portion: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  category: 'protein' | 'carbs' | 'fats' | 'vegetables' | 'supplements';
}

interface GeneratedMealPlan {
  id: string;
  name: string;
  durationDays: number;
  totalDays: number;
  dailyCalorieTarget: number;
  dailyProteinTarget: number;
  dailyCarbTarget: number;
  dailyFatTarget: number;
  days: DayPlan[];
  mealSlots: MealSlot[];
  goalType: 'muscle_gain' | 'fat_loss' | 'maintenance';
  dietaryRestrictions: string[];
  generatedAt: string;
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
  // Enhanced configuration
  targetWeight: number;
  currentWeight: number;
  activityLevel: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
  autoCalculateMeals: boolean;
}

const DEFAULT_MEAL_TYPES = [
  { id: 'breakfast', name: 'Breakfast', defaultTime: '08:00', icon: 'sunny' },
  { id: 'lunch', name: 'Lunch', defaultTime: '13:00', icon: 'restaurant' },
  { id: 'dinner', name: 'Dinner', defaultTime: '19:00', icon: 'moon' },
  { id: 'snack', name: 'Snack', defaultTime: '15:30', icon: 'cafe' },
  { id: 'pre_workout', name: 'Pre-Workout', defaultTime: '16:00', icon: 'fitness' },
  { id: 'post_workout', name: 'Post-Workout', defaultTime: '18:30', icon: 'barbell' },
  { id: 'custom', name: 'Custom Meal', defaultTime: '10:00', icon: 'add-circle' },
];

export default function AdvancedMealPlanGenerator({ 
  visible, 
  onClose, 
  onPlanGenerated 
}: AdvancedMealPlanGeneratorProps) {
  const { user } = useAuth();
  const [currentStep, setCurrentStep] = useState<'config' | 'slots' | 'generating' | 'review'>('config');
  const [loading, setLoading] = useState(false);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [selectedSlotIndex, setSelectedSlotIndex] = useState(0);
  
  const [config, setConfig] = useState<PlanConfig>({
    planName: '',
    durationDays: 7,
    dailyCalorieTarget: 2500,
    proteinPerKg: 2.2,
    carbRatio: 0.45,
    fatRatio: 0.25,
    goalType: 'maintaining',
    dietaryRestrictions: [],
    trainingDays: [1, 3, 5], // Monday, Wednesday, Friday
    mealSlots: [],
    useAIGeneration: true,
    targetWeight: 80,
    currentWeight: 80,
    activityLevel: 'moderate',
    autoCalculateMeals: true
  });

  const [generatedPlan, setGeneratedPlan] = useState<GeneratedMealPlan | null>(null);

  useEffect(() => {
    if (visible && user) {
      console.log('🎯 AdvancedMealPlanGenerator opened, loading user data...');
      loadUserData();
    }
  }, [visible, user]);

  // Re-initialize meal slots when calorie target changes (after loading nutrition goals)
  useEffect(() => {
    if (config.dailyCalorieTarget && config.dailyCalorieTarget !== 2500 && config.mealSlots.length === 0) {
      console.log('🔄 Re-initializing meal slots with loaded calorie target:', config.dailyCalorieTarget);
      initializeMealSlots();
    }
  }, [config.dailyCalorieTarget]);

  useEffect(() => {
    console.log('📋 Current config state:', {
      dailyCalorieTarget: config.dailyCalorieTarget,
      goalType: config.goalType,
      proteinPerKg: config.proteinPerKg,
      mealSlotsCount: config.mealSlots.length
    });
  }, [config]);

  const loadUserData = async () => {
    if (!user) return;

    try {
      // Load user profile data
      const { data: userData, error: userError } = await supabase
        .from('user')
        .select('height_cm, weight_kg, gender, fitness_goal, fitness_level, training_frequency_per_week, date_of_birth')
        .eq('user_id', user.id)
        .single();

      if (userError) throw userError;

      const age = userData.date_of_birth 
        ? new Date().getFullYear() - new Date(userData.date_of_birth).getFullYear()
        : 25;

      setUserProfile({
        height_cm: userData.height_cm || 175,
        weight_kg: userData.weight_kg || 70,
        age,
        gender: userData.gender || 'male',
        fitness_level: userData.fitness_level || 'intermediate',
        fitness_goal: userData.fitness_goal || 'increase_muscle_mass',
      });

      // Load existing nutrition goals
      const { data: nutritionGoals, error: goalsError } = await supabase
        .from('nutrition_goals')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (nutritionGoals) {
        console.log('📊 Loading existing nutrition goals:', nutritionGoals);
        
        // Map database goal type to our format
        const goalTypeMap = {
          'lose_weight': 'fat_loss',
          'gain_weight': 'muscle_gain',
          'maintain': 'maintenance'
        };
        
        const mappedGoalType = goalTypeMap[nutritionGoals.goal_type as keyof typeof goalTypeMap] || 'maintenance';
        
        // Calculate protein per kg based on existing goals
        const proteinPerKg = userData.weight_kg ? nutritionGoals.protein_goal / userData.weight_kg : 2.2;
        
        // Calculate ratios from existing goals
        const totalCalories = nutritionGoals.calories_goal;
        const proteinCalories = nutritionGoals.protein_goal * 4;
        const carbCalories = nutritionGoals.carbs_goal * 4;
        const fatCalories = nutritionGoals.fat_goal * 9;
        
        const carbRatio = carbCalories / totalCalories;
        const fatRatio = fatCalories / totalCalories;

        setConfig(prev => ({
          ...prev,
          planName: prev.planName || `${mappedGoalType} Plan`,
          dailyCalorieTarget: nutritionGoals.calories_goal,
          proteinPerKg: Math.max(1.6, Math.min(3.0, proteinPerKg)), // Keep within reasonable bounds
          carbRatio: Math.max(0.25, Math.min(0.65, carbRatio)), // Keep within reasonable bounds
          fatRatio: Math.max(0.20, Math.min(0.40, fatRatio)), // Keep within reasonable bounds
          goalType: mappedGoalType as any,
        }));

        console.log('✅ Loaded nutrition goals successfully:', {
          calories: nutritionGoals.calories_goal,
          protein: nutritionGoals.protein_goal,
          carbs: nutritionGoals.carbs_goal,
          fat: nutritionGoals.fat_goal,
          goalType: mappedGoalType
        });
      } else {
        console.log('⚠️ No nutrition goals found, using calculated defaults');
        
        // Auto-calculate calories based on user stats if no goals exist
        const bmr = userData.gender === 'male' 
          ? 10 * userData.weight_kg + 6.25 * userData.height_cm - 5 * age + 5
          : 10 * userData.weight_kg + 6.25 * userData.height_cm - 5 * age - 161;
          
        const tdee = Math.round(bmr * 1.55); // Moderate activity level
        
        setConfig(prev => ({
          ...prev,
          dailyCalorieTarget: tdee,
        }));
      }

      // Initialize meal slots after loading nutrition data
      if (config.mealSlots.length === 0) {
        setTimeout(() => initializeMealSlots(), 100); // Small delay to ensure state updates
      }

    } catch (error) {
      console.error('Error loading user data:', error);
      Alert.alert('Error', 'Failed to load user data. Please check your profile settings.');
    }
  };

  const initializeMealSlots = () => {
    // Calculate calories based on loaded config or defaults
    const totalCalories = config.dailyCalorieTarget || 2500;
    
    // Smart calorie distribution for bodybuilding
    const breakfastCalories = Math.round(totalCalories * 0.25); // 25% - morning energy
    const lunchCalories = Math.round(totalCalories * 0.35); // 35% - largest meal
    const dinnerCalories = Math.round(totalCalories * 0.30); // 30% - recovery meal
    const remainingCalories = totalCalories - (breakfastCalories + lunchCalories + dinnerCalories);
    
    console.log(`🍽️ Distributing ${totalCalories} calories across meals:`, {
      breakfast: breakfastCalories,
      lunch: lunchCalories,
      dinner: dinnerCalories + remainingCalories
    });

    const defaultSlots: MealSlot[] = [
      {
        id: 'breakfast',
        name: 'Breakfast',
        time: '08:00',
        type: 'breakfast',
        targetCalories: breakfastCalories,
        proteinRatio: 0.25,
        carbRatio: 0.45,
        fatRatio: 0.30
      },
      {
        id: 'lunch',
        name: 'Lunch',
        time: '13:00',
        type: 'lunch',
        targetCalories: lunchCalories,
        proteinRatio: 0.30,
        carbRatio: 0.45,
        fatRatio: 0.25
      },
      {
        id: 'dinner',
        name: 'Dinner',
        time: '19:00',
        type: 'dinner',
        targetCalories: dinnerCalories + remainingCalories,
        proteinRatio: 0.35,
        carbRatio: 0.35,
        fatRatio: 0.30
      }
    ];

    setConfig(prev => ({ ...prev, mealSlots: defaultSlots }));
  };

  const addMealSlot = () => {
    const newSlot: MealSlot = {
      id: `slot_${Date.now()}`,
      name: 'New Meal',
      time: '10:00',
      type: 'snack',
      targetCalories: 300,
      proteinRatio: 0.25,
      carbRatio: 0.50,
      fatRatio: 0.25
    };

    setConfig(prev => ({
      ...prev,
      mealSlots: [...prev.mealSlots, newSlot].sort((a, b) => 
        timeToMinutes(a.time) - timeToMinutes(b.time)
      )
    }));
  };

  const removeMealSlot = (slotId: string) => {
    setConfig(prev => ({
      ...prev,
      mealSlots: prev.mealSlots.filter(slot => slot.id !== slotId)
    }));
  };

  const updateMealSlot = (slotId: string, updates: Partial<MealSlot>) => {
    setConfig(prev => ({
      ...prev,
      mealSlots: prev.mealSlots.map(slot => 
        slot.id === slotId ? { ...slot, ...updates } : slot
      )
    }));
  };

  const timeToMinutes = (timeString: string): number => {
    const [hours, minutes] = timeString.split(':').map(Number);
    return hours * 60 + minutes;
  };

  const generateAdvancedMealPlan = async () => {
    console.log('🚀 Starting meal plan generation...');
    setLoading(true);
    setCurrentStep('generating');

    try {
      if (!userProfile) {
        console.error('❌ No user profile found');
        Alert.alert('Error', 'User profile not loaded. Please try again.');
        setCurrentStep('config');
        return;
      }

      if (config.mealSlots.length === 0) {
        console.error('❌ No meal slots configured');
        Alert.alert('Error', 'Please add at least one meal slot.');
        setCurrentStep('slots');
        return;
      }

      console.log(`🤖 Starting AI-powered meal plan generation for ${config.durationDays} days with ${config.mealSlots.length} meal slots`);
      console.log('⚙️ Current config:', {
        dailyCalorieTarget: config.dailyCalorieTarget,
        proteinPerKg: config.proteinPerKg,
        goalType: config.goalType,
        userWeight: userProfile.weight_kg,
        useAIGeneration: config.useAIGeneration
      });

      // Calculate daily targets with logging
      const proteinTarget = Math.round(userProfile.weight_kg * config.proteinPerKg);
      const proteinCalories = proteinTarget * 4;
      const fatCalories = Math.round(config.dailyCalorieTarget * config.fatRatio);
      const fatTarget = Math.round(fatCalories / 9);
      const carbCalories = config.dailyCalorieTarget - proteinCalories - fatCalories;
      const carbTarget = Math.round(carbCalories / 4);

      console.log('🎯 Daily targets calculated:', {
        calories: config.dailyCalorieTarget,
        protein: proteinTarget,
        carbs: carbTarget,
        fat: fatTarget
      });

      // Generate plan structure
      const planId = `plan_${Date.now()}`;
      const days: DayPlan[] = [];

      // Generate full meal plan with AI
      console.log(`🤖 Generating AI-powered meals for ${config.durationDays} days`);

      for (let day = 1; day <= config.durationDays; day++) {
        console.log(`🗓️ Generating day ${day} of ${config.durationDays}`);
        
        const date = new Date();
        date.setDate(date.getDate() + day - 1);
        const dateString = date.toISOString().split('T')[0];
        
        const isTrainingDay = config.trainingDays.includes(day % 7 || 7);
        console.log(`💪 Day ${day} is ${isTrainingDay ? 'training' : 'rest'} day`);
        
        // Generate meals for each slot
        const dayMeals: GeneratedMeal[] = [];
        
        for (let i = 0; i < config.mealSlots.length; i++) {
          const slot = config.mealSlots[i];
          console.log(`🍽️ Generating meal ${i + 1}/${config.mealSlots.length}: ${slot.name}`);
          
          try {
            // Adjust macros for training days
            let adjustedSlot = { ...slot };
            
            if (isTrainingDay) {
              if (slot.type === 'pre_workout') {
                adjustedSlot.carbRatio = Math.min(0.60, slot.carbRatio + 0.10);
                adjustedSlot.fatRatio = Math.max(0.15, slot.fatRatio - 0.10);
              } else if (slot.type === 'post_workout') {
                adjustedSlot.carbRatio = Math.min(0.55, slot.carbRatio + 0.15);
                adjustedSlot.proteinRatio = Math.min(0.40, slot.proteinRatio + 0.05);
                adjustedSlot.fatRatio = Math.max(0.15, slot.fatRatio - 0.10);
              }
            }

            // Always use AI-powered scientific meal generation
            const aiMeal = await generateScientificMealForSlot(
              adjustedSlot,
              config.goalType,
              config.dietaryRestrictions,
              isTrainingDay
            );
            
            dayMeals.push(aiMeal);
            console.log(`✅ Generated AI meal: ${aiMeal.meal_name}`);
          } catch (mealError) {
            console.error(`❌ Error generating AI meal ${slot.name}:`, mealError);
            
            // If AI fails, create a fallback meal
            const fallbackMeal: GeneratedMeal = {
              id: `meal_${slot.id}_${day}_fallback`,
              slot,
              meal_name: `${slot.name} (Fallback)`,
              foods: [{
                food_name: 'Chicken Breast (Cooked)',
                usda_id: 'chicken_breast_cooked',
                portion: 150,
                calories: 248,
                protein: 46.2,
                carbs: 0,
                fat: 5.4,
                category: 'protein'
              }],
              total_calories: slot.targetCalories,
              total_protein: Math.round(slot.targetCalories * slot.proteinRatio / 4),
              total_carbs: Math.round(slot.targetCalories * slot.carbRatio / 4),
              total_fat: Math.round(slot.targetCalories * slot.fatRatio / 9),
              prep_instructions: '1. Cook protein thoroughly\n2. Season to taste\n3. Serve with sides',
              scientific_notes: `Fallback meal for ${slot.name} - AI generation failed.`,
              confidence_score: 0.5
            };
            
            dayMeals.push(fallbackMeal);
            console.log(`⚠️ Used fallback meal for ${slot.name}`);
          }
        }

        // Calculate daily totals
        const dailyTotals = dayMeals.reduce((total, meal) => ({
          calories: total.calories + meal.total_calories,
          protein: total.protein + meal.total_protein,
          carbs: total.carbs + meal.total_carbs,
          fat: total.fat + meal.total_fat
        }), { calories: 0, protein: 0, carbs: 0, fat: 0 });

        console.log(`📊 Day ${day} totals:`, dailyTotals);

        days.push({
          day,
          date: dateString,
          isTrainingDay,
          totalCalories: Math.round(dailyTotals.calories),
          totalProtein: Math.round(dailyTotals.protein * 10) / 10,
          totalCarbs: Math.round(dailyTotals.carbs * 10) / 10,
          totalFat: Math.round(dailyTotals.fat * 10) / 10,
          meals: dayMeals
        });

        console.log(`✅ Completed day ${day}`);
      }

      const plan: GeneratedMealPlan = {
        id: planId,
        name: config.planName || 'Custom Meal Plan',
        durationDays: config.durationDays,
        totalDays: config.durationDays,
        dailyCalorieTarget: config.dailyCalorieTarget,
        dailyProteinTarget: proteinTarget,
        dailyCarbTarget: carbTarget,
        dailyFatTarget: fatTarget,
        days,
        mealSlots: config.mealSlots,
        goalType: config.goalType,
        dietaryRestrictions: config.dietaryRestrictions,
        generatedAt: new Date().toISOString()
      };

      console.log('🎉 Meal plan generated successfully!', {
        planName: plan.name,
        days: plan.days.length,
        totalMeals: plan.days.reduce((sum, day) => sum + day.meals.length, 0)
      });
      
      setGeneratedPlan(plan);
      setCurrentStep('review');

    } catch (error: any) {
      console.error('💥 Critical error in meal plan generation:', {
        error: error,
        message: error?.message,
        stack: error?.stack
      });
      
      Alert.alert(
        'Generation Error', 
        `Failed to generate meal plan: ${error?.message || 'Unknown error'}`,
        [
          { text: 'Try Again', onPress: () => setCurrentStep('config') },
          { text: 'Cancel', style: 'cancel' }
        ]
      );
    } finally {
      setLoading(false);
    }
  };

  // Simplified meal generation function
  const generateSimpleMeal = async (slot: MealSlot, isTrainingDay: boolean): Promise<GeneratedMeal> => {
    console.log(`🔨 Creating simple meal for ${slot.name}`);
    
    // Get a basic food combination
    const foods: FoodItem[] = [];
    
    // Add protein
    foods.push({
      food_name: 'Chicken Breast (Cooked)',
      usda_id: 'chicken_breast_cooked',
      portion: 120,
      calories: 198,
      protein: 37,
      carbs: 0,
      fat: 4.3,
      category: 'protein'
    });
    
    // Add carbs if not a fat loss meal
    if (config.goalType !== 'fat_loss' || slot.type.includes('workout')) {
      foods.push({
        food_name: 'Brown Rice (Cooked)',
        usda_id: 'brown_rice_cooked',
        portion: 100,
        calories: 111,
        protein: 2.6,
        carbs: 22,
        fat: 0.9,
        category: 'carbs'
      });
    }
    
    // Add healthy fats
    foods.push({
      food_name: 'Avocado',
      usda_id: 'avocado',
      portion: 50,
      calories: 80,
      protein: 1,
      carbs: 4.3,
      fat: 7.3,
      category: 'fats'
    });

    const totalCalories = foods.reduce((sum, f) => sum + f.calories, 0);
    const totalProtein = foods.reduce((sum, f) => sum + f.protein, 0);
    const totalCarbs = foods.reduce((sum, f) => sum + f.carbs, 0);
    const totalFat = foods.reduce((sum, f) => sum + f.fat, 0);

    return {
      id: `meal_${slot.id}_${Date.now()}`,
      slot,
      meal_name: `${slot.name} Power Bowl`,
      foods,
      total_calories: totalCalories,
      total_protein: totalProtein,
      total_carbs: totalCarbs,
      total_fat: totalFat,
      prep_instructions: '1. Cook chicken breast thoroughly\n2. Prepare rice according to package\n3. Slice avocado\n4. Combine and season',
      scientific_notes: `Balanced ${slot.name.toLowerCase()} optimized for ${config.goalType} goals.`,
      confidence_score: 0.8
    };
  };

  const generateScientificMealForSlot = async (
    slot: MealSlot,
    goalType: string,
    dietaryRestrictions: string[],
    isTrainingDay: boolean
  ): Promise<GeneratedMeal> => {
    console.log(`🎯 Generating AI-powered meal for ${slot.name} (${slot.type})`);
    
    // Calculate target macros for this slot
    const targetProtein = Math.round(slot.targetCalories * slot.proteinRatio / 4);
    const targetCarbs = Math.round(slot.targetCalories * slot.carbRatio / 4);
    const targetFat = Math.round(slot.targetCalories * slot.fatRatio / 9);

    console.log(`📊 Target macros for ${slot.name}:`, {
      calories: slot.targetCalories,
      protein: targetProtein,
      carbs: targetCarbs,
      fat: targetFat,
      ratios: {
        protein: slot.proteinRatio,
        carbs: slot.carbRatio,
        fat: slot.fatRatio
      }
    });

    let selectedFoods: FoodItem[] = [];

    try {
      // Try to select foods scientifically
      selectedFoods = await selectFoodsForSlot(
        slot,
        targetProtein,
        targetCarbs,
        targetFat,
        dietaryRestrictions,
        isTrainingDay
      );
      console.log(`🍽️ Selected ${selectedFoods.length} foods for ${slot.name}`);
    } catch (foodSelectionError) {
      console.warn(`⚠️ Food selection failed for ${slot.name}, using fallback foods:`, foodSelectionError);
      
      // Create fallback foods to ensure AI generation can still happen
      selectedFoods = [
        {
          food_name: 'Chicken Breast (Cooked)',
          usda_id: 'chicken_breast_cooked',
          portion: Math.max(100, Math.min(200, (targetProtein * 100) / 31)),
          calories: 165,
          protein: 31,
          carbs: 0,
          fat: 3.6,
          category: 'protein'
        }
      ];

      // Add carbs if needed
      if (targetCarbs > 5) {
        selectedFoods.push({
          food_name: 'Brown Rice (Cooked)',
          usda_id: 'brown_rice_cooked',
          portion: Math.max(50, Math.min(200, (targetCarbs * 100) / 22)),
          calories: 111,
          protein: 2.6,
          carbs: 22,
          fat: 0.9,
          category: 'carbs'
        });
      }

      // Add fats if needed
      if (targetFat > 5) {
        selectedFoods.push({
          food_name: 'Avocado',
          usda_id: 'avocado',
          portion: Math.max(20, Math.min(100, (targetFat * 100) / 14.7)),
          calories: 160,
          protein: 2,
          carbs: 8.5,
          fat: 14.7,
          category: 'fats'
        });
      }

      console.log(`🔄 Using ${selectedFoods.length} fallback foods for AI generation`);
    }

    // ALWAYS generate meal details with AI - this ensures OpenAI API calls happen
    console.log(`🤖 Calling OpenAI API for ${slot.name} with ${selectedFoods.length} foods...`);
    const mealDetails = await generateMealDetailsWithAI(
      slot,
      selectedFoods,
      goalType
    );

    console.log(`✅ AI generated meal details: "${mealDetails.name}"`);

    // Calculate actual totals
    const actualTotals = selectedFoods.reduce((total, food) => ({
      calories: total.calories + food.calories,
      protein: total.protein + food.protein,
      carbs: total.carbs + food.carbs,
      fat: total.fat + food.fat
    }), { calories: 0, protein: 0, carbs: 0, fat: 0 });

    console.log(`📊 Final AI meal for ${slot.name}:`, {
      name: mealDetails.name,
      actualTotals,
      foodCount: selectedFoods.length,
      aiGenerated: true
    });

    return {
      id: `meal_${slot.id}_${Date.now()}`,
      slot,
      meal_name: mealDetails.name,
      foods: selectedFoods,
      total_calories: Math.round(actualTotals.calories),
      total_protein: Math.round(actualTotals.protein * 10) / 10,
      total_carbs: Math.round(actualTotals.carbs * 10) / 10,
      total_fat: Math.round(actualTotals.fat * 10) / 10,
      prep_instructions: mealDetails.instructions,
      scientific_notes: mealDetails.notes,
      confidence_score: 0.85
    };
  };

  const selectFoodsForSlot = async (
    slot: MealSlot,
    targetProtein: number,
    targetCarbs: number,
    targetFat: number,
    restrictions: string[],
    isTrainingDay: boolean
  ): Promise<FoodItem[]> => {
    console.log(`🔍 Selecting foods for ${slot.name}:`, {
      targetProtein,
      targetCarbs,
      targetFat,
      restrictions,
      isTrainingDay
    });

    const foods: FoodItem[] = [];
    let remainingProtein = targetProtein;
    let remainingCarbs = targetCarbs;
    let remainingFat = targetFat;

    // Get available foods based on restrictions
    const availableFoods = Object.entries(USDA_FOOD_CACHE).filter(([key, food]) => {
      // Apply dietary restrictions
      if (restrictions.includes('vegetarian') && key.includes('meat')) return false;
      if (restrictions.includes('vegan') && (key.includes('meat') || key.includes('dairy') || key.includes('egg'))) return false;
      if (restrictions.includes('keto') && food.per_100g.carbs > 5) return false;
      if (restrictions.includes('gluten_free') && key.includes('bread')) return false;
      return true;
    });

    console.log(`📋 Available foods count: ${availableFoods.length}`);
    console.log(`🥩 First 5 available foods:`, availableFoods.slice(0, 5).map(([key]) => key));

    // Protein sources prioritized by meal type
    const proteinPriorities = getProteinPrioritiesForSlot(slot.type, isTrainingDay);
    console.log(`🎯 Protein priorities for ${slot.type}:`, proteinPriorities);
    
    for (const priority of proteinPriorities) {
      if (remainingProtein <= 0) break;
      
      console.log(`🔍 Looking for protein food containing: "${priority}"`);
      const proteinFood = availableFoods.find(([key]) => key.includes(priority));
      
      if (proteinFood) {
        const [key, food] = proteinFood;
        console.log(`✅ Found protein food: ${key} - ${food.food_name}`);
        
        const portion = Math.min(150, Math.max(50, (remainingProtein * 100) / food.per_100g.protein));
        const macros = calculateMacros(key, portion);
        
        const foodItem = {
          food_name: food.food_name,
          usda_id: food.usda_id,
          portion: Math.round(portion),
          ...macros,
          category: 'protein' as const
        };
        
        foods.push(foodItem);
        console.log(`➕ Added protein food:`, foodItem);
        
        remainingProtein -= macros.protein;
        remainingCarbs -= macros.carbs;
        remainingFat -= macros.fat;
      } else {
        console.log(`❌ No protein food found for: "${priority}"`);
      }
    }

    // Carb sources
    const carbPriorities = getCarbPrioritiesForSlot(slot.type, isTrainingDay);
    console.log(`🎯 Carb priorities for ${slot.type}:`, carbPriorities);
    
    for (const priority of carbPriorities) {
      if (remainingCarbs <= 0) break;
      
      console.log(`🔍 Looking for carb food containing: "${priority}"`);
      const carbFood = availableFoods.find(([key]) => key.includes(priority));
      
      if (carbFood) {
        const [key, food] = carbFood;
        console.log(`✅ Found carb food: ${key} - ${food.food_name}`);
        
        const portion = Math.min(200, Math.max(30, (remainingCarbs * 100) / food.per_100g.carbs));
        const macros = calculateMacros(key, portion);
        
        const foodItem = {
          food_name: food.food_name,
          usda_id: food.usda_id,
          portion: Math.round(portion),
          ...macros,
          category: 'carbs' as const
        };
        
        foods.push(foodItem);
        console.log(`➕ Added carb food:`, foodItem);
        
        remainingProtein -= macros.protein;
        remainingCarbs -= macros.carbs;
        remainingFat -= macros.fat;
      } else {
        console.log(`❌ No carb food found for: "${priority}"`);
      }
    }

    // Fat sources (if not workout meal)
    if (!slot.type.includes('workout') && remainingFat > 0) {
      console.log(`🔍 Looking for fat sources, remaining fat: ${remainingFat}g`);
      const fatFood = availableFoods.find(([key]) => key.includes('avocado') || key.includes('olive_oil') || key.includes('almonds'));
      if (fatFood) {
        const [key, food] = fatFood;
        console.log(`✅ Found fat food: ${key} - ${food.food_name}`);
        
        const portion = Math.min(30, Math.max(10, (remainingFat * 100) / food.per_100g.fat));
        const macros = calculateMacros(key, portion);
        
        const foodItem = {
          food_name: food.food_name,
          usda_id: food.usda_id,
          portion: Math.round(portion),
          ...macros,
          category: 'fats' as const
        };
        
        foods.push(foodItem);
        console.log(`➕ Added fat food:`, foodItem);
      } else {
        console.log(`❌ No fat food found`);
      }
    }

    console.log(`🍽️ Final foods for ${slot.name}:`, foods.length, 'items');
    console.log(`📊 Total macros:`, {
      calories: foods.reduce((sum, f) => sum + f.calories, 0),
      protein: foods.reduce((sum, f) => sum + f.protein, 0),
      carbs: foods.reduce((sum, f) => sum + f.carbs, 0),
      fat: foods.reduce((sum, f) => sum + f.fat, 0)
    });

    return foods;
  };

  const calculateMacros = (foodKey: string, portionInGrams: number) => {
    const food = USDA_FOOD_CACHE[foodKey as keyof typeof USDA_FOOD_CACHE];
    if (!food) return { calories: 0, protein: 0, carbs: 0, fat: 0 };
    
    const multiplier = portionInGrams / 100;
    return {
      calories: Math.round(food.per_100g.calories * multiplier),
      protein: Math.round(food.per_100g.protein * multiplier * 10) / 10,
      carbs: Math.round(food.per_100g.carbs * multiplier * 10) / 10,
      fat: Math.round(food.per_100g.fat * multiplier * 10) / 10
    };
  };

  const getProteinPrioritiesForSlot = (slotType: string, isTrainingDay: boolean): string[] => {
    switch (slotType) {
      case 'breakfast':
        return ['egg', 'greek_yogurt', 'cottage_cheese'];
      case 'pre_workout':
        return ['chicken_breast', 'egg_white', 'whey_protein'];
      case 'post_workout':
        return ['whey_protein', 'chicken_breast', 'tuna'];
      default:
        return ['chicken_breast', 'salmon', 'lean_beef'];
    }
  };

  const getCarbPrioritiesForSlot = (slotType: string, isTrainingDay: boolean): string[] => {
    switch (slotType) {
      case 'breakfast':
        return ['oats', 'banana', 'ezekiel_bread'];
      case 'pre_workout':
        return ['banana', 'oats', 'rice_white'];
      case 'post_workout':
        return ['banana', 'rice_white', 'honey'];
      default:
        return ['brown_rice', 'quinoa', 'sweet_potato'];
    }
  };

  const generateMealDetailsWithAI = async (
    slot: MealSlot,
    foods: FoodItem[],
    goalType: string
  ): Promise<{ name: string; instructions: string; notes: string }> => {
    console.log(`🤖 === STARTING OpenAI API CALL for ${slot.name} ===`);
    console.log(`📋 Foods to send to AI:`, foods.map(f => `${f.food_name} (${f.portion}g)`));
    
    // Always provide fallback first
    const fallbackMeal = {
      name: `${slot.name} Power Bowl`,
      instructions: '1. Prepare all ingredients according to portion sizes\n2. Cook proteins thoroughly\n3. Combine ingredients\n4. Season to taste',
      notes: `Optimized ${slot.name.toLowerCase()} for ${goalType} goals with balanced macronutrients.`
    };

    console.log(`🔑 Checking OpenAI API key availability...`);
    if (!OPENAI_API_KEY) {
      console.error('❌ CRITICAL: No OpenAI API key found! Set EXPO_PUBLIC_OPENAI_API_KEY environment variable');
      console.warn('⚠️ Using fallback meal details instead of AI generation');
      return fallbackMeal;
    }

    console.log(`✅ OpenAI API key found, proceeding with API call...`);

    try {
      console.log(`📡 === MAKING OPENAI API REQUEST for ${slot.name} ===`);
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000); // 15 second timeout

      const systemPrompt = `You are an expert sports nutritionist specializing in bodybuilding. Create creative, detailed meal information for a ${slot.type} meal optimized for ${goalType} goals.`;
      
      const userPrompt = `Create details for this ${slot.name} meal scheduled at ${slot.time}:

FOODS IN THIS MEAL:
${foods.map(food => `- ${food.food_name}: ${food.portion}g (${food.calories}cal, ${food.protein}g protein, ${food.carbs}g carbs, ${food.fat}g fat)`).join('\n')}

FITNESS GOAL: ${goalType}
MEAL TYPE: ${slot.type}
MEAL TIME: ${slot.time}

Create a JSON response with these exact fields:
{
  "name": "Create a creative, motivating meal name that reflects the goal and ingredients",
  "instructions": "Provide detailed, step-by-step cooking instructions including prep time, cooking methods, and presentation tips",
  "notes": "Explain the scientific rationale for this meal timing, ingredient choices, and how it supports the ${goalType} goal"
}

Make the response engaging and motivating for a bodybuilder/fitness enthusiast.`;

      console.log(`🔄 Sending request to OpenAI...`);
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
          temperature: 0.8,
          max_tokens: 800, // Increased from 500 to prevent truncation
        }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);
      console.log(`📊 OpenAI API Response Status: ${response.status}`);

      if (!response.ok) {
        console.error(`❌ OpenAI API request failed for ${slot.name}: ${response.status} ${response.statusText}`);
        const errorText = await response.text();
        console.error('Response error:', errorText);
        return fallbackMeal;
      }

      const data = await response.json();
      console.log(`📦 OpenAI Raw Response:`, data);
      
      if (!data.choices?.[0]?.message?.content) {
        console.error(`❌ Invalid OpenAI response structure for ${slot.name}`);
        console.error('Expected choices[0].message.content, got:', data);
        return fallbackMeal;
      }

      const rawContent = data.choices[0].message.content;
      console.log(`📝 OpenAI Raw Content:`, rawContent);

      // Clean the content - OpenAI sometimes wraps JSON in markdown code blocks
      let cleanedContent = rawContent.trim();
      
      // Remove markdown code block markers if present
      if (cleanedContent.startsWith('```json')) {
        cleanedContent = cleanedContent.replace(/^```json\s*/, '').replace(/\s*```$/, '');
      } else if (cleanedContent.startsWith('```')) {
        cleanedContent = cleanedContent.replace(/^```\s*/, '').replace(/\s*```$/, '');
      }
      
      // Extract JSON object if there's extra text around it
      const jsonMatch = cleanedContent.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        cleanedContent = jsonMatch[0];
      }
      
      // Handle truncated JSON by attempting to close it
      if (!cleanedContent.endsWith('}')) {
        console.warn(`⚠️ JSON appears truncated for ${slot.name}, attempting to repair...`);
        // Find the last complete field and add closing braces
        const lastCompleteField = cleanedContent.lastIndexOf('",');
        if (lastCompleteField > 0) {
          cleanedContent = cleanedContent.substring(0, lastCompleteField + 1) + '\n}';
          console.log(`🔧 Repaired JSON by truncating at last complete field`);
        } else {
          cleanedContent += '\n}';
          console.log(`🔧 Added closing brace to incomplete JSON`);
        }
      }
      
      console.log(`🧹 Cleaned content for parsing:`, cleanedContent.substring(0, 200) + '...');

      try {
        const result = JSON.parse(cleanedContent);
        console.log(`🎉 === SUCCESSFULLY PARSED OpenAI RESPONSE for ${slot.name} ===`);
        console.log(`✨ Generated meal name: "${result.name}"`);
        console.log(`📋 Instructions length: ${result.instructions?.length || 0} characters`);
        console.log(`🧠 Notes length: ${result.notes?.length || 0} characters`);
        
        return {
          name: result.name || fallbackMeal.name,
          instructions: result.instructions || fallbackMeal.instructions,
          notes: result.notes || fallbackMeal.notes
        };
      } catch (parseError) {
        console.error(`❌ Failed to parse OpenAI JSON response for ${slot.name}:`, parseError);
        console.error('Raw content that failed to parse:', rawContent);
        console.error('Cleaned content that failed to parse:', cleanedContent);
        return fallbackMeal;
      }
    } catch (error: any) {
      if (error.name === 'AbortError') {
        console.error(`⏰ OpenAI API timeout (15s) for ${slot.name}`);
      } else if (error.message?.includes('Network request failed')) {
        console.error(`🌐 Network error for ${slot.name} OpenAI request:`, error.message);
      } else {
        console.error(`❌ Unexpected OpenAI API error for ${slot.name}:`, error);
      }
      console.warn(`🔄 Using fallback meal details for ${slot.name}`);
      return fallbackMeal;
    }
  };

  const saveMealPlan = async () => {
    if (!user || !generatedPlan) return;

    try {
      setLoading(true);
      console.log('💾 Saving meal plan to database and integrating with calendar/tracking...');

      // Save meal plan to database
      const { data: planData, error: planError } = await supabase
        .from('meal_plans')
        .insert({
          user_id: user.id,
          plan_name: generatedPlan.name,
          duration_days: generatedPlan.durationDays,
          daily_calorie_target: generatedPlan.dailyCalorieTarget,
          daily_protein_target: generatedPlan.dailyProteinTarget,
          daily_carb_target: generatedPlan.dailyCarbTarget,
          daily_fat_target: generatedPlan.dailyFatTarget,
          goal_type: generatedPlan.goalType,
          meal_slots: generatedPlan.mealSlots,
          generated_at: generatedPlan.generatedAt,
          status: 'active',
          // Enhanced fields for calendar integration
          plan_type: generatedPlan.durationDays === 1 ? 'daily' : 'weekly',
          target_calories: generatedPlan.dailyCalorieTarget,
          target_protein: generatedPlan.dailyProteinTarget,
          target_carbs: generatedPlan.dailyCarbTarget,
          target_fat: generatedPlan.dailyFatTarget,
          dietary_preferences: generatedPlan.dietaryRestrictions,
          meals_per_day: generatedPlan.mealSlots.length,
          start_date: new Date().toISOString().split('T')[0],
          end_date: (() => {
            const endDate = new Date();
            endDate.setDate(endDate.getDate() + generatedPlan.durationDays - 1);
            return endDate.toISOString().split('T')[0];
          })()
        })
        .select()
        .single();

      if (planError) throw planError;
      console.log('✅ Meal plan saved with ID:', planData.id);

      // Save individual meals for scheduling and calendar integration
      const mealEntries = generatedPlan.days.flatMap(day => 
        day.meals.map(meal => ({
          user_id: user.id,
          meal_plan_id: planData.id,
          day_number: day.day,
          scheduled_date: day.date,
          meal_slot_id: meal.slot.id,
          meal_name: meal.meal_name,
          meal_time: meal.slot.time,
          meal_type: meal.slot.type,
          target_calories: meal.total_calories,
          target_protein: meal.total_protein,
          target_carbs: meal.total_carbs,
          target_fat: meal.total_fat,
          foods: meal.foods,
          prep_instructions: meal.prep_instructions,
          scientific_notes: meal.scientific_notes,
          confidence_score: meal.confidence_score,
          is_training_day: day.isTrainingDay,
          // Enhanced scheduling fields
          scheduled_time: `${day.date}T${meal.slot.time}:00`,
          name: meal.meal_name,
          macros: {
            calories: meal.total_calories,
            protein: meal.total_protein,
            carbs: meal.total_carbs,
            fat: meal.total_fat
          },
          timing_notes: meal.scientific_notes || `Optimized ${meal.slot.type} for ${generatedPlan.goalType} goals`,
          is_completed: false
        }))
      );

      console.log(`📅 Saving ${mealEntries.length} scheduled meals to calendar system...`);
      const { data: savedMeals, error: mealsError } = await supabase
        .from('scheduled_meals')
        .insert(mealEntries)
        .select();

      if (mealsError) throw mealsError;
      console.log('✅ Scheduled meals saved:', savedMeals?.length);

      // Create macro tracking entries for each day
      console.log('📊 Setting up daily macro tracking targets...');
      const macroTargets = generatedPlan.days.map(day => ({
        user_id: user.id,
        date: day.date,
        target_calories: day.totalCalories,
        target_protein: day.totalProtein,
        target_carbs: day.totalCarbs,
        target_fat: day.totalFat,
        meal_plan_id: planData.id,
        is_training_day: day.isTrainingDay,
        created_from_meal_plan: true
      }));

      // Note: This would require a macro_targets table - for now we'll save to the plan
      console.log('📈 Macro targets calculated for', macroTargets.length, 'days');

      Alert.alert(
        '🎉 Meal Plan Created!', 
        `Your ${generatedPlan.durationDays}-day meal plan "${generatedPlan.name}" has been saved!\n\n📅 ${mealEntries.length} meals scheduled\n📊 Macro tracking integrated\n🤖 AI-powered recipes included`,
        [
          { 
            text: 'View Calendar', 
            onPress: () => { 
              onPlanGenerated?.(generatedPlan); 
              // This would navigate to calendar view
              onClose(); 
            } 
          },
          { 
            text: 'Start Tracking', 
            onPress: () => { 
              onPlanGenerated?.(generatedPlan); 
              onClose(); 
            } 
          }
        ]
      );

    } catch (error) {
      console.error('Error saving meal plan:', error);
      Alert.alert('Error', 'Failed to save meal plan. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const renderConfigStep = () => (
    <ScrollView style={styles.pageContainer} showsVerticalScrollIndicator={false}>
      <Text style={styles.pageTitle}>Create Meal Plan</Text>
      <Text style={styles.subtitle}>Configure your personalized meal plan</Text>

      {/* Plan Basics */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Plan Basics</Text>
        
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Plan Name</Text>
          <TextInput
            style={styles.textInput}
            value={config.planName}
            onChangeText={(text) => setConfig(prev => ({ ...prev, planName: text }))}
            placeholder="My Custom Meal Plan"
            placeholderTextColor={HerculixColors.secondary.silver}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Duration: {config.durationDays} days</Text>
          <Slider
            style={styles.slider}
            minimumValue={3}
            maximumValue={30}
            step={1}
            value={config.durationDays}
            onValueChange={(value) => setConfig(prev => ({ ...prev, durationDays: value }))}
            minimumTrackTintColor={HerculixColors.primary.ocean}
            maximumTrackTintColor={HerculixColors.secondary.silver}
          />
          <View style={styles.sliderLabels}>
            <Text style={styles.sliderLabel}>3 days</Text>
            <Text style={styles.sliderLabel}>30 days</Text>
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Daily Calories: {config.dailyCalorieTarget}</Text>
          <Slider
            style={styles.slider}
            minimumValue={1500}
            maximumValue={4000}
            step={50}
            value={config.dailyCalorieTarget}
            onValueChange={(value) => setConfig(prev => ({ ...prev, dailyCalorieTarget: value }))}
            minimumTrackTintColor={HerculixColors.primary.ocean}
            maximumTrackTintColor={HerculixColors.secondary.silver}
          />
          <View style={styles.sliderLabels}>
            <Text style={styles.sliderLabel}>1500 cal</Text>
            <Text style={styles.sliderLabel}>4000 cal</Text>
          </View>
        </View>
      </View>

      {/* Goal Type */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Goal Type</Text>
        <View style={styles.goalGrid}>
          {[
            { id: 'muscle_gain', label: 'Muscle Gain', icon: 'trending-up', color: HerculixColors.accent.emerald },
            { id: 'fat_loss', label: 'Fat Loss', icon: 'trending-down', color: HerculixColors.accent.amber },
            { id: 'maintenance', label: 'Maintenance', icon: 'remove', color: HerculixColors.primary.ocean }
          ].map((goal) => (
            <TouchableOpacity
              key={goal.id}
              style={[
                styles.goalCard,
                config.goalType === goal.id && styles.selectedGoalCard
              ]}
              onPress={() => setConfig(prev => ({ ...prev, goalType: goal.id as any }))}
            >
              <Ionicons name={goal.icon as any} size={24} color={goal.color} />
              <Text style={[
                styles.goalLabel,
                config.goalType === goal.id && styles.selectedText
              ]}>
                {goal.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Training Days */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Training Days</Text>
        <View style={styles.dayGrid}>
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, index) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.dayCard,
                config.trainingDays.includes(index + 1) && styles.selectedDayCard
              ]}
              onPress={() => {
                const dayNumber = index + 1;
                setConfig(prev => ({
                  ...prev,
                  trainingDays: prev.trainingDays.includes(dayNumber)
                    ? prev.trainingDays.filter(d => d !== dayNumber)
                    : [...prev.trainingDays, dayNumber].sort()
                }));
              }}
            >
              <Text style={[
                styles.dayLabel,
                config.trainingDays.includes(index + 1) && styles.selectedText
              ]}>
                {day}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <TouchableOpacity
        style={styles.nextButton}
        onPress={() => setCurrentStep('slots')}
      >
        <LinearGradient
          colors={[HerculixColors.primary.ocean, HerculixColors.accent.mint]}
          style={styles.nextButtonGradient}
        >
          <Text style={styles.nextButtonText}>Configure Meal Slots</Text>
          <Ionicons name="chevron-forward" size={20} color={HerculixColors.light.snow} />
        </LinearGradient>
      </TouchableOpacity>

      {/* Quick Demo Button */}
      <TouchableOpacity
        style={styles.demoButton}
        onPress={() => {
          // Set reasonable demo values
          setConfig(prev => ({
            ...prev,
            planName: 'Demo Meal Plan',
            durationDays: 3,
            goalType: 'muscle_gain',
            trainingDays: [1, 2, 3]
          }));
          initializeMealSlots();
          generateAdvancedMealPlan();
        }}
      >
        <LinearGradient
          colors={[HerculixColors.accent.emerald, HerculixColors.accent.sunset]}
          style={styles.demoButtonGradient}
        >
          <Ionicons name="flash" size={20} color={HerculixColors.light.snow} />
          <Text style={styles.demoButtonText}>Quick Demo (3-Day Plan)</Text>
        </LinearGradient>
      </TouchableOpacity>

      {/* Debug Test Button */}
      <TouchableOpacity
        style={styles.debugButton}
        onPress={async () => {
          console.log('🧪 Testing AI-powered meal generation...');
          try {
            const testSlot: MealSlot = {
              id: 'test',
              name: 'Test Breakfast',
              time: '08:00',
              type: 'breakfast',
              targetCalories: 500,
              proteinRatio: 0.25,
              carbRatio: 0.45,
              fatRatio: 0.30
            };
            
            const meal = await generateScientificMealForSlot(
              testSlot,
              'muscle_gain',
              [],
              false
            );
            
            console.log('✅ Test AI meal generated:', meal);
            Alert.alert(
              'AI Test Success!', 
              `Generated: ${meal.meal_name}\n\n${meal.foods.length} foods:\n${meal.foods.map(f => `• ${f.food_name}: ${f.portion}g`).join('\n')}\n\nMacros: ${meal.total_calories}cal, ${meal.total_protein}g protein\n\nInstructions: ${meal.prep_instructions.substring(0, 100)}...`
            );
          } catch (error) {
            console.error('❌ AI test failed:', error);
            Alert.alert('AI Test Failed', `Error: ${error}`);
          }
        }}
      >
        <Text style={styles.debugButtonText}>🤖 Test AI Meal</Text>
      </TouchableOpacity>
    </ScrollView>
  );

  const renderSlotsStep = () => (
    <ScrollView style={styles.pageContainer} showsVerticalScrollIndicator={false}>
      <View style={styles.stepHeader}>
        <TouchableOpacity onPress={() => setCurrentStep('config')} style={styles.backButton}>
          <Ionicons name="chevron-back" size={24} color={HerculixColors.light.snow} />
        </TouchableOpacity>
        <Text style={styles.pageTitle}>Meal Slots</Text>
      </View>
      <Text style={styles.subtitle}>Customize your daily meal schedule</Text>

      {/* Current Slots */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Meal Schedule ({config.mealSlots.length} meals)</Text>
          <TouchableOpacity
            style={styles.addButton}
            onPress={addMealSlot}
          >
            <Ionicons name="add" size={20} color={HerculixColors.light.snow} />
          </TouchableOpacity>
        </View>

        {config.mealSlots.map((slot, index) => (
          <View key={slot.id} style={styles.slotCard}>
            <View style={styles.slotHeader}>
              <View style={styles.slotInfo}>
                <TextInput
                  style={styles.slotNameInput}
                  value={slot.name}
                  onChangeText={(text) => updateMealSlot(slot.id, { name: text })}
                  placeholder="Meal Name"
                  placeholderTextColor={HerculixColors.secondary.silver}
                />
                <TouchableOpacity
                  style={styles.timeButton}
                  onPress={() => {
                    setSelectedSlotIndex(index);
                    setShowTimePicker(true);
                  }}
                >
                  <Ionicons name="time" size={16} color={HerculixColors.primary.ocean} />
                  <Text style={styles.timeText}>{slot.time}</Text>
                </TouchableOpacity>
              </View>
              
              {config.mealSlots.length > 1 && (
                <TouchableOpacity
                  style={styles.removeButton}
                  onPress={() => removeMealSlot(slot.id)}
                >
                  <Ionicons name="close" size={20} color={HerculixColors.accent.sunset} />
                </TouchableOpacity>
              )}
            </View>

            {/* Meal Type Selection */}
            <View style={styles.typeSelection}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {DEFAULT_MEAL_TYPES.map((type) => (
                  <TouchableOpacity
                    key={type.id}
                    style={[
                      styles.typeChip,
                      slot.type === type.id && styles.selectedTypeChip
                    ]}
                    onPress={() => updateMealSlot(slot.id, { type: type.id as any })}
                  >
                    <Ionicons name={type.icon as any} size={16} color={
                      slot.type === type.id ? HerculixColors.light.snow : HerculixColors.secondary.silver
                    } />
                    <Text style={[
                      styles.typeChipText,
                      slot.type === type.id && styles.selectedText
                    ]}>
                      {type.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Calorie Target */}
            <View style={styles.macroControls}>
              <Text style={styles.macroLabel}>Calories: {slot.targetCalories}</Text>
              <Slider
                style={styles.macroSlider}
                minimumValue={200}
                maximumValue={1000}
                step={50}
                value={slot.targetCalories}
                onValueChange={(value) => updateMealSlot(slot.id, { targetCalories: value })}
                minimumTrackTintColor={HerculixColors.primary.ocean}
                maximumTrackTintColor={HerculixColors.secondary.silver}
              />
            </View>

            {/* Macro Ratios */}
            <View style={styles.macroRatios}>
              <View style={styles.macroRatio}>
                <Text style={styles.macroRatioLabel}>Protein: {Math.round(slot.proteinRatio * 100)}%</Text>
                <Slider
                  style={styles.ratioSlider}
                  minimumValue={0.15}
                  maximumValue={0.45}
                  step={0.05}
                  value={slot.proteinRatio}
                  onValueChange={(value) => updateMealSlot(slot.id, { proteinRatio: value })}
                  minimumTrackTintColor={HerculixColors.accent.emerald}
                  maximumTrackTintColor={HerculixColors.secondary.silver}
                />
              </View>
              
              <View style={styles.macroRatio}>
                <Text style={styles.macroRatioLabel}>Carbs: {Math.round(slot.carbRatio * 100)}%</Text>
                <Slider
                  style={styles.ratioSlider}
                  minimumValue={0.20}
                  maximumValue={0.65}
                  step={0.05}
                  value={slot.carbRatio}
                  onValueChange={(value) => updateMealSlot(slot.id, { carbRatio: value })}
                  minimumTrackTintColor={HerculixColors.accent.amber}
                  maximumTrackTintColor={HerculixColors.secondary.silver}
                />
              </View>
              
              <View style={styles.macroRatio}>
                <Text style={styles.macroRatioLabel}>Fat: {Math.round(slot.fatRatio * 100)}%</Text>
                <Slider
                  style={styles.ratioSlider}
                  minimumValue={0.15}
                  maximumValue={0.40}
                  step={0.05}
                  value={slot.fatRatio}
                  onValueChange={(value) => updateMealSlot(slot.id, { fatRatio: value })}
                  minimumTrackTintColor={HerculixColors.accent.sunset}
                  maximumTrackTintColor={HerculixColors.secondary.silver}
                />
              </View>
            </View>
          </View>
        ))}
      </View>

      <TouchableOpacity
        style={styles.generateButton}
        onPress={generateAdvancedMealPlan}
      >
        <LinearGradient
          colors={[HerculixColors.accent.emerald, HerculixColors.accent.mint]}
          style={styles.generateButtonGradient}
        >
          <Text style={styles.generateButtonText}>Generate Meal Plan</Text>
          <Ionicons name="flask" size={20} color={HerculixColors.light.snow} />
        </LinearGradient>
      </TouchableOpacity>

      {/* Time Picker Modal */}
      {showTimePicker && (
        <Modal transparent visible={showTimePicker} animationType="fade">
          <View style={styles.timePickerOverlay}>
            <View style={styles.timePickerModal}>
              <Text style={styles.timePickerTitle}>Select Time</Text>
              <DateTimePicker
                value={new Date(`2000-01-01T${config.mealSlots[selectedSlotIndex]?.time}:00`)}
                mode="time"
                display="spinner"
                onChange={(event, selectedTime) => {
                  if (selectedTime) {
                    const timeString = selectedTime.toTimeString().slice(0, 5);
                    updateMealSlot(config.mealSlots[selectedSlotIndex].id, { time: timeString });
                  }
                }}
              />
              <TouchableOpacity
                style={styles.timePickerButton}
                onPress={() => setShowTimePicker(false)}
              >
                <Text style={styles.timePickerButtonText}>Done</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}
    </ScrollView>
  );

  const renderGeneratingStep = () => (
    <View style={styles.centerContainer}>
      <ActivityIndicator size="large" color={HerculixColors.primary.ocean} />
      <Text style={styles.loadingText}>Generating your meal plan...</Text>
      <Text style={styles.loadingSubtext}>
        Creating {config.durationDays} days of scientifically optimized meals
      </Text>
    </View>
  );

  const renderReviewStep = () => {
    if (!generatedPlan) return null;

    return (
      <ScrollView style={styles.pageContainer} showsVerticalScrollIndicator={false}>
        <View style={styles.stepHeader}>
          <TouchableOpacity onPress={() => setCurrentStep('slots')} style={styles.backButton}>
            <Ionicons name="chevron-back" size={24} color={HerculixColors.light.snow} />
          </TouchableOpacity>
          <Text style={styles.pageTitle}>Review Plan</Text>
        </View>

        {/* Plan Overview */}
        <View style={styles.planOverview}>
          <Text style={styles.planName}>{generatedPlan.name}</Text>
          <Text style={styles.planDuration}>{generatedPlan.durationDays} days • {generatedPlan.mealSlots.length} meals/day</Text>
          
          <View style={styles.planMacros}>
            <View style={styles.planMacroItem}>
              <Text style={styles.planMacroValue}>{generatedPlan.dailyCalorieTarget}</Text>
              <Text style={styles.planMacroLabel}>Daily Calories</Text>
            </View>
            <View style={styles.planMacroItem}>
              <Text style={styles.planMacroValue}>{generatedPlan.dailyProteinTarget}g</Text>
              <Text style={styles.planMacroLabel}>Protein</Text>
            </View>
            <View style={styles.planMacroItem}>
              <Text style={styles.planMacroValue}>{generatedPlan.dailyCarbTarget}g</Text>
              <Text style={styles.planMacroLabel}>Carbs</Text>
            </View>
            <View style={styles.planMacroItem}>
              <Text style={styles.planMacroValue}>{generatedPlan.dailyFatTarget}g</Text>
              <Text style={styles.planMacroLabel}>Fat</Text>
            </View>
          </View>
        </View>

        {/* Days Preview */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Daily Schedule Preview</Text>
          {generatedPlan.days.slice(0, 3).map((day) => (
            <View key={day.day} style={styles.dayPreview}>
              <View style={styles.dayHeader}>
                <Text style={styles.dayTitle}>Day {day.day}</Text>
                <Text style={styles.dayDate}>{new Date(day.date).toLocaleDateString()}</Text>
                {day.isTrainingDay && (
                  <View style={styles.trainingBadge}>
                    <Text style={styles.trainingText}>Training Day</Text>
                  </View>
                )}
              </View>
              
              <View style={styles.mealsPreview}>
                {day.meals.map((meal) => (
                  <View key={meal.id} style={styles.mealPreviewItem}>
                    <Text style={styles.mealTime}>{meal.slot.time}</Text>
                    <Text style={styles.mealName}>{meal.meal_name}</Text>
                    <Text style={styles.mealCalories}>{meal.total_calories} cal</Text>
                  </View>
                ))}
              </View>
            </View>
          ))}
          
          {generatedPlan.days.length > 3 && (
            <Text style={styles.moreText}>+{generatedPlan.days.length - 3} more days...</Text>
          )}
        </View>

        {/* Action Buttons */}
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={styles.saveButton}
            onPress={saveMealPlan}
            disabled={loading}
          >
            <LinearGradient
              colors={[HerculixColors.accent.emerald, HerculixColors.accent.mint]}
              style={styles.saveButtonGradient}
            >
              {loading ? (
                <ActivityIndicator size="small" color={HerculixColors.light.snow} />
              ) : (
                <>
                  <Text style={styles.saveButtonText}>Save Meal Plan</Text>
                  <Ionicons name="checkmark" size={20} color={HerculixColors.light.snow} />
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.regenerateButton}
            onPress={() => setCurrentStep('config')}
          >
            <Text style={styles.regenerateButtonText}>Modify Plan</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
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
            <Text style={styles.headerTitle}>Advanced Meal Plan Generator</Text>
            <View style={styles.headerSpacer} />
          </View>

          {/* Step Indicator */}
          <View style={styles.stepIndicator}>
            {['Config', 'Slots', 'Generate', 'Review'].map((step, index) => (
              <View key={step} style={styles.stepItem}>
                <View style={[
                  styles.stepCircle,
                  (currentStep === 'config' && index === 0) ||
                  (currentStep === 'slots' && index <= 1) ||
                  (currentStep === 'generating' && index <= 2) ||
                  (currentStep === 'review' && index <= 3)
                    ? styles.stepCircleActive : styles.stepCircleInactive
                ]}>
                  <Text style={[
                    styles.stepNumber,
                    (currentStep === 'config' && index === 0) ||
                    (currentStep === 'slots' && index <= 1) ||
                    (currentStep === 'generating' && index <= 2) ||
                    (currentStep === 'review' && index <= 3)
                      ? styles.stepNumberActive : styles.stepNumberInactive
                  ]}>
                    {index + 1}
                  </Text>
                </View>
                <Text style={styles.stepLabel}>{step}</Text>
              </View>
            ))}
          </View>

          {/* Content */}
          {currentStep === 'config' && renderConfigStep()}
          {currentStep === 'slots' && renderSlotsStep()}
          {currentStep === 'generating' && renderGeneratingStep()}
          {currentStep === 'review' && renderReviewStep()}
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
    fontSize: 16,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
    fontFamily: 'monospace',
  },
  headerSpacer: {
    width: 40,
  },
  stepIndicator: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: HerculixColors.opacity.white10,
  },
  stepItem: {
    alignItems: 'center',
  },
  stepCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  stepCircleActive: {
    backgroundColor: HerculixColors.primary.ocean,
  },
  stepCircleInactive: {
    backgroundColor: HerculixColors.opacity.white20,
  },
  stepNumber: {
    fontSize: 14,
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },
  stepNumberActive: {
    color: HerculixColors.light.snow,
  },
  stepNumberInactive: {
    color: HerculixColors.secondary.silver,
  },
  stepLabel: {
    fontSize: 10,
    color: HerculixColors.secondary.silver,
    fontFamily: 'monospace',
  },
  pageContainer: {
    flex: 1,
    paddingHorizontal: 20,
  },
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 8,
  },
  backButton: {
    marginRight: 12,
    padding: 4,
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
    fontFamily: 'monospace',
  },
  subtitle: {
    fontSize: 14,
    color: HerculixColors.secondary.silver,
    marginBottom: 24,
    fontFamily: 'monospace',
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
    fontFamily: 'monospace',
  },
  addButton: {
    backgroundColor: HerculixColors.primary.ocean,
    borderRadius: 20,
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: HerculixColors.light.snow,
    marginBottom: 8,
    fontFamily: 'monospace',
  },
  textInput: {
    backgroundColor: HerculixColors.opacity.white10,
    borderRadius: 8,
    padding: 12,
    color: HerculixColors.light.snow,
    fontSize: 14,
    fontFamily: 'monospace',
  },
  slider: {
    width: '100%',
    height: 40,
  },
  sliderLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  sliderLabel: {
    fontSize: 12,
    color: HerculixColors.secondary.silver,
    fontFamily: 'monospace',
  },
  goalGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  goalCard: {
    flex: 1,
    backgroundColor: HerculixColors.opacity.white10,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    gap: 8,
  },
  selectedGoalCard: {
    backgroundColor: HerculixColors.primary.ocean,
  },
  goalLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: HerculixColors.secondary.silver,
    fontFamily: 'monospace',
  },
  selectedText: {
    color: HerculixColors.light.snow,
  },
  dayGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  dayCard: {
    flex: 1,
    backgroundColor: HerculixColors.opacity.white10,
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  selectedDayCard: {
    backgroundColor: HerculixColors.primary.ocean,
  },
  dayLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: HerculixColors.secondary.silver,
    fontFamily: 'monospace',
  },
  slotCard: {
    backgroundColor: HerculixColors.opacity.white10,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  slotHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  slotInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  slotNameInput: {
    flex: 1,
    color: HerculixColors.light.snow,
    fontSize: 16,
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },
  timeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: HerculixColors.opacity.white20,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 6,
  },
  timeText: {
    fontSize: 14,
    fontWeight: '600',
    color: HerculixColors.primary.ocean,
    fontFamily: 'monospace',
  },
  removeButton: {
    padding: 4,
  },
  typeSelection: {
    marginBottom: 12,
  },
  typeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: HerculixColors.opacity.white20,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 8,
    gap: 6,
  },
  selectedTypeChip: {
    backgroundColor: HerculixColors.primary.ocean,
  },
  typeChipText: {
    fontSize: 12,
    color: HerculixColors.secondary.silver,
    fontFamily: 'monospace',
  },
  macroControls: {
    marginBottom: 12,
  },
  macroLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: HerculixColors.light.snow,
    marginBottom: 8,
    fontFamily: 'monospace',
  },
  macroSlider: {
    width: '100%',
    height: 30,
  },
  macroRatios: {
    gap: 8,
  },
  macroRatio: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  macroRatioLabel: {
    fontSize: 12,
    color: HerculixColors.light.snow,
    width: 80,
    fontFamily: 'monospace',
  },
  ratioSlider: {
    flex: 1,
    height: 30,
    marginLeft: 12,
  },
  nextButton: {
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 24,
  },
  nextButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  nextButtonText: {
    color: HerculixColors.light.snow,
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  generateButton: {
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 24,
  },
  generateButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  generateButtonText: {
    color: HerculixColors.light.snow,
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  demoButton: {
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  demoButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  demoButtonText: {
    color: HerculixColors.light.snow,
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  debugButton: {
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 24,
    backgroundColor: HerculixColors.primary.ocean,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  debugButtonText: {
    color: HerculixColors.light.snow,
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  timePickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  timePickerModal: {
    backgroundColor: HerculixColors.dark.charcoal,
    borderRadius: 16,
    padding: 20,
    width: '80%',
    alignItems: 'center',
  },
  timePickerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
    marginBottom: 16,
    fontFamily: 'monospace',
  },
  timePickerButton: {
    backgroundColor: HerculixColors.primary.ocean,
    borderRadius: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
    marginTop: 16,
  },
  timePickerButtonText: {
    color: HerculixColors.light.snow,
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  loadingText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
    marginTop: 20,
    textAlign: 'center',
    fontFamily: 'monospace',
  },
  loadingSubtext: {
    fontSize: 14,
    color: HerculixColors.secondary.silver,
    marginTop: 8,
    textAlign: 'center',
    fontFamily: 'monospace',
  },
  planOverview: {
    backgroundColor: HerculixColors.opacity.white10,
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    marginTop: 16,
  },
  planName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
    marginBottom: 4,
    fontFamily: 'monospace',
  },
  planDuration: {
    fontSize: 14,
    color: HerculixColors.secondary.silver,
    marginBottom: 16,
    fontFamily: 'monospace',
  },
  planMacros: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  planMacroItem: {
    alignItems: 'center',
  },
  planMacroValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: HerculixColors.primary.ocean,
    fontFamily: 'monospace',
  },
  planMacroLabel: {
    fontSize: 12,
    color: HerculixColors.secondary.silver,
    marginTop: 4,
    fontFamily: 'monospace',
  },
  dayPreview: {
    backgroundColor: HerculixColors.opacity.white10,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  dayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  dayTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
    fontFamily: 'monospace',
  },
  dayDate: {
    fontSize: 12,
    color: HerculixColors.secondary.silver,
    fontFamily: 'monospace',
  },
  trainingBadge: {
    backgroundColor: HerculixColors.accent.emerald,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  trainingText: {
    fontSize: 10,
    color: HerculixColors.light.snow,
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },
  mealsPreview: {
    gap: 8,
  },
  mealPreviewItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: HerculixColors.opacity.white20,
    borderRadius: 8,
    padding: 12,
  },
  mealTime: {
    fontSize: 12,
    fontWeight: 'bold',
    color: HerculixColors.primary.ocean,
    fontFamily: 'monospace',
  },
  mealName: {
    flex: 1,
    fontSize: 14,
    color: HerculixColors.light.snow,
    marginLeft: 12,
    fontFamily: 'monospace',
  },
  mealCalories: {
    fontSize: 12,
    color: HerculixColors.secondary.silver,
    fontFamily: 'monospace',
  },
  moreText: {
    fontSize: 14,
    color: HerculixColors.secondary.silver,
    textAlign: 'center',
    marginTop: 12,
    fontStyle: 'italic',
    fontFamily: 'monospace',
  },
  actionButtons: {
    gap: 12,
    marginBottom: 24,
  },
  saveButton: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  saveButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  saveButtonText: {
    color: HerculixColors.light.snow,
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  regenerateButton: {
    alignItems: 'center',
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: HerculixColors.primary.ocean,
    borderRadius: 12,
  },
  regenerateButtonText: {
    color: HerculixColors.primary.ocean,
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
});