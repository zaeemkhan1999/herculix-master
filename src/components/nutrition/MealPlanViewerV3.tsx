import React, { useState, useEffect, useRef } from 'react';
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
  Alert,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Theme } from '../../theme';
import { HCard, HButton, HChip, HProgressRing, HBottomSheet } from '../ui';
import { useAuth } from '../../contexts/AuthContext';
import { getUserMealPlans, getMealPlanById } from '../../lib/nutrition/mealPlanIntegration';
import MealDetailModalV2 from './MealDetailModalV2';
import EnhancedMealPlanBuilder from './EnhancedMealPlanBuilder';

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
  meal_description?: string;
  total_calories: number;
  total_protein: number;
  total_carbs: number;
  total_fat: number;
  ingredients?: any[];
  instructions?: string;
  prep_time_minutes?: number;
  cook_time_minutes?: number;
  servings?: number;
  bodybuilder_benefits?: string;
  prep_instructions?: string;
  // Legacy support for old format
  nutrition_info?: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
}

const MEAL_TYPE_COLORS = {
  breakfast: ['#FF6B6B', '#FFD93D'],
  lunch: ['#4ECDC4', '#44A08D'],
  dinner: ['#667eea', '#764ba2'],
  snack: ['#ffecd2', '#fcb69f'],
};

const MEAL_TYPE_ICONS = {
  breakfast: 'sunny',
  lunch: 'restaurant',
  dinner: 'moon',
  snack: 'nutrition',
};

