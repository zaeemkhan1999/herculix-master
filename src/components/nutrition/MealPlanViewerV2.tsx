import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  SafeAreaView,
  FlatList,
  Dimensions,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Theme } from '../../theme';
import { HCard, HButton, HChip, HProgressRing } from '../ui';
import { useAuth } from '../../contexts/AuthContext';
import { getUserMealPlans, getMealPlanById } from '../../lib/nutrition/mealPlanIntegration';
import MealDetailModalV2 from './MealDetailModalV2';

const { width, height } = Dimensions.get('window');

interface MealPlanViewerProps {
  visible: boolean;
  onClose: () => void;
  selectedPlanId?: string;
}

interface MealPlan {
  id: string;
  plan_name: string;
  description: string;
  duration_days: number;
  start_date: string;
  end_date: string;
  status: string;
  total_calories_per_day: number;
  meals_per_day: number;
  plan_structure: any;
  created_at: string;
  meal_plan_meals: MealPlanItem[];
}

interface MealPlanItem {
  id: string;
  day_number: number;
  meal_type: string;
  meal_name: string;
  meal_description: string;
  ingredients: any[];
  instructions: string;
  prep_time_minutes: number;
  cook_time_minutes: number;
  servings: number;
  nutrition_info: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
  meal_plan_meals?: {
    calories: number;
    protein_grams: number;
    carbs_grams: number;
    fat_grams: number;
    prep_time_minutes: number;
    instructions: string;
    ingredients: any[];
    bodybuilder_benefits?: string;
    prep_instructions?: string;
  };
}

const MEAL_TYPE_COLORS = {
  breakfast: Theme.colors.accent.warning,
  lunch: Theme.colors.accent.success,
  dinner: Theme.colors.primary[500],
  snack: Theme.colors.accent.info,
};

const MEAL_TYPE_ICONS = {
  breakfast: 'sunny',
  lunch: 'restaurant',
  dinner: 'moon',
  snack: 'nutrition',
};

