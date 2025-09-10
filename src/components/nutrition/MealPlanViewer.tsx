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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { HerculixColors, HerculixGradients } from '../../theme/colors';
import { useAuth } from '../../contexts/AuthContext';
import { getUserMealPlans, getMealPlanById } from '../../lib/nutrition/mealPlanIntegration';
import MealDetailModal from './MealDetailModal';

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
  total_calories: number;
  total_protein: number;
  total_carbs: number;
  total_fat: number;
  prep_time_minutes: number;
  cook_time_minutes: number;
  servings: number;
}

export default function MealPlanViewer({ 
  visible, 
  onClose, 
  selectedPlanId 
}: MealPlanViewerProps) {
  
  const { user } = useAuth();
  const [mealPlans, setMealPlans] = useState<MealPlan[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<MealPlan | null>(null);
  const [loading, setLoading] = useState(false);
  const [currentView, setCurrentView] = useState<'list' | 'detail'>('list');
  const [selectedMeal, setSelectedMeal] = useState<any>(null);
  const [showMealDetail, setShowMealDetail] = useState(false);

  useEffect(() => {
    if (visible && user) {
      loadMealPlans();
    }
  }, [visible, user]);

  useEffect(() => {
    if (selectedPlanId) {
      loadSelectedPlan();
    }
  }, [selectedPlanId]);

  const loadMealPlans = async () => {
    if (!user) return;

    setLoading(true);
    try {
      const plans = await getUserMealPlans(user.id);
      setMealPlans(plans || []);
      console.log('📋 Loaded meal plans:', plans);
    } catch (error) {
      console.error('❌ Error loading meal plans:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadSelectedPlan = async () => {
    if (!selectedPlanId) return;

    setLoading(true);
    try {
      const plan = await getMealPlanById(selectedPlanId);
      setSelectedPlan(plan);
      setCurrentView('detail');
      console.log('📋 Loaded selected plan:', plan);
    } catch (error) {
      console.error('❌ Error loading selected plan:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePlanSelect = (plan: MealPlan) => {
    setSelectedPlan(plan);
    setCurrentView('detail');
  };

  const handleBackToList = () => {
    setSelectedPlan(null);
    setCurrentView('list');
  };

  const handleMealPress = (meal: MealPlanItem) => {
    // Convert MealPlanItem to the format expected by MealDetailModal
    const modalMeal = {
      id: meal.id,
      meal_name: meal.meal_name,
      meal_type: meal.meal_type,
      scheduled_time: '12:00:00', // Default time since meal plans don't have specific times
      calories: meal.total_calories,
      protein: parseFloat(meal.total_protein.toString()),
      carbs: parseFloat(meal.total_carbs.toString()),
      fat: parseFloat(meal.total_fat.toString()),
      foods: meal.ingredients?.map(ing => ({
        food_name: ing.name || ing.food_name || 'Unknown',
        portion: `${ing.amount || ing.serving_size || '1'} ${ing.unit || 'serving'}${ing.prep_method ? ` (${ing.prep_method})` : ''}`,
        calories: ing.calories || 0,
        protein: ing.protein || 0,
        carbs: ing.carbs || 0,
        fat: ing.fat || 0,
        usda_id: ing.usda_fdc_id
      })) || [],
      prep_instructions: meal.prep_instructions || meal.instructions || meal.meal_description || 'No preparation instructions available',
      timing_notes: meal.timing_notes || `Part of ${selectedPlan?.plan_name || 'meal plan'}`,
      bodybuilder_benefits: meal.bodybuilder_benefits,
      is_completed: false
    };
    
    setSelectedMeal(modalMeal);
    setShowMealDetail(true);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return HerculixColors.accent.emerald;
      case 'completed':
        return HerculixColors.accent.amber;
      case 'paused':
        return HerculixColors.accent.purple;
      case 'cancelled':
        return HerculixColors.accent.red;
      default:
        return HerculixColors.secondary.silver;
    }
  };

  const getMealTypeIcon = (mealType: string) => {
    switch (mealType) {
      case 'breakfast':
        return 'sunny';
      case 'lunch':
        return 'restaurant';
      case 'dinner':
        return 'moon';
      case 'snack':
        return 'cafe';
      case 'pre_workout':
        return 'fitness';
      case 'post_workout':
        return 'refresh';
      default:
        return 'nutrition';
    }
  };

  const renderMealPlanCard = ({ item }: { item: MealPlan }) => (
    <TouchableOpacity
      style={styles.planCard}
      onPress={() => handlePlanSelect(item)}
    >
      <LinearGradient
        colors={[HerculixColors.dark.cardBackground, HerculixColors.dark.cardBorder]}
        style={styles.planCardGradient}
      >
        <View style={styles.planCardHeader}>
          <View style={styles.planCardTitleContainer}>
            <Text style={styles.planCardTitle}>{item.plan_name}</Text>
            <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
              <Text style={styles.statusText}>{item.status}</Text>
            </View>
          </View>
          <Text style={styles.planCardDescription}>{item.description}</Text>
        </View>
        
        <View style={styles.planCardStats}>
          <View style={styles.statItem}>
            <Ionicons name="calendar" size={16} color={HerculixColors.accent.emerald} />
            <Text style={styles.statText}>{item.duration_days} days</Text>
          </View>
          <View style={styles.statItem}>
            <Ionicons name="restaurant" size={16} color={HerculixColors.accent.amber} />
            <Text style={styles.statText}>{item.meals_per_day} meals/day</Text>
          </View>
          <View style={styles.statItem}>
            <Ionicons name="flame" size={16} color={HerculixColors.accent.emerald} />
            <Text style={styles.statText}>{item.total_calories_per_day} cal</Text>
          </View>
        </View>
        
        <View style={styles.planCardFooter}>
          <Text style={styles.planCardDate}>
            {formatDate(item.start_date)} - {formatDate(item.end_date)}
          </Text>
          <Ionicons name="chevron-forward" size={20} color={HerculixColors.secondary.silver} />
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );

  const renderMealItem = ({ item }: { item: MealPlanItem }) => (
    <TouchableOpacity 
      style={styles.mealItem}
      onPress={() => handleMealPress(item)}
    >
      <View style={styles.mealHeader}>
        <View style={styles.mealTypeContainer}>
          <Ionicons 
            name={getMealTypeIcon(item.meal_type) as any} 
            size={20} 
            color={HerculixColors.accent.emerald} 
          />
          <Text style={styles.mealType}>{item.meal_type}</Text>
        </View>
        <Text style={styles.mealName}>{item.meal_name}</Text>
      </View>
      
      <View style={styles.mealMacros}>
        <View style={styles.macroItem}>
          <Text style={styles.macroLabel}>Calories</Text>
          <Text style={styles.macroValue}>{item.total_calories}</Text>
        </View>
        <View style={styles.macroItem}>
          <Text style={styles.macroLabel}>Protein</Text>
          <Text style={styles.macroValue}>{item.total_protein}g</Text>
        </View>
        <View style={styles.macroItem}>
          <Text style={styles.macroLabel}>Carbs</Text>
          <Text style={styles.macroValue}>{item.total_carbs}g</Text>
        </View>
        <View style={styles.macroItem}>
          <Text style={styles.macroLabel}>Fat</Text>
          <Text style={styles.macroValue}>{item.total_fat}g</Text>
        </View>
      </View>
      
      {item.meal_description && (
        <Text style={styles.mealDescription}>{item.meal_description}</Text>
      )}
      
      {/* Ingredients and Instructions temporarily removed */}
    </TouchableOpacity>
  );

  const renderPlanList = () => (
    <View style={styles.container}>
      <LinearGradient
        colors={['#1e3c72', '#2a5298', '#1e3c72']}
        style={styles.headerGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <Text style={styles.pageTitle}>📋 My Meal Plans</Text>
        <Text style={styles.subtitle}>View and manage your nutrition plans</Text>
      </LinearGradient>

      <ScrollView style={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading meal plans...</Text>
          </View>
        ) : mealPlans.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="restaurant-outline" size={64} color={HerculixColors.secondary.silver} />
            <Text style={styles.emptyTitle}>No Meal Plans Yet</Text>
            <Text style={styles.emptySubtitle}>
              Create your first meal plan to get started with personalized nutrition
            </Text>
          </View>
        ) : (
          <View style={styles.plansContainer}>
            <FlatList
              data={mealPlans}
              renderItem={renderMealPlanCard}
              keyExtractor={(item) => item.id}
              scrollEnabled={false}
              showsVerticalScrollIndicator={false}
            />
          </View>
        )}
      </ScrollView>
    </View>
  );

  const renderPlanDetail = () => {
    if (!selectedPlan) return null;

    const mealsByDay = selectedPlan.meal_plan_meals.reduce((acc, meal) => {
      if (!acc[meal.day_number]) {
        acc[meal.day_number] = [];
      }
      acc[meal.day_number].push(meal);
      return acc;
    }, {} as Record<number, MealPlanItem[]>);

    return (
      <View style={styles.container}>
        <LinearGradient
          colors={['#1e3c72', '#2a5298', '#1e3c72']}
          style={styles.headerGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <TouchableOpacity style={styles.backButton} onPress={handleBackToList}>
            <Ionicons name="arrow-back" size={24} color={HerculixColors.light.snow} />
          </TouchableOpacity>
          <Text style={styles.pageTitle}>{selectedPlan.plan_name}</Text>
          <Text style={styles.subtitle}>
            {selectedPlan.duration_days} days • {selectedPlan.meals_per_day} meals/day • {selectedPlan.total_calories_per_day} calories
          </Text>
        </LinearGradient>

        <ScrollView style={styles.scrollContainer} showsVerticalScrollIndicator={false}>
          <View style={styles.planSummaryContainer}>
            <Text style={styles.planSummaryTitle}>Plan Overview</Text>
            <Text style={styles.planSummaryDescription}>{selectedPlan.description}</Text>
            
            <View style={styles.planStats}>
              <View style={styles.planStat}>
                <Ionicons name="calendar" size={20} color={HerculixColors.accent.emerald} />
                <Text style={styles.planStatLabel}>Duration</Text>
                <Text style={styles.planStatValue}>{selectedPlan.duration_days} days</Text>
              </View>
              <View style={styles.planStat}>
                <Ionicons name="restaurant" size={20} color={HerculixColors.accent.amber} />
                <Text style={styles.planStatLabel}>Meals/Day</Text>
                <Text style={styles.planStatValue}>{selectedPlan.meals_per_day}</Text>
              </View>
              <View style={styles.planStat}>
                <Ionicons name="flame" size={20} color={HerculixColors.accent.emerald} />
                <Text style={styles.planStatLabel}>Daily Calories</Text>
                <Text style={styles.planStatValue}>{selectedPlan.total_calories_per_day}</Text>
              </View>
            </View>
          </View>

          {Object.keys(mealsByDay).map(dayNumber => (
            <View key={dayNumber} style={styles.dayContainer}>
              <Text style={styles.dayTitle}>Day {dayNumber}</Text>
              {mealsByDay[parseInt(dayNumber)].map((meal, index) => (
                <View key={meal.id} style={styles.mealContainer}>
                  {renderMealItem({ item: meal })}
                </View>
              ))}
            </View>
          ))}
        </ScrollView>
      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.modalContainer}>
        <LinearGradient
          colors={['#0a0a0a', '#1a1a2e', '#16213e', '#0f0f23']}
          style={styles.backgroundGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          {currentView === 'list' ? renderPlanList() : renderPlanDetail()}
          
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Ionicons name="close" size={24} color={HerculixColors.light.snow} />
          </TouchableOpacity>
        </LinearGradient>
      </SafeAreaView>
      
      {/* Meal Detail Modal */}
      {selectedMeal && (
        <MealDetailModal
          visible={showMealDetail}
          onClose={() => {
            setShowMealDetail(false);
            setSelectedMeal(null);
          }}
          meal={selectedMeal}
          onMealLogged={() => {
            // Meal logging from meal plan view (optional functionality)
            setShowMealDetail(false);
            setSelectedMeal(null);
          }}
        />
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  backgroundGradient: {
    flex: 1,
  },
  container: {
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  loadingText: {
    fontSize: 18,
    color: HerculixColors.secondary.silver,
    textAlign: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: HerculixColors.light.snow,
    marginTop: 20,
    marginBottom: 12,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 16,
    color: HerculixColors.secondary.silver,
    textAlign: 'center',
    lineHeight: 24,
    opacity: 0.8,
  },
  plansContainer: {
    paddingBottom: 24,
  },
  planCard: {
    marginBottom: 16,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 12,
  },
  planCardGradient: {
    padding: 24,
  },
  planCardHeader: {
    marginBottom: 16,
  },
  planCardTitleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  planCardTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: HerculixColors.light.snow,
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: HerculixColors.light.snow,
    textTransform: 'capitalize',
  },
  planCardDescription: {
    fontSize: 14,
    color: HerculixColors.secondary.silver,
    lineHeight: 20,
  },
  planCardStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statText: {
    fontSize: 14,
    color: HerculixColors.secondary.silver,
    marginLeft: 4,
    fontWeight: '500',
  },
  planCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  planCardDate: {
    fontSize: 12,
    color: HerculixColors.secondary.silver,
    opacity: 0.8,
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
    fontSize: 20,
    fontWeight: '800',
    color: HerculixColors.light.snow,
    marginBottom: 12,
  },
  planSummaryDescription: {
    fontSize: 16,
    color: HerculixColors.secondary.silver,
    lineHeight: 24,
    marginBottom: 20,
  },
  planStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  planStat: {
    alignItems: 'center',
    flex: 1,
  },
  planStatLabel: {
    fontSize: 12,
    color: HerculixColors.secondary.silver,
    marginTop: 8,
    marginBottom: 4,
  },
  planStatValue: {
    fontSize: 16,
    fontWeight: '700',
    color: HerculixColors.light.snow,
  },
  dayContainer: {
    marginBottom: 32,
  },
  dayTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: HerculixColors.light.snow,
    marginBottom: 16,
    textAlign: 'center',
  },
  mealContainer: {
    marginBottom: 16,
  },
  mealItem: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  mealHeader: {
    marginBottom: 12,
  },
  mealTypeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  mealType: {
    fontSize: 14,
    color: HerculixColors.accent.emerald,
    fontWeight: '600',
    marginLeft: 8,
    textTransform: 'capitalize',
  },
  mealName: {
    fontSize: 18,
    fontWeight: '700',
    color: HerculixColors.light.snow,
  },
  mealMacros: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  macroItem: {
    alignItems: 'center',
    flex: 1,
  },
  macroLabel: {
    fontSize: 12,
    color: HerculixColors.secondary.silver,
    marginBottom: 4,
  },
  macroValue: {
    fontSize: 16,
    fontWeight: '700',
    color: HerculixColors.light.snow,
  },
  mealDescription: {
    fontSize: 14,
    color: HerculixColors.secondary.silver,
    lineHeight: 20,
    marginBottom: 12,
  },
  ingredientsContainer: {
    marginBottom: 12,
  },
  ingredientsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: HerculixColors.light.snow,
    marginBottom: 8,
  },
  ingredient: {
    fontSize: 13,
    color: HerculixColors.secondary.silver,
    marginBottom: 4,
    lineHeight: 18,
  },
  instructionsContainer: {
    marginTop: 8,
  },
  instructionsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: HerculixColors.light.snow,
    marginBottom: 8,
  },
  instructionsText: {
    fontSize: 13,
    color: HerculixColors.secondary.silver,
    lineHeight: 18,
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