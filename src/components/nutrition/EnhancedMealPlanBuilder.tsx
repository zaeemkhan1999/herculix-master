import EnhancedMealPlanBuilderV3 from './EnhancedMealPlanBuilderV3';

// Export the new V3 component as default
export default EnhancedMealPlanBuilderV3;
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
import Slider from '@react-native-community/slider';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { HerculixColors, HerculixGradients } from '../../theme/colors';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../config/supabase';
import { generateMealPlan as generateMealPlanUtil } from '../../lib/nutrition/mealPlanGeneratorClient';

const OPENAI_API_KEY = process.env.EXPO_PUBLIC_OPENAI_API_KEY;

interface EnhancedMealPlanBuilderProps {
  visible: boolean;
  onClose: () => void;
  onPlanCreated?: (planId: string) => void;
}

interface UserStats {
  height_cm: number;
  weight_kg: number;
  age: number;
  gender: string;
  fitness_goal: string;
  fitness_level: string;
  training_frequency_per_week: string;
}

interface MealPlanConfig {
  planName: string;
  goalType: 'cut' | 'bulk' | 'maintain' | 'recomp';
  durationDays: number;
  targetCalories: number;
  targetProtein: number;
  targetCarbs: number;
  targetFat: number;
  mealsPerDay: number;
  dietaryRestrictions: string[];
  mealTimingStrategy: 'standard' | 'intermittent_fasting' | 'pre_post_workout';
  budgetLevel: 'low' | 'medium' | 'high';
  cookingSkill: 'beginner' | 'intermediate' | 'advanced';
  prepTime: number; // minutes per day
  customRequests: string;
}

const GOAL_TYPES = [
  { 
    id: 'cut', 
    label: 'Cut', 
    description: 'Lose fat while preserving muscle', 
    icon: 'trending-down', 
    color: HerculixColors.accent.amber,
    calorieAdjustment: -0.2,
    proteinMultiplier: 1.2
  },
  { 
    id: 'bulk', 
    label: 'Lean Bulk', 
    description: 'Gain muscle with minimal fat', 
    icon: 'trending-up', 
    color: HerculixColors.accent.emerald,
    calorieAdjustment: 0.1,
    proteinMultiplier: 1.0
  },
  { 
    id: 'maintain', 
    label: 'Maintain', 
    description: 'Maintain current physique', 
    icon: 'remove', 
    color: HerculixColors.primary.ocean,
    calorieAdjustment: 0,
    proteinMultiplier: 1.0
  },
  { 
    id: 'recomp', 
    label: 'Recomp', 
    description: 'Lose fat and gain muscle simultaneously', 
    icon: 'sync', 
    color: HerculixColors.accent.sunset,
    calorieAdjustment: -0.05,
    proteinMultiplier: 1.3
  },
];

const DIETARY_RESTRICTIONS = [
  { id: 'none', label: 'No Restrictions', icon: 'checkmark-circle' },
  { id: 'vegetarian', label: 'Vegetarian', icon: 'leaf' },
  { id: 'vegan', label: 'Vegan', icon: 'leaf-outline' },
  { id: 'keto', label: 'Ketogenic', icon: 'flame' },
  { id: 'paleo', label: 'Paleo', icon: 'fitness' },
  { id: 'gluten_free', label: 'Gluten Free', icon: 'close-circle' },
  { id: 'dairy_free', label: 'Dairy Free', icon: 'close-circle-outline' },
  { id: 'nut_free', label: 'Nut Allergies', icon: 'warning' },
];

// Supplement preferences removed as no longer tracked

const MEAL_TIMING_STRATEGIES = [
  { 
    id: 'standard', 
    label: 'Standard Eating', 
    description: '5-6 meals throughout the day',
    meals: 5
  },
  { 
    id: 'intermittent_fasting', 
    label: 'Intermittent Fasting', 
    description: '16:8 or 18:6 eating window',
    meals: 3
  },
  { 
    id: 'pre_post_workout', 
    label: 'Workout-Centered', 
    description: 'Meals timed around workouts',
    meals: 4
  },
];