export default function MealPlanViewerV3({ visible, onClose, selectedPlanId }: MealPlanViewerProps) {
  const { user } = useAuth();
  const [mealPlans, setMealPlans] = useState<MealPlan[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<MealPlan | null>(null);
  const [selectedMeal, setSelectedMeal] = useState<MealPlanItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showMealPlanBuilder, setShowMealPlanBuilder] = useState(false);
  const [currentDay, setCurrentDay] = useState(1);
  const [showMealDetail, setShowMealDetail] = useState(false);
  const [showDaySelector, setShowDaySelector] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [plansSectionCollapsed, setPlansSectionCollapsed] = useState(false);
  const plansSectionHeight = useRef(new Animated.Value(1)).current;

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
      Alert.alert('Error', 'Failed to load meal plans. Please try again.');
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
      nutrition_info: {
        calories: meal.total_calories,
        protein: meal.total_protein,
        carbs: meal.total_carbs,
        fat: meal.total_fat,
      },
      // Ensure ingredients are properly mapped
      ingredients: meal.ingredients || []
    };
    
    console.log('🍽️ Opening meal detail for:', {
      name: enrichedMeal.meal_name,
      calories: enrichedMeal.nutrition_info.calories,
      protein: enrichedMeal.nutrition_info.protein,
      ingredients: enrichedMeal.ingredients?.length || 0,
      hasInstructions: !!enrichedMeal.instructions,
      hasPrepInstructions: !!enrichedMeal.prep_instructions
    });
    
    setSelectedMeal(enrichedMeal);
    setShowMealDetail(true);
  };

  const togglePlansSection = () => {
    const toValue = plansSectionCollapsed ? 1 : 0;
    setPlansSectionCollapsed(!plansSectionCollapsed);
    
    Animated.timing(plansSectionHeight, {
      toValue,
      duration: 300,
      useNativeDriver: false,
    }).start();
  };

  const getDayProgress = () => {
    if (!selectedPlan) return 0;
    const today = new Date();
    const startDate = new Date(selectedPlan.start_date);
    const daysPassed = Math.floor((today.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
    return Math.min(100, (daysPassed / selectedPlan.duration_days) * 100);
  };

  const renderPlanCard = ({ item: plan, index }: { item: MealPlan; index: number }) => {
    const isActive = selectedPlan?.id === plan.id;
    const progress = getDayProgress();
    
    return (
      <TouchableOpacity
        style={[styles.planCard, { marginLeft: index === 0 ? Theme.spacing.lg : 0 }]}
        onPress={() => setSelectedPlan(plan)}
        activeOpacity={0.8}
      >
        <LinearGradient
          colors={isActive ? Theme.colors.gradients.primary as any : ['#f8f9fa', '#ffffff']}
          style={styles.planCardGradient}
        >
          <View style={styles.planCardHeader}>
            <View style={styles.planCardInfo}>
              <Text style={[styles.planName, isActive && styles.activePlanText]}>
                {plan.plan_name}
              </Text>
              <Text style={[styles.planDescription, isActive && styles.activePlanSubtext]}>
                {plan.description}
              </Text>
            </View>
            {isActive && (
              <HProgressRing
                progress={progress}
                size={45}
                strokeWidth={4}
                color="white"
                backgroundColor="rgba(255,255,255,0.3)"
                showPercentage={false}
                label={`${Math.floor(progress)}%`}
              />
            )}
          </View>
          
          <View style={styles.planStats}>
            <View style={styles.planStat}>
              <Ionicons
                name="calendar-outline"
                size={14}
                color={isActive ? 'rgba(255,255,255,0.8)' : Theme.colors.text.secondary}
              />
              <Text style={[styles.planStatText, isActive && styles.activePlanSubtext]}>
                {plan.duration_days} days
              </Text>
            </View>
            <View style={styles.planStat}>
              <Ionicons
                name="flame-outline"
                size={14}
                color={isActive ? 'rgba(255,255,255,0.8)' : Theme.colors.text.secondary}
              />
              <Text style={[styles.planStatText, isActive && styles.activePlanSubtext]}>
                {plan.total_calories_per_day} cal
              </Text>
            </View>
          </View>
        </LinearGradient>
      </TouchableOpacity>
    );
  };

  const renderMealCard = ({ item: meal, index }: { item: MealPlanItem; index: number }) => {
    const mealTypeColors = MEAL_TYPE_COLORS[meal.meal_type as keyof typeof MEAL_TYPE_COLORS] || MEAL_TYPE_COLORS.snack;
    const mealIcon = MEAL_TYPE_ICONS[meal.meal_type as keyof typeof MEAL_TYPE_ICONS] || 'restaurant';
    const nutrition = {
      calories: meal.total_calories,
      protein: meal.total_protein,
      carbs: meal.total_carbs,
      fat: meal.total_fat,
    };
    
    return (
      <TouchableOpacity
        style={[
          viewMode === 'grid' ? styles.mealCardGrid : styles.mealCardList,
          { marginLeft: viewMode === 'grid' && index % 2 === 0 ? Theme.spacing.lg : 0 }
        ]}
        onPress={() => handleMealPress(meal)}
        activeOpacity={0.8}
      >
        <LinearGradient
          colors={mealTypeColors as any}
          style={styles.mealCardGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.mealCardHeader}>
            <View style={styles.mealIconContainer}>
              <Ionicons name={mealIcon as any} size={24} color="white" />
            </View>
            <Text style={styles.mealType}>
              {meal.meal_type.charAt(0).toUpperCase() + meal.meal_type.slice(1)}
            </Text>
          </View>
          
          <Text style={styles.mealName} numberOfLines={2}>
            {meal.meal_name}
          </Text>
          
          <View style={styles.mealNutrition}>
            <View style={styles.nutritionItem}>
              <Text style={styles.nutritionValue}>{nutrition?.calories || 0}</Text>
              <Text style={styles.nutritionLabel}>cal</Text>
            </View>
            <View style={styles.nutritionDivider} />
            <View style={styles.nutritionItem}>
              <Text style={styles.nutritionValue}>
                {nutrition.protein || 0}g
              </Text>
              <Text style={styles.nutritionLabel}>protein</Text>
            </View>
            <View style={styles.nutritionDivider} />
            <View style={styles.nutritionItem}>
              <Text style={styles.nutritionValue}>
                {nutrition.carbs || 0}g
              </Text>
              <Text style={styles.nutritionLabel}>carbs</Text>
            </View>
            <View style={styles.nutritionDivider} />
            <View style={styles.nutritionItem}>
              <Text style={styles.nutritionValue}>
                {nutrition.fat || 0}g
              </Text>
              <Text style={styles.nutritionLabel}>fat</Text>
            </View>
          </View>
          
          {meal.prep_time_minutes && (
            <View style={styles.prepTime}>
              <Ionicons name="time-outline" size={14} color="rgba(255,255,255,0.8)" />
              <Text style={styles.prepTimeText}>{meal.prep_time_minutes} min</Text>
            </View>
          )}
        </LinearGradient>
      </TouchableOpacity>
    );
  };

  const currentDayMeals = selectedPlan?.meal_plan_meals?.filter(
    meal => meal.day_number === currentDay
  ) || [];

  const renderDaySelector = () => {
    if (!selectedPlan) return null;
    
    const days = Array.from({ length: selectedPlan.duration_days }, (_, i) => i + 1);
    
    return (
      <HBottomSheet
        visible={showDaySelector}
        onClose={() => setShowDaySelector(false)}
        height={400}
      >
        <View style={styles.daySelectorHeader}>
          <Text style={styles.daySelectorTitle}>Select Day</Text>
          <TouchableOpacity onPress={() => setShowDaySelector(false)}>
            <Ionicons name="close" size={24} color={Theme.colors.text.primary} />
          </TouchableOpacity>
        </View>
        
        <FlatList
          data={days}
          numColumns={5}
          keyExtractor={(item) => item.toString()}
          contentContainerStyle={styles.daySelectorGrid}
          renderItem={({ item: day }) => (
            <TouchableOpacity
              style={[
                styles.dayButton,
                currentDay === day && styles.selectedDayButton,
              ]}
              onPress={() => {
                setCurrentDay(day);
                setShowDaySelector(false);
              }}
            >
              <Text style={styles.dayLabel}>Day</Text>
              <Text style={[
                styles.dayNumber,
                currentDay === day && styles.selectedDayText,
              ]}>
                {day}
              </Text>
            </TouchableOpacity>
          )}
        />
      </HBottomSheet>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.container}>
        {/* Header */}
        <LinearGradient
          colors={Theme.colors.gradients.primary as any}
          style={styles.header}
        >
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <View style={styles.closeButtonBg}>
              <Ionicons name="close" size={24} color="white" />
            </View>
          </TouchableOpacity>
          
          <View style={styles.headerContent}>
            <Text style={styles.headerTitle}>Meal Plans</Text>
            <Text style={styles.headerSubtitle}>
              {selectedPlan ? `${selectedPlan.plan_name} - Day ${currentDay}` : 'Choose your nutrition plan'}
            </Text>
          </View>
          
          <TouchableOpacity 
            style={styles.addButton}
            onPress={() => setShowMealPlanBuilder(true)}
          >
            <Ionicons name="add" size={24} color="white" />
          </TouchableOpacity>
        </LinearGradient>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={Theme.colors.primary[500]} />
            <Text style={styles.loadingText}>Loading meal plans...</Text>
          </View>
        ) : mealPlans.length === 0 ? (
          <View style={styles.emptyContainer}>
            <LinearGradient
              colors={Theme.colors.gradients.success as any}
              style={styles.emptyGradient}
            >
              <Ionicons name="restaurant-outline" size={64} color="white" />
              <Text style={styles.emptyTitle}>No Meal Plans Yet</Text>
              <Text style={styles.emptyDescription}>
                Create your first meal plan to start your nutrition journey
              </Text>
              <HButton
                title="Create Meal Plan"
                variant="secondary"
                size="medium"
                onPress={onClose}
                style={styles.createButton}
              />
            </LinearGradient>
          </View>
        ) : (
          <>
            {/* Collapsible Plan Selector */}
            <View style={styles.planSection}>
              <TouchableOpacity 
                style={styles.sectionHeader}
                onPress={togglePlansSection}
                activeOpacity={0.7}
              >
                <Text style={styles.sectionTitle}>Your Plans</Text>
                <Ionicons 
                  name={plansSectionCollapsed ? 'chevron-down' : 'chevron-up'} 
                  size={20} 
                  color={Theme.colors.text.secondary} 
                />
              </TouchableOpacity>
              
              <Animated.View 
                style={[
                  styles.plansListContainer,
                  {
                    maxHeight: plansSectionHeight.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, 140], // 140 is roughly the height of the FlatList
                    }),
                    opacity: plansSectionHeight,
                  }
                ]}
              >
                <FlatList
                  data={mealPlans}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  keyExtractor={(item) => item.id}
                  renderItem={renderPlanCard}
                  contentContainerStyle={styles.plansList}
                />
              </Animated.View>
            </View>

            {/* Controls */}
            <View style={styles.controlsSection}>
              <TouchableOpacity
                style={styles.daySelector}
                onPress={() => setShowDaySelector(true)}
              >
                <Text style={styles.daySelectorText}>Day {currentDay}</Text>
                <Ionicons name="chevron-down" size={20} color={Theme.colors.text.secondary} />
              </TouchableOpacity>
              
              <View style={styles.viewModeSelector}>
                <TouchableOpacity
                  style={[styles.viewModeButton, viewMode === 'grid' && styles.activeViewMode]}
                  onPress={() => setViewMode('grid')}
                >
                  <Ionicons name="grid" size={20} color={viewMode === 'grid' ? 'white' : Theme.colors.text.secondary} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.viewModeButton, viewMode === 'list' && styles.activeViewMode]}
                  onPress={() => setViewMode('list')}
                >
                  <Ionicons name="list" size={20} color={viewMode === 'list' ? 'white' : Theme.colors.text.secondary} />
                </TouchableOpacity>
              </View>
            </View>

            {/* Meals */}
            <FlatList
              data={currentDayMeals}
              key={viewMode} // Force re-render when view mode changes
              numColumns={viewMode === 'grid' ? 2 : 1}
              keyExtractor={(item) => item.id}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.mealsContent}
              columnWrapperStyle={viewMode === 'grid' ? styles.mealRow : undefined}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={onRefresh}
                  tintColor={Theme.colors.primary[500]}
                />
              }
              ListEmptyComponent={
                <HCard variant="outlined" style={styles.noMealsCard}>
                  <Ionicons name="restaurant-outline" size={48} color={Theme.colors.text.tertiary} />
                  <Text style={styles.noMealsText}>No meals planned for Day {currentDay}</Text>
                  <Text style={styles.noMealsSubtext}>Try selecting a different day</Text>
                </HCard>
              }
              renderItem={renderMealCard}
            />
          </>
        )}

        {/* Bottom Sheet Day Selector */}
        {renderDaySelector()}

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

        {/* Meal Plan Builder */}
        <EnhancedMealPlanBuilder
          visible={showMealPlanBuilder}
          onClose={() => setShowMealPlanBuilder(false)}
          onPlanCreated={(planId) => {
            setShowMealPlanBuilder(false);
            loadMealPlans(); // Refresh the meal plans list
          }}
        />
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
    paddingVertical: Theme.spacing.lg,
    paddingTop: Theme.spacing.xl,
  },
  closeButton: {
    padding: Theme.spacing.xs,
  },
  closeButtonBg: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: Theme.radius.full,
    padding: Theme.spacing.sm,
  },
  headerContent: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    ...Theme.typography.heading.h4,
    color: 'white',
    fontWeight: 'bold',
  },
  headerSubtitle: {
    ...Theme.typography.body.small,
    color: 'rgba(255,255,255,0.8)',
    marginTop: Theme.spacing.xxs,
  },
  addButton: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: Theme.radius.full,
    padding: Theme.spacing.sm,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: Theme.spacing.md,
  },
  loadingText: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.secondary,
  },
  emptyContainer: {
    flex: 1,
    margin: Theme.spacing.lg,
    borderRadius: Theme.radius.xl,
    overflow: 'hidden',
  },
  emptyGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Theme.spacing.xl,
  },
  emptyTitle: {
    ...Theme.typography.heading.h3,
    color: 'white',
    marginTop: Theme.spacing.lg,
    marginBottom: Theme.spacing.sm,
  },
  emptyDescription: {
    ...Theme.typography.body.medium,
    color: 'rgba(255,255,255,0.8)',
    textAlign: 'center',
    marginBottom: Theme.spacing.xl,
  },
  createButton: {
    borderColor: 'white',
    minWidth: 200,
  },
  planSection: {
    paddingVertical: Theme.spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: Theme.spacing.lg,
    marginBottom: Theme.spacing.sm,
    paddingVertical: Theme.spacing.xs,
  },
  sectionTitle: {
    ...Theme.typography.heading.h6,
    color: Theme.colors.text.primary,
  },
  plansListContainer: {
    overflow: 'hidden',
  },
  plansList: {
    paddingRight: Theme.spacing.lg,
  },
  planCard: {
    width: width * 0.75,
    marginRight: Theme.spacing.md,
  },
  planCardGradient: {
    borderRadius: Theme.radius.lg,
    padding: Theme.spacing.md,
    ...Theme.shadows.xs,
  },
  planCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Theme.spacing.sm,
  },
  planCardInfo: {
    flex: 1,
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
    color: 'white',
  },
  activePlanSubtext: {
    color: 'rgba(255,255,255,0.8)',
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
  controlsSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Theme.spacing.lg,
    paddingVertical: Theme.spacing.md,
    backgroundColor: Theme.colors.background.primary,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.neutral[100],
  },
  daySelector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.neutral[100],
    paddingHorizontal: Theme.spacing.md,
    paddingVertical: Theme.spacing.sm,
    borderRadius: Theme.radius.md,
    gap: Theme.spacing.sm,
  },
  daySelectorText: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.primary,
    fontWeight: '600',
  },
  viewModeSelector: {
    flexDirection: 'row',
    backgroundColor: Theme.colors.neutral[100],
    borderRadius: Theme.radius.md,
    padding: Theme.spacing.xxs,
  },
  viewModeButton: {
    padding: Theme.spacing.sm,
    borderRadius: Theme.radius.sm,
    minWidth: 36,
    alignItems: 'center',
  },
  activeViewMode: {
    backgroundColor: Theme.colors.primary[500],
  },
  mealsContent: {
    padding: Theme.spacing.lg,
    paddingBottom: Theme.spacing.xl * 2,
  },
  mealRow: {
    justifyContent: 'space-between',
  },
  mealCardGrid: {
    width: (width - Theme.spacing.lg * 3) / 2,
    marginBottom: Theme.spacing.md,
    marginRight: Theme.spacing.md,
  },
  mealCardList: {
    width: '100%',
    marginBottom: Theme.spacing.md,
  },
  mealCardGradient: {
    borderRadius: Theme.radius.lg,
    padding: Theme.spacing.md,
    ...Theme.shadows.xs,
  },
  mealCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Theme.spacing.sm,
  },
  mealIconContainer: {
    width: 36,
    height: 36,
    borderRadius: Theme.radius.md,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Theme.spacing.sm,
  },
  mealType: {
    ...Theme.typography.caption.medium,
    color: 'rgba(255,255,255,0.9)',
    textTransform: 'uppercase',
    fontWeight: '600',
  },
  mealName: {
    ...Theme.typography.heading.h6,
    color: 'white',
    marginBottom: Theme.spacing.sm,
    lineHeight: 20,
  },
  mealNutrition: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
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
    color: 'white',
    fontSize: 16,
  },
  nutritionLabel: {
    ...Theme.typography.caption.small,
    color: 'rgba(255,255,255,0.8)',
  },
  nutritionDivider: {
    width: 1,
    height: 30,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  prepTime: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.xxs,
  },
  prepTimeText: {
    ...Theme.typography.caption.small,
    color: 'rgba(255,255,255,0.8)',
  },
  noMealsCard: {
    alignItems: 'center',
    paddingVertical: Theme.spacing.xl * 2,
    marginHorizontal: Theme.spacing.lg,
  },
  noMealsText: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.primary,
    marginTop: Theme.spacing.md,
    marginBottom: Theme.spacing.xs,
  },
  noMealsSubtext: {
    ...Theme.typography.body.small,
    color: Theme.colors.text.tertiary,
  },
  daySelectorHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Theme.spacing.lg,
    paddingVertical: Theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.neutral[100],
  },
  daySelectorTitle: {
    ...Theme.typography.heading.h6,
    color: Theme.colors.text.primary,
  },
  daySelectorGrid: {
    padding: Theme.spacing.lg,
  },
  dayButton: {
    flex: 1,
    margin: Theme.spacing.xs,
    paddingVertical: Theme.spacing.md,
    backgroundColor: Theme.colors.neutral[100],
    borderRadius: Theme.radius.md,
    alignItems: 'center',
    minHeight: 60,
    justifyContent: 'center',
  },
  selectedDayButton: {
    backgroundColor: Theme.colors.primary[500],
  },
  dayLabel: {
    ...Theme.typography.caption.small,
    color: Theme.colors.text.secondary,
    marginBottom: Theme.spacing.xxs,
  },
  dayNumber: {
    ...Theme.typography.heading.h6,
    color: Theme.colors.text.primary,
  },
  selectedDayText: {
    color: 'white',
  },
});