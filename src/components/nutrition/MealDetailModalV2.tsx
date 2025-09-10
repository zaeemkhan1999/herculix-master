import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  SafeAreaView,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Theme } from '../../theme';
import { HCard, HButton, HChip, HProgressRing } from '../ui';
import { trackNutritionActivity } from '../../lib/progress/activityTracker';
import { supabase } from '../../config/supabase';
import { useAuth } from '../../contexts/AuthContext';

const { width, height } = Dimensions.get('window');

interface MealDetailModalProps {
  visible: boolean;
  onClose: () => void;
  meal: any;
}

const MACRO_COLORS = {
  protein: Theme.colors.nutrition.protein,
  carbs: Theme.colors.nutrition.carbs,
  fats: Theme.colors.nutrition.fats,
};

export default function MealDetailModalV2({ visible, onClose, meal }: MealDetailModalProps) {
  const { user } = useAuth();
  const [isLogging, setIsLogging] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview'>('overview');
  const [userGoals, setUserGoals] = useState<any>(null);
  const [todayNutrition, setTodayNutrition] = useState<any>({
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0
  });

  useEffect(() => {
    if (visible && user) {
      loadUserData();
    }
  }, [visible, user]);

  const loadUserData = async () => {
    if (!user) return;
    
    try {
      const today = new Date().toISOString().split('T')[0];
      
      // Load user goals and today's nutrition in parallel
      const [goalsResult, nutritionResult] = await Promise.all([
        supabase
          .from('user_macro_goals')
          .select('calories_goal, protein_goal, carbs_goal, fat_goal')
          .eq('user_id', user.id)
          .single(),
        supabase
          .from('food_log')
          .select('calories, protein, carbs, fat')
          .eq('user_id', user.id)
          .eq('date', today)
      ]);

      if (goalsResult.data) {
        setUserGoals(goalsResult.data);
      }

      if (nutritionResult.data) {
        const totals = nutritionResult.data.reduce((acc, log) => ({
          calories: acc.calories + (log.calories || 0),
          protein: acc.protein + (log.protein || 0),
          carbs: acc.carbs + (log.carbs || 0),
          fat: acc.fat + (log.fat || 0),
        }), { calories: 0, protein: 0, carbs: 0, fat: 0 });
        
        setTodayNutrition(totals);
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  if (!meal) return null;

  const nutrition = meal.nutrition_info || {};
  const totalMacros = (nutrition.protein || 0) + (nutrition.carbs || 0) + (nutrition.fat || 0);
  
  const macroPercentages = {
    protein: totalMacros > 0 ? ((nutrition.protein || 0) / totalMacros) * 100 : 0,
    carbs: totalMacros > 0 ? ((nutrition.carbs || 0) / totalMacros) * 100 : 0,
    fats: totalMacros > 0 ? ((nutrition.fat || 0) / totalMacros) * 100 : 0,
  };

  const handleLogMeal = async () => {
    if (!user) return;
    
    setIsLogging(true);
    try {
      // Log the meal to food_log
      const { error } = await supabase
        .from('food_log')
        .insert({
          user_id: user.id,
          food_name: meal.meal_name,
          calories: nutrition.calories || 0,
          protein: nutrition.protein || 0,
          carbs: nutrition.carbs || 0,
          fat: nutrition.fat || 0,
          serving_size: `${meal.servings || 1} serving${meal.servings > 1 ? 's' : ''}`,
          date: new Date().toISOString().split('T')[0],
          created_at: new Date().toISOString(),
        });

      if (error) throw error;

      // Track nutrition activity
      await trackNutritionActivity(user.id);

      // Refresh user data to show updated progress
      await loadUserData();

      alert('Meal logged successfully!');
      onClose();
    } catch (error) {
      console.error('Error logging meal:', error);
      alert('Failed to log meal');
    } finally {
      setIsLogging(false);
    }
  };

  const renderTabContent = () => {
    // Only show overview for now (ingredients/instructions pages removed)
    return (
          <View style={styles.tabContent}>
            {/* Daily Progress Indicator */}
            {userGoals && (
              <HCard variant="elevated" style={styles.progressCard}>
                <Text style={styles.sectionTitle}>Daily Progress</Text>
                <Text style={styles.progressSubtitle}>How this meal fits into your daily goals</Text>
                
                <View style={styles.progressGrid}>
                  <View style={styles.progressItem}>
                    <Text style={styles.progressLabel}>Calories</Text>
                    <Text style={styles.progressValue}>
                      {todayNutrition.calories + (nutrition.calories || 0)}/{userGoals.calories_goal}
                    </Text>
                    <View style={styles.progressBar}>
                      <View 
                        style={[
                          styles.progressFill, 
                          { 
                            width: `${Math.min(100, ((todayNutrition.calories + (nutrition.calories || 0)) / userGoals.calories_goal) * 100)}%`,
                            backgroundColor: Theme.colors.primary[500]
                          }
                        ]} 
                      />
                    </View>
                  </View>
                  
                  <View style={styles.progressItem}>
                    <Text style={styles.progressLabel}>Protein</Text>
                    <Text style={styles.progressValue}>
                      {todayNutrition.protein + (nutrition.protein || 0)}/{userGoals.protein_goal}g
                    </Text>
                    <View style={styles.progressBar}>
                      <View 
                        style={[
                          styles.progressFill, 
                          { 
                            width: `${Math.min(100, ((todayNutrition.protein + (nutrition.protein || 0)) / userGoals.protein_goal) * 100)}%`,
                            backgroundColor: Theme.colors.nutrition.protein
                          }
                        ]} 
                      />
                    </View>
                  </View>
                  
                  <View style={styles.progressItem}>
                    <Text style={styles.progressLabel}>Carbs</Text>
                    <Text style={styles.progressValue}>
                      {todayNutrition.carbs + (nutrition.carbs || 0)}/{userGoals.carbs_goal}g
                    </Text>
                    <View style={styles.progressBar}>
                      <View 
                        style={[
                          styles.progressFill, 
                          { 
                            width: `${Math.min(100, ((todayNutrition.carbs + (nutrition.carbs || 0)) / userGoals.carbs_goal) * 100)}%`,
                            backgroundColor: Theme.colors.nutrition.carbs
                          }
                        ]} 
                      />
                    </View>
                  </View>
                  
                  <View style={styles.progressItem}>
                    <Text style={styles.progressLabel}>Fat</Text>
                    <Text style={styles.progressValue}>
                      {todayNutrition.fat + (nutrition.fat || 0)}/{userGoals.fat_goal}g
                    </Text>
                    <View style={styles.progressBar}>
                      <View 
                        style={[
                          styles.progressFill, 
                          { 
                            width: `${Math.min(100, ((todayNutrition.fat + (nutrition.fat || 0)) / userGoals.fat_goal) * 100)}%`,
                            backgroundColor: Theme.colors.nutrition.fats
                          }
                        ]} 
                      />
                    </View>
                  </View>
                </View>
              </HCard>
            )}

            {/* Macro Breakdown */}
            <HCard variant="elevated" style={styles.macroCard}>
              <Text style={styles.sectionTitle}>Macro Breakdown</Text>
              
              <View style={styles.macroChart}>
                <HProgressRing
                  progress={100}
                  size={120}
                  strokeWidth={20}
                  color={MACRO_COLORS.protein}
                  backgroundColor={Theme.colors.neutral[200]}
                  showPercentage={false}
                  label={`${nutrition.calories || 0}`}
                  sublabel="calories"
                />
                
                {/* Macro segments overlay */}
                <View style={StyleSheet.absoluteFillObject}>
                  <View style={styles.macroSegments}>
                    {/* This would be better with a custom chart component */}
                  </View>
                </View>
              </View>
              
              <View style={styles.macroList}>
                <View style={styles.macroItem}>
                  <View style={[styles.macroDot, { backgroundColor: MACRO_COLORS.protein }]} />
                  <Text style={styles.macroLabel}>Protein</Text>
                  <Text style={styles.macroValue}>{nutrition.protein || 0}g</Text>
                  <Text style={styles.macroPercent}>{Math.round(macroPercentages.protein)}%</Text>
                </View>
                
                <View style={styles.macroItem}>
                  <View style={[styles.macroDot, { backgroundColor: MACRO_COLORS.carbs }]} />
                  <Text style={styles.macroLabel}>Carbs</Text>
                  <Text style={styles.macroValue}>{nutrition.carbs || 0}g</Text>
                  <Text style={styles.macroPercent}>{Math.round(macroPercentages.carbs)}%</Text>
                </View>
                
                <View style={styles.macroItem}>
                  <View style={[styles.macroDot, { backgroundColor: MACRO_COLORS.fats }]} />
                  <Text style={styles.macroLabel}>Fats</Text>
                  <Text style={styles.macroValue}>{nutrition.fat || 0}g</Text>
                  <Text style={styles.macroPercent}>{Math.round(macroPercentages.fats)}%</Text>
                </View>
              </View>
            </HCard>

            {/* Meal Info */}
            <HCard variant="outlined" style={styles.infoCard}>
              <View style={styles.infoRow}>
                <Ionicons name="time-outline" size={20} color={Theme.colors.text.secondary} />
                <Text style={styles.infoLabel}>Prep Time</Text>
                <Text style={styles.infoValue}>{meal.prep_time_minutes || 15} min</Text>
              </View>
              
              <View style={styles.infoDivider} />
              
              <View style={styles.infoRow}>
                <Ionicons name="people-outline" size={20} color={Theme.colors.text.secondary} />
                <Text style={styles.infoLabel}>Servings</Text>
                <Text style={styles.infoValue}>{meal.servings || 1}</Text>
              </View>
              
              {meal.cook_time_minutes && (
                <>
                  <View style={styles.infoDivider} />
                  <View style={styles.infoRow}>
                    <Ionicons name="flame-outline" size={20} color={Theme.colors.text.secondary} />
                    <Text style={styles.infoLabel}>Cook Time</Text>
                    <Text style={styles.infoValue}>{meal.cook_time_minutes} min</Text>
                  </View>
                </>
              )}
            </HCard>

            {/* Bodybuilder Benefits */}
            {meal.bodybuilder_benefits && (
              <HCard variant="gradient" gradientColors={Theme.colors.gradients.purple} style={styles.benefitsCard}>
                <View style={styles.benefitsHeader}>
                  <Ionicons name="trophy" size={20} color="white" />
                  <Text style={styles.benefitsTitle}>Bodybuilder Benefits</Text>
                </View>
                <Text style={styles.benefitsText}>{meal.bodybuilder_benefits}</Text>
              </HCard>
            )}
          </View>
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
        {/* Header with Image Background */}
        <View style={styles.header}>
          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.8)']}
            style={styles.headerGradient}
          >
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <View style={styles.closeButtonBg}>
                <Ionicons name="close" size={24} color={Theme.colors.text.primary} />
              </View>
            </TouchableOpacity>
            
            <View style={styles.headerContent}>
              <HChip
                label={meal.meal_type}
                size="small"
                variant="filled"
                color="primary"
                style={styles.mealTypeChip}
              />
              <Text style={styles.mealName}>{meal.meal_name}</Text>
              {meal.meal_description && (
                <Text style={styles.mealDescription}>{meal.meal_description}</Text>
              )}
            </View>
          </LinearGradient>
        </View>

        {/* Tab Navigation removed - only Overview is shown for now */}

        {/* Content */}
        <ScrollView
          style={styles.content}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.contentContainer}
        >
          {renderTabContent()}
        </ScrollView>

        {/* Bottom Action */}
        <View style={styles.bottomAction}>
          <HButton
            title="Log This Meal"
            variant="gradient"
            size="large"
            fullWidth
            loading={isLogging}
            onPress={handleLogMeal}
            leftIcon={<Ionicons name="checkmark-circle" size={24} color="white" />}
          />
        </View>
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
    height: 250,
    backgroundColor: Theme.colors.neutral[800],
    position: 'relative',
  },
  headerGradient: {
    flex: 1,
    justifyContent: 'space-between',
    padding: Theme.spacing.lg,
  },
  closeButton: {
    alignSelf: 'flex-start',
  },
  closeButtonBg: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: Theme.radius.full,
    padding: Theme.spacing.sm,
  },
  headerContent: {
    marginBottom: Theme.spacing.lg,
  },
  mealTypeChip: {
    alignSelf: 'flex-start',
    marginBottom: Theme.spacing.sm,
  },
  mealName: {
    ...Theme.typography.heading.h3,
    color: 'white',
    marginBottom: Theme.spacing.xs,
  },
  mealDescription: {
    ...Theme.typography.body.medium,
    color: 'rgba(255,255,255,0.8)',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: Theme.colors.background.primary,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.neutral[100],
  },
  tab: {
    flex: 1,
    paddingVertical: Theme.spacing.md,
    alignItems: 'center',
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: Theme.colors.primary[500],
  },
  tabText: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.secondary,
  },
  activeTabText: {
    color: Theme.colors.primary[500],
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    paddingBottom: Theme.spacing.xl,
  },
  tabContent: {
    padding: Theme.spacing.lg,
  },
  macroCard: {
    marginBottom: Theme.spacing.md,
  },
  sectionTitle: {
    ...Theme.typography.heading.h6,
    color: Theme.colors.text.primary,
    marginBottom: Theme.spacing.md,
  },
  macroChart: {
    alignItems: 'center',
    marginVertical: Theme.spacing.lg,
  },
  macroSegments: {
    // Custom chart implementation would go here
  },
  macroList: {
    gap: Theme.spacing.sm,
  },
  macroItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  macroDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: Theme.spacing.sm,
  },
  macroLabel: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.secondary,
    flex: 1,
  },
  macroValue: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.primary,
    fontWeight: '600',
    marginRight: Theme.spacing.md,
  },
  macroPercent: {
    ...Theme.typography.caption.medium,
    color: Theme.colors.text.tertiary,
    minWidth: 40,
    textAlign: 'right',
  },
  infoCard: {
    marginBottom: Theme.spacing.md,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Theme.spacing.sm,
  },
  infoLabel: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.secondary,
    flex: 1,
    marginLeft: Theme.spacing.sm,
  },
  infoValue: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.primary,
    fontWeight: '600',
  },
  infoDivider: {
    height: 1,
    backgroundColor: Theme.colors.neutral[100],
    marginVertical: Theme.spacing.xs,
  },
  benefitsCard: {
    marginBottom: Theme.spacing.md,
  },
  benefitsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Theme.spacing.sm,
  },
  benefitsTitle: {
    ...Theme.typography.heading.h6,
    color: 'white',
    marginLeft: Theme.spacing.sm,
  },
  benefitsText: {
    ...Theme.typography.body.medium,
    color: 'rgba(255,255,255,0.9)',
    lineHeight: 22,
  },
  ingredientsCard: {
    marginBottom: Theme.spacing.md,
  },
  ingredientItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: Theme.spacing.md,
  },
  ingredientCheckbox: {
    marginRight: Theme.spacing.sm,
    marginTop: 2,
  },
  ingredientDetails: {
    flex: 1,
  },
  ingredientName: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.primary,
    fontWeight: '600',
  },
  ingredientAmount: {
    ...Theme.typography.body.small,
    color: Theme.colors.primary[500],
    marginTop: Theme.spacing.xxs,
    fontWeight: '500',
  },
  ingredientPrep: {
    ...Theme.typography.caption.small,
    color: Theme.colors.text.secondary,
    marginTop: Theme.spacing.xxs,
    fontStyle: 'italic',
  },
  instructionsCard: {
    marginBottom: Theme.spacing.md,
  },
  instructionsSection: {
    marginBottom: Theme.spacing.lg,
  },
  instructionsTitle: {
    ...Theme.typography.heading.h6,
    color: Theme.colors.text.primary,
    marginBottom: Theme.spacing.sm,
  },
  instructionsText: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.secondary,
    lineHeight: 24,
  },
  noDataText: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.tertiary,
    textAlign: 'center',
    paddingVertical: Theme.spacing.xl,
  },
  bottomAction: {
    padding: Theme.spacing.lg,
    backgroundColor: Theme.colors.background.primary,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.neutral[100],
  },
  // Progress Indicator Styles
  progressCard: {
    marginBottom: Theme.spacing.md,
  },
  progressSubtitle: {
    ...Theme.typography.body.small,
    color: Theme.colors.text.secondary,
    marginBottom: Theme.spacing.md,
  },
  progressGrid: {
    gap: Theme.spacing.md,
  },
  progressItem: {
    marginBottom: Theme.spacing.sm,
  },
  progressLabel: {
    ...Theme.typography.caption.medium,
    color: Theme.colors.text.secondary,
    marginBottom: Theme.spacing.xxs,
  },
  progressValue: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.primary,
    fontWeight: '600',
    marginBottom: Theme.spacing.xs,
  },
  progressBar: {
    height: 6,
    backgroundColor: Theme.colors.neutral[200],
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
});