export default function EnhancedMealPlanBuilder({ 
  visible, 
  onClose, 
  onPlanCreated 
}: EnhancedMealPlanBuilderProps) {
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [userStats, setUserStats] = useState<UserStats | null>(null);
  const [config, setConfig] = useState<MealPlanConfig>({
    planName: '',
    goalType: 'maintain',
    durationDays: 7,
    targetCalories: 2000,
    targetProtein: 150,
    targetCarbs: 250,
    targetFat: 67,
    mealsPerDay: 5,
    dietaryRestrictions: [],

    mealTimingStrategy: 'standard',
    budgetLevel: 'medium',
    cookingSkill: 'intermediate',
    prepTime: 60,
    customRequests: '',
  });

  useEffect(() => {
    if (visible) {
      loadUserData();
    }
  }, [visible]);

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

      // Calculate age
      const age = userData.date_of_birth 
        ? new Date().getFullYear() - new Date(userData.date_of_birth).getFullYear()
        : 25;

      setUserStats({
        height_cm: userData.height_cm || 175,
        weight_kg: userData.weight_kg || 70,
        age,
        gender: userData.gender || 'male',
        fitness_goal: userData.fitness_goal || 'increase_muscle_mass',
        fitness_level: userData.fitness_level || 'intermediate',
        training_frequency_per_week: userData.training_frequency_per_week || '4',
      });

      // Load existing macro goals
      const { data: macroData } = await supabase
        .from('user_macro_goals')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (macroData) {
        setConfig(prev => ({
          ...prev,
          targetCalories: macroData.calories_goal,
          targetProtein: macroData.protein_goal,
          targetCarbs: macroData.carbs_goal,
          targetFat: macroData.fat_goal,
        }));
      } else {
        // Calculate macros based on user stats
        calculateMacrosFromStats();
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  const calculateMacrosFromStats = () => {
    if (!userStats) return;

    // Calculate BMR using Mifflin-St Jeor equation
    let bmr;
    if (userStats.gender === 'male') {
      bmr = 10 * userStats.weight_kg + 6.25 * userStats.height_cm - 5 * userStats.age + 5;
    } else {
      bmr = 10 * userStats.weight_kg + 6.25 * userStats.height_cm - 5 * userStats.age - 161;
    }

    // Activity multiplier based on training frequency
    const activityMultipliers: { [key: string]: number } = {
      '1': 1.375, '2': 1.375, '3': 1.55, '4': 1.55, '5': 1.725, '6': 1.725, '7': 1.9
    };

    const activityLevel = activityMultipliers[userStats.training_frequency_per_week] || 1.55;
    const tdee = bmr * activityLevel;

    // Adjust calories based on goal
    const goalType = GOAL_TYPES.find(g => g.id === config.goalType);
    const adjustedCalories = Math.round(tdee * (1 + (goalType?.calorieAdjustment || 0)));

    // Calculate macros for bodybuilding/fitness
    const proteinPerKg = goalType?.proteinMultiplier || 1.0;
    let protein, carbs, fat;

    if (config.goalType === 'cut') {
      protein = Math.round(userStats.weight_kg * 2.2 * proteinPerKg); // Higher protein for cutting
      fat = Math.round(userStats.weight_kg * 0.8); // Lower fat
      carbs = Math.round((adjustedCalories - (protein * 4) - (fat * 9)) / 4);
    } else if (config.goalType === 'bulk') {
      protein = Math.round(userStats.weight_kg * 1.8 * proteinPerKg); // Adequate protein for bulking
      fat = Math.round(userStats.weight_kg * 1.0); // Moderate fat
      carbs = Math.round((adjustedCalories - (protein * 4) - (fat * 9)) / 4);
    } else if (config.goalType === 'recomp') {
      protein = Math.round(userStats.weight_kg * 2.4 * proteinPerKg); // Very high protein for recomp
      fat = Math.round(userStats.weight_kg * 0.9);
      carbs = Math.round((adjustedCalories - (protein * 4) - (fat * 9)) / 4);
    } else {
      protein = Math.round(userStats.weight_kg * 2.0 * proteinPerKg); // Standard maintenance
      fat = Math.round(userStats.weight_kg * 1.0);
      carbs = Math.round((adjustedCalories - (protein * 4) - (fat * 9)) / 4);
    }

    setConfig(prev => ({
      ...prev,
      targetCalories: adjustedCalories,
      targetProtein: protein,
      targetCarbs: Math.max(carbs, 100), // Minimum carbs for brain function
      targetFat: fat,
    }));
  };

  useEffect(() => {
    if (userStats) {
      calculateMacrosFromStats();
    }
  }, [config.goalType, userStats]);

  const handleNext = () => {
    if (step < 4) {
      setStep(step + 1);
    } else {
      generateMealPlan();
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
    } else {
      onClose();
    }
  };

  const createScheduledMeals = async (mealPlanId: string, mealPlanData: any) => {
    try {
      if (!mealPlanData || !Array.isArray(mealPlanData.daily_schedules)) {
        console.error('Invalid meal plan data structure:', mealPlanData);
        throw new Error('Invalid meal plan data structure');
      }

      const startDate = new Date();
      const scheduledMeals = [];

      // Process each day's meals
      for (let dayOffset = 0; dayOffset < config.durationDays; dayOffset++) {
        const currentDate = new Date(startDate);
        currentDate.setDate(currentDate.getDate() + dayOffset);
        const dateStr = currentDate.toISOString().split('T')[0];

        // Get the day's schedule (use modulo to repeat the schedule if needed)
        const daySchedule = mealPlanData.daily_schedules[dayOffset % mealPlanData.daily_schedules.length];
        
        if (!daySchedule || !Array.isArray(daySchedule.meals)) {
          console.error(`Invalid day schedule for day ${dayOffset + 1}:`, daySchedule);
          continue; // Skip this day but continue with others
        }

        // Process each meal for the day
        for (const meal of daySchedule.meals) {
          if (!meal || typeof meal.meal_type !== 'string' || !meal.time) {
            console.error(`Invalid meal data:`, meal);
            continue; // Skip this meal but continue with others
          }

          scheduledMeals.push({
            meal_plan_id: mealPlanId,
            date: dateStr,
            meal_type: meal.meal_type,
            scheduled_time: `${dateStr}T${meal.time}`,
            name: meal.meal_name || `${meal.meal_type.charAt(0).toUpperCase() + meal.meal_type.slice(1)} Meal`,
            foods: meal.foods || [],
            supplements: meal.supplements || [],
            macros: meal.meal_totals || {
              calories: 0,
              protein: 0,
              carbs: 0,
              fat: 0
            },
            prep_instructions: meal.prep_instructions || meal.instructions || meal.meal_description || '',
            timing_notes: meal.timing_notes || '',
            is_completed: false
          });
        }
      }

      // Batch insert all scheduled meals
      if (scheduledMeals.length > 0) {
        const { data: insertedMeals, error: insertError } = await supabase
          .from('scheduled_meals')
          .insert(scheduledMeals)
          .select();

        if (insertError) {
          console.error('Error inserting scheduled meals:', insertError);
          throw insertError;
        }

        return insertedMeals;
      } else {
        throw new Error('No valid meals were generated');
      }
    } catch (error) {
      console.error('Error creating scheduled meals:', error);
      throw error;
    }
  };

  const generateMealPlan = async (confirmDeletion: boolean = false) => {
    if (!user || !userStats) return;

    setLoading(true);
    try {
      if (!confirmDeletion) {
        Alert.alert(
          '🤖 AI Chef Working',
          'Creating your personalized meal plan... This will take a few seconds.',
          [{ text: 'Got it!' }]
        );
      }

      // Create the meal plan with edge function
      const mealPlanData = await generateMealPlanUtil({
        durationDays: config.durationDays,
        mealsPerDay: config.mealsPerDay,
        targetCalories: config.targetCalories,
        targetProtein: config.targetProtein,
        targetCarbs: config.targetCarbs,
        targetFat: config.targetFat,
        dietaryRestrictions: config.dietaryRestrictions,
        mealTimingStrategy: config.mealTimingStrategy as 'regular' | 'intermittent_fasting' | 'pre_post_workout' | 'early_training' | 'late_training',
        trainingDays: [2, 4, 6], // TODO: Get from user preferences
        userStats: {
          weight_kg: userStats.weight_kg,
          height_cm: userStats.height_cm,
          age: userStats.age,
          gender: userStats.gender,
          fitness_level: userStats.fitness_level
        },
        goalType: config.goalType as 'muscle_gain' | 'fat_loss' | 'maintenance',
        planName: config.planName,
        // confirmDeletion is passed separately to the edge function
      });

      if (!mealPlanData) {
        throw new Error('No meal plan data returned from generator');
      }
      
      // Edge function already saves to database, just get the plan ID
      const mealPlanId = mealPlanData.plan_id;
      
      // Create scheduled meals for each day using the plan ID from edge function
      await createScheduledMeals(mealPlanId, mealPlanData);

      Alert.alert(
        'Success!',
        `Your ${config.durationDays}-day scientifically-optimized meal plan has been created!`,
        [
          {
            text: 'OK',
            onPress: () => {
              onPlanCreated?.(mealPlanId);
              onClose();
            },
          },
        ]
      );
    } catch (error: any) {
      console.error('Error creating meal plan:', error);
      
      // Check if error is about existing plans
      if (error.message && error.message.startsWith('EXISTING_PLANS:')) {
        const existingPlanNames = error.message.replace('EXISTING_PLANS:', '');
        setLoading(false); // Stop loading before showing alert
        
        Alert.alert(
          '⚠️ Replace Existing Meal Plan?',
          `You already have an active meal plan: "${existingPlanNames}"\n\nGenerating a new plan will permanently delete your current one. This action cannot be undone.`,
          [
            {
              text: 'Keep Current',
              style: 'cancel',
              onPress: () => setLoading(false),
            },
            {
              text: 'Replace Plan',
              style: 'destructive',
              onPress: () => generateMealPlan(true), // Retry with confirmation
            },
          ]
        );
        return; // Don't set loading to false again
      }
      
      const userMessage = 'Failed to create meal plan. Please try again.';
      const errorMessage = error.message || 'Unknown error occurred';
      Alert.alert(
        'Error Creating Meal Plan', 
        `${userMessage}\n\nTechnical details: ${errorMessage}`
      );
    } finally {
      setLoading(false);
    }
  };

  const toggleDietaryRestriction = (restrictionId: string) => {
    setConfig(prev => ({
      ...prev,
      dietaryRestrictions: prev.dietaryRestrictions.includes(restrictionId)
        ? prev.dietaryRestrictions.filter(id => id !== restrictionId)
        : [...prev.dietaryRestrictions, restrictionId],
    }));
  };

  // Supplement preferences removed

  const renderStep1 = () => (
    <ScrollView style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Physique Goal</Text>
      <Text style={styles.stepSubtitle}>Choose your primary body composition goal</Text>
      
      <View style={styles.goalContainer}>
        {GOAL_TYPES.map((goal) => (
          <TouchableOpacity
            key={goal.id}
            style={[
              styles.goalCard,
              config.goalType === goal.id && styles.selectedCard
            ]}
            onPress={() => setConfig(prev => ({ ...prev, goalType: goal.id as any }))}
          >
            <LinearGradient
              colors={config.goalType === goal.id 
                ? [goal.color, HerculixColors.opacity.white20]
                : [HerculixColors.opacity.white10, HerculixColors.opacity.white10]
              }
              style={styles.goalCardGradient}
            >
              <Ionicons name={goal.icon as any} size={32} color={goal.color} />
              <Text style={[styles.goalLabel, config.goalType === goal.id && styles.selectedText]}>
                {goal.label}
              </Text>
              <Text style={[styles.goalDescription, config.goalType === goal.id && styles.selectedSubtext]}>
                {goal.description}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        ))}
      </View>

      {userStats && (
        <View style={styles.statsPreview}>
          <Text style={styles.statsTitle}>Your Calculated Targets</Text>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{config.targetCalories}</Text>
              <Text style={styles.statLabel}>Calories</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{config.targetProtein}g</Text>
              <Text style={styles.statLabel}>Protein</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{config.targetCarbs}g</Text>
              <Text style={styles.statLabel}>Carbs</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{config.targetFat}g</Text>
              <Text style={styles.statLabel}>Fat</Text>
            </View>
          </View>
        </View>
      )}
    </ScrollView>
  );

  const renderStep2 = () => (
    <ScrollView style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Dietary Preferences</Text>
      <Text style={styles.stepSubtitle}>Select any dietary restrictions or preferences</Text>
      
      <View style={styles.optionsContainer}>
        {DIETARY_RESTRICTIONS.map((restriction) => (
          <TouchableOpacity
            key={restriction.id}
            style={[
              styles.optionCard,
              config.dietaryRestrictions.includes(restriction.id) && styles.selectedCard
            ]}
            onPress={() => toggleDietaryRestriction(restriction.id)}
          >
            <Ionicons 
              name={restriction.icon as any} 
              size={24} 
              color={config.dietaryRestrictions.includes(restriction.id) 
                ? HerculixColors.accent.emerald 
                : HerculixColors.secondary.silver
              } 
            />
            <Text style={[
              styles.optionText,
              config.dietaryRestrictions.includes(restriction.id) && styles.selectedText
            ]}>
              {restriction.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Supplement preferences section removed */}
    </ScrollView>
  );

  const renderStep3 = () => (
    <ScrollView style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Meal Structure</Text>
      <Text style={styles.stepSubtitle}>Customize your meal timing and structure</Text>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Meal Timing Strategy</Text>
        {MEAL_TIMING_STRATEGIES.map((strategy) => (
          <TouchableOpacity
            key={strategy.id}
            style={[
              styles.strategyCard,
              config.mealTimingStrategy === strategy.id && styles.selectedCard
            ]}
            onPress={() => setConfig(prev => ({ 
              ...prev, 
              mealTimingStrategy: strategy.id as any,
              mealsPerDay: strategy.meals
            }))}
          >
            <Text style={[
              styles.strategyLabel,
              config.mealTimingStrategy === strategy.id && styles.selectedText
            ]}>
              {strategy.label}
            </Text>
            <Text style={[
              styles.strategyDescription,
              config.mealTimingStrategy === strategy.id && styles.selectedSubtext
            ]}>
              {strategy.description}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Plan Duration: {config.durationDays} days</Text>
        <Slider
          style={styles.slider}
          minimumValue={1}
          maximumValue={14}
          step={1}
          value={config.durationDays}
          onValueChange={(value) => setConfig(prev => ({ ...prev, durationDays: value }))}
          minimumTrackTintColor={HerculixColors.primary.ocean}
          maximumTrackTintColor={HerculixColors.secondary.silver}
          thumbTintColor={HerculixColors.primary.ocean}
        />
        <View style={styles.sliderLabels}>
          <Text style={styles.sliderLabel}>1 day</Text>
          <Text style={styles.sliderLabel}>14 days</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Daily Prep Time: {config.prepTime} minutes</Text>
        <Slider
          style={styles.slider}
          minimumValue={15}
          maximumValue={120}
          step={15}
          value={config.prepTime}
          onValueChange={(value) => setConfig(prev => ({ ...prev, prepTime: value }))}
          minimumTrackTintColor={HerculixColors.primary.ocean}
          maximumTrackTintColor={HerculixColors.secondary.silver}
          thumbTintColor={HerculixColors.primary.ocean}
        />
        <View style={styles.sliderLabels}>
          <Text style={styles.sliderLabel}>15 min</Text>
          <Text style={styles.sliderLabel}>2 hours</Text>
        </View>
      </View>
    </ScrollView>
  );

  const renderStep4 = () => (
    <ScrollView style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Final Details</Text>
      <Text style={styles.stepSubtitle}>Add any custom requirements and finalize your plan</Text>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Plan Name</Text>
        <TextInput
          style={styles.textInput}
          value={config.planName}
          onChangeText={(text) => setConfig(prev => ({ ...prev, planName: text }))}
          placeholder={`${config.goalType.charAt(0).toUpperCase() + config.goalType.slice(1)} Meal Plan`}
          placeholderTextColor={HerculixColors.secondary.silver}
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Cooking Skill Level</Text>
        <View style={styles.skillContainer}>
          {['beginner', 'intermediate', 'advanced'].map((skill) => (
            <TouchableOpacity
              key={skill}
              style={[
                styles.skillCard,
                config.cookingSkill === skill && styles.selectedCard
              ]}
              onPress={() => setConfig(prev => ({ ...prev, cookingSkill: skill as any }))}
            >
              <Text style={[
                styles.skillText,
                config.cookingSkill === skill && styles.selectedText
              ]}>
                {skill.charAt(0).toUpperCase() + skill.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Budget Level</Text>
        <View style={styles.skillContainer}>
          {['low', 'medium', 'high'].map((budget) => (
            <TouchableOpacity
              key={budget}
              style={[
                styles.skillCard,
                config.budgetLevel === budget && styles.selectedCard
              ]}
              onPress={() => setConfig(prev => ({ ...prev, budgetLevel: budget as any }))}
            >
              <Text style={[
                styles.skillText,
                config.budgetLevel === budget && styles.selectedText
              ]}>
                {budget.charAt(0).toUpperCase() + budget.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Custom Requirements</Text>
        <TextInput
          style={styles.textArea}
          value={config.customRequests}
          onChangeText={(text) => setConfig(prev => ({ ...prev, customRequests: text }))}
          placeholder="Any specific foods, allergies, preferences, or requests... (e.g., 'Include more fish', 'No breakfast cereals', 'Extra vegetables')"
          placeholderTextColor={HerculixColors.secondary.silver}
          multiline
          numberOfLines={4}
        />
      </View>
    </ScrollView>
  );

  const getStepContent = () => {
    switch (step) {
      case 1: return renderStep1();
      case 2: return renderStep2();
      case 3: return renderStep3();
      case 4: return renderStep4();
      default: return renderStep1();
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <LinearGradient colors={HerculixGradients.dark as any} style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={handleBack} style={styles.backButton}>
              <Ionicons 
                name={step === 1 ? "close" : "chevron-back"} 
                size={24} 
                color={HerculixColors.light.snow} 
              />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Enhanced Meal Plan</Text>
            <TouchableOpacity 
              onPress={handleNext} 
              style={[styles.nextButton, loading && styles.nextButtonDisabled]}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color={HerculixColors.light.snow} />
              ) : (
                <Text style={styles.nextButtonText}>
                  {step === 4 ? 'Generate' : 'Next'}
                </Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Progress Indicator */}
          <View style={styles.progressContainer}>
            {[1, 2, 3, 4].map((stepNumber) => (
              <View key={stepNumber} style={styles.progressStep}>
                <View style={[
                  styles.progressDot,
                  stepNumber <= step && styles.progressDotActive
                ]} />
                {stepNumber < 4 && (
                  <View style={[
                    styles.progressLine,
                    stepNumber < step && styles.progressLineActive
                  ]} />
                )}
              </View>
            ))}
          </View>

          {/* Step Content */}
          <View style={styles.content}>
            {getStepContent()}
          </View>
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
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
    fontFamily: 'monospace',
  },
  nextButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: HerculixColors.primary.ocean,
    borderRadius: 20,
  },
  nextButtonDisabled: {
    opacity: 0.5,
  },
  nextButtonText: {
    color: HerculixColors.light.snow,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  progressStep: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  progressDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: HerculixColors.secondary.silver,
  },
  progressDotActive: {
    backgroundColor: HerculixColors.primary.ocean,
  },
  progressLine: {
    width: 40,
    height: 2,
    backgroundColor: HerculixColors.secondary.silver,
  },
  progressLineActive: {
    backgroundColor: HerculixColors.primary.ocean,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  stepContainer: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
    marginBottom: 8,
    fontFamily: 'monospace',
  },
  stepSubtitle: {
    fontSize: 16,
    color: HerculixColors.secondary.silver,
    marginBottom: 24,
    fontFamily: 'monospace',
  },
  goalContainer: {
    gap: 12,
  },
  goalCard: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  selectedCard: {
    borderWidth: 2,
    borderColor: HerculixColors.primary.ocean,
  },
  goalCardGradient: {
    padding: 20,
    alignItems: 'center',
  },
  goalLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
    marginTop: 12,
    fontFamily: 'monospace',
  },
  goalDescription: {
    fontSize: 14,
    color: HerculixColors.secondary.silver,
    textAlign: 'center',
    marginTop: 4,
    fontFamily: 'monospace',
  },
  selectedText: {
    color: HerculixColors.light.snow,
  },
  selectedSubtext: {
    color: HerculixColors.opacity.white80,
  },
  statsPreview: {
    backgroundColor: HerculixColors.opacity.white10,
    borderRadius: 16,
    padding: 20,
    marginTop: 24,
  },
  statsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
    marginBottom: 16,
    textAlign: 'center',
    fontFamily: 'monospace',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: HerculixColors.primary.ocean,
    fontFamily: 'monospace',
  },
  statLabel: {
    fontSize: 12,
    color: HerculixColors.secondary.silver,
    marginTop: 4,
    fontFamily: 'monospace',
  },
  optionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: HerculixColors.opacity.white10,
    borderRadius: 12,
    padding: 12,
    minWidth: '45%',
  },
  optionText: {
    fontSize: 14,
    color: HerculixColors.secondary.silver,
    marginLeft: 8,
    fontFamily: 'monospace',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
    marginBottom: 16,
    fontFamily: 'monospace',
  },
  section: {
    marginBottom: 24,
  },
  strategyCard: {
    backgroundColor: HerculixColors.opacity.white10,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  strategyLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
    fontFamily: 'monospace',
  },
  strategyDescription: {
    fontSize: 14,
    color: HerculixColors.secondary.silver,
    marginTop: 4,
    fontFamily: 'monospace',
  },
  slider: {
    width: '100%',
    height: 40,
  },
  sliderThumb: {
    backgroundColor: HerculixColors.primary.ocean,
    width: 20,
    height: 20,
  },
  sliderLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  sliderLabel: {
    fontSize: 12,
    color: HerculixColors.secondary.silver,
    fontFamily: 'monospace',
  },
  textInput: {
    backgroundColor: HerculixColors.opacity.white10,
    borderRadius: 12,
    padding: 16,
    color: HerculixColors.light.snow,
    fontSize: 16,
    fontFamily: 'monospace',
  },
  skillContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  skillCard: {
    flex: 1,
    backgroundColor: HerculixColors.opacity.white10,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  skillText: {
    fontSize: 14,
    color: HerculixColors.secondary.silver,
    fontFamily: 'monospace',
  },
  textArea: {
    backgroundColor: HerculixColors.opacity.white10,
    borderRadius: 12,
    padding: 16,
    color: HerculixColors.light.snow,
    fontSize: 14,
    fontFamily: 'monospace',
    height: 100,
    textAlignVertical: 'top',
  },
}); 