function MealPlanViewerV2({ visible, onClose, selectedPlanId }: MealPlanViewerProps) {
  const { user } = useAuth();
  const [mealPlans, setMealPlans] = useState<MealPlan[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<MealPlan | null>(null);
  const [selectedMeal, setSelectedMeal] = useState<MealPlanItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [currentDay, setCurrentDay] = useState(1);
  const [showMealDetail, setShowMealDetail] = useState(false);

  useEffect(() => {
    if (visible && user) {
      loadMealPlans();
    }
  }, [visible, user]);

  useEffect(() => {
    if (selectedPlanId && mealPlans.length > 0) {
      const plan = mealPlans.find(p => p.id === selectedPlanId);
      if (plan) {
        setSelectedPlan(plan);
      }
    }
  }, [selectedPlanId, mealPlans]);

  const loadMealPlans = async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      const plans = await getUserMealPlans(user.id);
      
      if (plans && plans.length > 0) {
        // Load full details for each plan
        const fullPlans = await Promise.all(
          plans.map(async (plan) => {
            const fullPlan = await getMealPlanById(plan.id);
            return fullPlan || plan;
          })
        );
        
        setMealPlans(fullPlans);
        
        if (!selectedPlan && fullPlans.length > 0) {
          setSelectedPlan(fullPlans[0]);
        }
      }
    } catch (error) {
      console.error('Error loading meal plans:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadMealPlans();
    setRefreshing(false);
  };

  const handleMealPress = (meal: MealPlanItem) => {
    const enrichedMeal = {
      ...meal,
      nutrition_info: meal.meal_plan_meals ? {
        calories: meal.meal_plan_meals.calories,
        protein: meal.meal_plan_meals.protein_grams,
        carbs: meal.meal_plan_meals.carbs_grams,
        fat: meal.meal_plan_meals.fat_grams,
      } : meal.nutrition_info,
      prep_time_minutes: meal.meal_plan_meals?.prep_time_minutes || meal.prep_time_minutes,
      instructions: meal.meal_plan_meals?.instructions || meal.instructions,
      prep_instructions: meal.meal_plan_meals?.prep_instructions,
      bodybuilder_benefits: meal.meal_plan_meals?.bodybuilder_benefits,
    };
    
    setSelectedMeal(enrichedMeal);
    setShowMealDetail(true);
  };

  const getDayProgress = () => {
    if (!selectedPlan) return 0;
    const today = new Date();
    const startDate = new Date(selectedPlan.start_date);
    const daysPassed = Math.floor((today.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
    return Math.min(100, (daysPassed / selectedPlan.duration_days) * 100);
  };

  const renderPlanCard = (plan: MealPlan) => {
    const isActive = selectedPlan?.id === plan.id;
    const progress = getDayProgress();
    
    return (
      <TouchableOpacity
        key={plan.id}
        onPress={() => setSelectedPlan(plan)}
        activeOpacity={0.8}
      >
        <HCard
          variant={isActive ? 'gradient' : 'elevated'}
          gradientColors={isActive ? Theme.colors.gradients.primary : undefined}
          style={styles.planCard}
        >
          <View style={styles.planHeader}>
            <View>
              <Text style={[styles.planName, isActive && styles.activePlanText]}>
                {plan.plan_name}
              </Text>
              <Text style={[styles.planDescription, isActive && styles.activePlanText]}>
                {plan.description}
              </Text>
            </View>
            {isActive && (
              <HProgressRing
                progress={progress}
                size={50}
                strokeWidth={5}
                color={Theme.colors.text.primary}
                backgroundColor="rgba(255,255,255,0.3)"
                showPercentage={false}
                label={`${Math.floor(progress)}%`}
              />
            )}
          </View>
          
          <View style={styles.planStats}>
            <View style={styles.planStat}>
              <Ionicons
                name="calendar"
                size={16}
                color={isActive ? Theme.colors.primary[500] : Theme.colors.text.secondary}
              />
              <Text style={[styles.planStatText, isActive && styles.activePlanText]}>
                {plan.duration_days} days
              </Text>
            </View>
            <View style={styles.planStat}>
              <Ionicons
                name="flame"
                size={16}
                color={isActive ? Theme.colors.primary[500] : Theme.colors.text.secondary}
              />
              <Text style={[styles.planStatText, isActive && styles.activePlanText]}>
                {plan.total_calories_per_day} cal/day
              </Text>
            </View>
            <View style={styles.planStat}>
              <Ionicons
                name="restaurant"
                size={16}
                color={isActive ? Theme.colors.primary[500] : Theme.colors.text.secondary}
              />
              <Text style={[styles.planStatText, isActive && styles.activePlanText]}>
                {plan.meals_per_day} meals
              </Text>
            </View>
          </View>
        </HCard>
      </TouchableOpacity>
    );
  };

  const renderMealCard = (meal: MealPlanItem) => {
    const mealTypeColor = MEAL_TYPE_COLORS[meal.meal_type as keyof typeof MEAL_TYPE_COLORS] || Theme.colors.primary[500];
    const mealIcon = MEAL_TYPE_ICONS[meal.meal_type as keyof typeof MEAL_TYPE_ICONS] || 'restaurant';
    const nutrition = meal.meal_plan_meals || meal.nutrition_info;
    
    return (
      <TouchableOpacity
        key={meal.id}
        onPress={() => handleMealPress(meal)}
        activeOpacity={0.8}
      >
        <HCard variant="elevated" style={styles.mealCard}>
          <View style={styles.mealHeader}>
            <View style={[styles.mealTypeIcon, { backgroundColor: mealTypeColor + '20' }]}>
              <Ionicons name={mealIcon as any} size={24} color={mealTypeColor} />
            </View>
            <View style={styles.mealInfo}>
              <Text style={styles.mealType}>
                {meal.meal_type.charAt(0).toUpperCase() + meal.meal_type.slice(1)}
              </Text>
              <Text style={styles.mealName} numberOfLines={1}>
                {meal.meal_name}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={Theme.colors.text.tertiary} />
          </View>
          
          <View style={styles.mealNutrition}>
            <View style={styles.nutritionItem}>
              <Text style={styles.nutritionValue}>{nutrition?.calories || 0}</Text>
              <Text style={styles.nutritionLabel}>cal</Text>
            </View>
            <View style={styles.nutritionDivider} />
            <View style={styles.nutritionItem}>
              <Text style={styles.nutritionValue}>{nutrition?.protein_grams || nutrition?.protein || 0}g</Text>
              <Text style={styles.nutritionLabel}>protein</Text>
            </View>
            <View style={styles.nutritionDivider} />
            <View style={styles.nutritionItem}>
              <Text style={styles.nutritionValue}>{nutrition?.carbs_grams || nutrition?.carbs || 0}g</Text>
              <Text style={styles.nutritionLabel}>carbs</Text>
            </View>
            <View style={styles.nutritionDivider} />
            <View style={styles.nutritionItem}>
              <Text style={styles.nutritionValue}>{nutrition?.fat_grams || nutrition?.fat || 0}g</Text>
              <Text style={styles.nutritionLabel}>fats</Text>
            </View>
          </View>
          
          {meal.meal_description && (
            <Text style={styles.mealDescription} numberOfLines={2}>
              {meal.meal_description}
            </Text>
          )}
        </HCard>
      </TouchableOpacity>
    );
  };

  const renderDaySelector = () => {
    if (!selectedPlan) return null;
    
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.daySelector}
        contentContainerStyle={styles.daySelectorContent}
      >
        {Array.from({ length: selectedPlan.duration_days }, (_, i) => i + 1).map(day => (
          <TouchableOpacity
            key={day}
            style={[
              styles.dayButton,
              currentDay === day && styles.selectedDayButton,
            ]}
            onPress={() => setCurrentDay(day)}
          >
            <Text style={styles.dayLabel}>Day</Text>
            <Text style={[
              styles.dayNumber,
              currentDay === day && styles.selectedDayText,
            ]}>
              {day}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    );
  };

      const currentDayMeals = selectedPlan?.meal_plan_meals?.filter(
    meal => meal.day_number === currentDay
  ) || [];

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={Theme.colors.text.primary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Meal Plans</Text>
          <TouchableOpacity style={styles.addButton}>
            <Ionicons name="add" size={24} color={Theme.colors.primary[500]} />
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={Theme.colors.primary[500]} />
          </View>
        ) : mealPlans.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="restaurant-outline" size={64} color={Theme.colors.text.tertiary} />
            <Text style={styles.emptyTitle}>No Meal Plans Yet</Text>
            <Text style={styles.emptyDescription}>
              Create your first meal plan to start tracking your nutrition
            </Text>
            <HButton
              title="Create Meal Plan"
              variant="gradient"
              size="medium"
              onPress={onClose}
              style={styles.createButton}
            />
          </View>
        ) : (
          <>
            {/* Plan Selector */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.planSelector}
              contentContainerStyle={styles.planSelectorContent}
            >
              {mealPlans.map(renderPlanCard)}
            </ScrollView>

            {/* Day Selector */}
            {renderDaySelector()}

            {/* Meals List */}
            <ScrollView
              style={styles.mealsContainer}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.mealsContent}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={onRefresh}
                  tintColor={Theme.colors.primary[500]}
                />
              }
            >
              <View style={styles.dayHeader}>
                <Text style={styles.dayTitle}>Day {currentDay} Meals</Text>
                <HChip
                  label={`${currentDayMeals.length} meals`}
                  size="small"
                  variant="filled"
                  color="primary"
                />
              </View>

              {currentDayMeals.length === 0 ? (
                <HCard variant="outlined" style={styles.noMealsCard}>
                  <Text style={styles.noMealsText}>No meals planned for this day</Text>
                </HCard>
              ) : (
                currentDayMeals.map(renderMealCard)
              )}
            </ScrollView>
          </>
        )}

        {/* Meal Detail Modal */}
        {selectedMeal && (
          <MealDetailModalV2
            visible={showMealDetail}
            onClose={() => {
              setShowMealDetail(false);
              setSelectedMeal(null);
            }}
            meal={selectedMeal}
          />
        )}
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background.secondary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Theme.spacing.lg,
    paddingVertical: Theme.spacing.md,
    backgroundColor: Theme.colors.background.primary,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.neutral[100],
  },
  closeButton: {
    padding: Theme.spacing.xs,
  },
  headerTitle: {
    ...Theme.typography.heading.h5,
    color: Theme.colors.text.primary,
  },
  addButton: {
    padding: Theme.spacing.xs,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Theme.spacing.xl,
  },
  emptyTitle: {
    ...Theme.typography.heading.h4,
    color: Theme.colors.text.primary,
    marginTop: Theme.spacing.lg,
    marginBottom: Theme.spacing.sm,
  },
  emptyDescription: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.secondary,
    textAlign: 'center',
    marginBottom: Theme.spacing.xl,
  },
  createButton: {
    minWidth: 200,
  },
  planSelector: {
    maxHeight: 120,
    minHeight: 120,
    backgroundColor: Theme.colors.background.primary,
  },
  planSelectorContent: {
    paddingHorizontal: Theme.spacing.lg,
    paddingVertical: Theme.spacing.md,
  },
  planCard: {
    width: width * 0.8,
    marginRight: Theme.spacing.md,
  },
  planHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Theme.spacing.md,
  },
  planName: {
    ...Theme.typography.heading.h6,
    color: Theme.colors.text.primary,
    marginBottom: Theme.spacing.xxs,
  },
  planDescription: {
    ...Theme.typography.body.small,
    color: Theme.colors.text.secondary,
  },
  activePlanText: {
    color: Theme.colors.text.primary,
  },
  planStats: {
    flexDirection: 'row',
    gap: Theme.spacing.md,
  },
  planStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.xxs,
  },
  planStatText: {
    ...Theme.typography.caption.medium,
    color: Theme.colors.text.secondary,
  },
  daySelector: {
    backgroundColor: Theme.colors.background.primary,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.neutral[100],
  },
  daySelectorContent: {
    paddingHorizontal: Theme.spacing.lg,
    paddingVertical: Theme.spacing.sm,
    gap: Theme.spacing.sm,
  },
  dayButton: {
    paddingHorizontal: Theme.spacing.md,
    paddingVertical: Theme.spacing.sm,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.neutral[100],
    alignItems: 'center',
    minWidth: 60,
  },
  selectedDayButton: {
    backgroundColor: Theme.colors.primary[500],
  },
  dayLabel: {
    ...Theme.typography.caption.small,
    color: Theme.colors.text.secondary,
  },
  dayNumber: {
    ...Theme.typography.heading.h6,
    color: Theme.colors.text.primary,
  },
  selectedDayText: {
    color: Theme.colors.text.primary,
  },
  mealsContainer: {
    flex: 1,
    paddingHorizontal: Theme.spacing.lg,
  },
  mealsContent: {
    paddingBottom: Theme.spacing.xl,
  },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Theme.spacing.lg,
    marginBottom: Theme.spacing.md,
  },
  dayTitle: {
    ...Theme.typography.heading.h5,
    color: Theme.colors.text.primary,
  },
  mealCard: {
    marginBottom: Theme.spacing.md,
  },
  mealHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Theme.spacing.md,
  },
  mealTypeIcon: {
    width: 48,
    height: 48,
    borderRadius: Theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Theme.spacing.md,
  },
  mealInfo: {
    flex: 1,
  },
  mealType: {
    ...Theme.typography.caption.medium,
    color: Theme.colors.text.secondary,
    textTransform: 'uppercase',
  },
  mealName: {
    ...Theme.typography.heading.h6,
    color: Theme.colors.text.primary,
  },
  mealNutrition: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.neutral[50],
    borderRadius: Theme.radius.sm,
    padding: Theme.spacing.sm,
    marginBottom: Theme.spacing.sm,
  },
  nutritionItem: {
    flex: 1,
    alignItems: 'center',
  },
  nutritionValue: {
    ...Theme.typography.heading.h6,
    color: Theme.colors.text.primary,
  },
  nutritionLabel: {
    ...Theme.typography.caption.small,
    color: Theme.colors.text.secondary,
  },
  nutritionDivider: {
    width: 1,
    height: 30,
    backgroundColor: Theme.colors.neutral[200],
  },
  mealDescription: {
    ...Theme.typography.body.small,
    color: Theme.colors.text.secondary,
  },
  noMealsCard: {
    alignItems: 'center',
    paddingVertical: Theme.spacing.xl,
  },
  noMealsText: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.tertiary,
  },
});


export default MealPlanViewerV2;