import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
  RefreshControl,
  Animated,
  StatusBar,
  Platform,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../config/supabase';
import { Theme } from '../../theme';
import { HCard, HButton, HProgressRing, HChip, HAvatar } from '../../components/ui';
import DesignSystem from '../../theme/designSystem';

const { width, height } = Dimensions.get('window');

interface WorkoutData {
  id: string;
  name: string;
  muscle_groups: string[];
  duration_minutes: number;
  exercises_count: number;
  is_completed: boolean;
  scheduled_date?: string;
  isToday?: boolean;
}

interface NutritionData {
  calories_consumed: number;
  calories_goal: number;
  protein: number;
  carbs: number;
  fats: number;
}

export default function HomeScreenV2() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const scrollY = useRef(new Animated.Value(0)).current;
  
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [greeting, setGreeting] = useState('');
  const [motivationalQuote, setMotivationalQuote] = useState('');
  
  // Data states
  const [todayWorkout, setTodayWorkout] = useState<WorkoutData | null>(null);
  const [nutritionData, setNutritionData] = useState<NutritionData>({
    calories_consumed: 0,
    calories_goal: 2150,
    protein: 0,
    carbs: 0,
    fats: 0,
  });
  const [streak, setStreak] = useState(0);
  const [weeklyProgress, setWeeklyProgress] = useState(0);
  const [showNoWorkoutPopup, setShowNoWorkoutPopup] = useState(false);

  useEffect(() => {
    setDynamicGreeting();
    loadDashboardData();
  }, [user]);

  const setDynamicGreeting = () => {
    const hour = new Date().getHours();
    const name = user?.user_metadata?.full_name?.split(' ')[0] || 'Champion';
    
    if (hour < 12) {
      setGreeting(`Good morning, ${name}`);
      setMotivationalQuote('Rise and grind! Today is your day to conquer.');
    } else if (hour < 17) {
      setGreeting(`Good afternoon, ${name}`);
      setMotivationalQuote('Keep pushing! You\'re halfway through an amazing day.');
    } else {
      setGreeting(`Good evening, ${name}`);
      setMotivationalQuote('Finish strong! Your dedication today shapes tomorrow.');
    }
  };

  const loadDashboardData = async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      
      // Load next scheduled workout (not just today's)
      const today = new Date().toISOString().split('T')[0];
      const { data: workouts } = await supabase
        .from('generated_workout')
        .select('*')
        .eq('user_id', user.id)
        .gte('scheduled_date', today)
        .eq('is_completed', false)
        .order('scheduled_date', { ascending: true })
        .limit(1)
        .single();
      
      if (workouts) {
        const workoutStructure = workouts.workout_structure_json || {};
        setTodayWorkout({
          id: workouts.generated_workout_id || workouts.id,
          name: workoutStructure.workout_name || workouts.name || 'Workout',
          muscle_groups: workoutStructure.muscle_groups || workouts.muscle_groups || [],
          duration_minutes: workoutStructure.estimated_duration || workouts.duration_minutes || 45,
          exercises_count: workoutStructure.total_exercises || workoutStructure.exercises?.length || 6,
          is_completed: workouts.is_completed || false,
          scheduled_date: workouts.scheduled_date,
          isToday: workouts.scheduled_date === today,
        });
      }
      
      // Load nutrition data and user goals
      const [nutritionLogs, userGoals] = await Promise.all([
        supabase
          .from('food_log')
          .select('calories, protein, carbs, fat')
          .eq('user_id', user.id)
          .eq('date', today),
        supabase
          .from('user_macro_goals')
          .select('calories_goal, protein_goal, carbs_goal, fat_goal')
          .eq('user_id', user.id)
          .single()
      ]);
      
      // Set user goals
      if (userGoals.data) {
        setNutritionData(prev => ({
          ...prev,
          calories_goal: userGoals.data.calories_goal || 2000,
          protein_goal: userGoals.data.protein_goal || 150,
          carbs_goal: userGoals.data.carbs_goal || 250,
          fat_goal: userGoals.data.fat_goal || 67,
        }));
      }
      
      // Calculate today's totals
      if (nutritionLogs.data && nutritionLogs.data.length > 0) {
        const totals = nutritionLogs.data.reduce((acc, log) => ({
          calories_consumed: acc.calories_consumed + (log.calories || 0),
          protein: acc.protein + (log.protein || 0),
          carbs: acc.carbs + (log.carbs || 0),
          fats: acc.fats + (log.fat || 0),
        }), { calories_consumed: 0, protein: 0, carbs: 0, fats: 0 });
        
        setNutritionData(prev => ({ ...prev, ...totals }));
      }
      
      // Load streak data
      const { data: activityLogs } = await supabase
        .from('daily_activity_log')
        .select('*')
        .eq('user_id', user.id)
        .order('activity_date', { ascending: false })
        .limit(30);
      
      if (activityLogs) {
        let currentStreak = 0;
        const today = new Date().toISOString().split('T')[0];
        
        for (let i = 0; i < activityLogs.length; i++) {
          const logDate = new Date(activityLogs[i].activity_date);
          const expectedDate = new Date();
          expectedDate.setDate(expectedDate.getDate() - i);
          
          if (logDate.toISOString().split('T')[0] === expectedDate.toISOString().split('T')[0] &&
              (activityLogs[i].has_workout || activityLogs[i].has_nutrition)) {
            currentStreak++;
          } else {
            break;
          }
        }
        
        setStreak(currentStreak);
      }
      
      // Calculate weekly progress
      const weeklyWorkouts = activityLogs?.filter(log => {
        const logDate = new Date(log.activity_date);
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        return logDate >= weekAgo && log.has_workout;
      }).length || 0;
      
      setWeeklyProgress((weeklyWorkouts / 7) * 100);
      
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDashboardData();
    setRefreshing(false);
  };

  const handleStartWorkout = () => {
    if (!todayWorkout) {
      setShowNoWorkoutPopup(true);
      return;
    }
    
    // Navigate to workout player with the next workout
    (navigation as any).navigate('WorkoutPlayerScreen', {
      workoutId: todayWorkout.id,
      workoutName: todayWorkout.name,
      isManual: false,
    });
  };

  const headerHeight = scrollY.interpolate({
    inputRange: [0, 100],
    outputRange: [200, 120],
    extrapolate: 'clamp',
  });

  const headerOpacity = scrollY.interpolate({
    inputRange: [0, 100],
    outputRange: [1, 0.8],
    extrapolate: 'clamp',
  });

  if (loading && !refreshing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Theme.colors.primary[500]} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={Theme.colors.primary[500]} translucent={false} />
      
      {/* Modern Header */}
      <Animated.View style={[styles.headerContainer, { height: headerHeight }]}>
        <View style={styles.headerBackground} />
        
        <Animated.View style={[styles.headerContent, { opacity: headerOpacity }]}>
          <View style={styles.headerTop}>
            <View style={styles.greetingContainer}>
              <Text style={styles.greeting}>{greeting}</Text>
              <Text style={styles.motivationalQuote}>{motivationalQuote}</Text>
            </View>
            <TouchableOpacity 
              onPress={() => navigation.navigate('ProfileScreen' as never)}
              style={styles.avatarContainer}
            >
              <HAvatar
                name={user?.user_metadata?.full_name || 'User'}
                size="medium"
                showBadge={true}
              />
            </TouchableOpacity>
          </View>
          
          {/* Modern Quick Stats Cards */}
          <View style={styles.quickStats}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{streak}</Text>
              <Text style={styles.statLabel}>Day Streak</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{Math.round(weeklyProgress)}%</Text>
              <Text style={styles.statLabel}>Weekly Goal</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>
                {nutritionData.calories_consumed}/{nutritionData.calories_goal}
              </Text>
              <Text style={styles.statLabel}>Calories</Text>
            </View>
          </View>
        </Animated.View>
      </Animated.View>

      {/* Main Content */}
      <Animated.ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: false }
        )}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Theme.colors.primary[500]}
          />
        }
      >
        {/* Next Workout Card */}
        <HCard
          variant="elevated"
          onPress={() => navigation.navigate('WorkoutMain' as never)}
          style={styles.workoutCard}
        >
          <View style={styles.cardHeader}>
            <View>
              <Text style={styles.cardTitle}>
                {todayWorkout ? (todayWorkout.isToday ? "Today's Workout" : "Next Workout") : "Your Workouts"}
              </Text>
              {todayWorkout ? (
                <>
                  <Text style={styles.workoutName}>{todayWorkout.name}</Text>
                  {!todayWorkout.isToday && (
                    <Text style={styles.workoutDate}>
                      Scheduled: {new Date(todayWorkout.scheduled_date!).toLocaleDateString()}
                    </Text>
                  )}
                  <View style={styles.chipContainer}>
                    {todayWorkout.muscle_groups.map((muscle, index) => (
                      <HChip
                        key={index}
                        label={muscle}
                        size="small"
                        variant="outlined"
                        color="primary"
                        style={styles.muscleChip}
                      />
                    ))}
                  </View>
                </>
              ) : (
                <Text style={styles.noWorkoutText}>No workouts scheduled</Text>
              )}
            </View>
            
            {todayWorkout && (
              <HProgressRing
                progress={todayWorkout.is_completed ? 100 : 0}
                size={60}
                strokeWidth={6}
                color={Theme.colors.primary[500]}
                showPercentage={false}
                label={todayWorkout.is_completed ? '✓' : `${todayWorkout.exercises_count}`}
                sublabel={todayWorkout.is_completed ? 'Done' : 'exercises'}
              />
            )}
          </View>
          
          <HButton
            title={todayWorkout ? "Start Workout" : "Plan Workout"}
            variant="gradient"
            size="medium"
            fullWidth
            style={styles.startButton}
            onPress={todayWorkout ? handleStartWorkout : () => navigation.navigate('AICoachScreen' as never)}
            rightIcon={<Ionicons name={todayWorkout ? "arrow-forward" : "sparkles"} size={20} color={Theme.colors.text.inverse} />}
          />
        </HCard>

        {/* Nutrition Overview */}
        <HCard variant="elevated" style={styles.nutritionCard}>
          <TouchableOpacity
            onPress={() => navigation.navigate('NutritionMain' as never)}
            activeOpacity={0.7}
          >
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Nutrition Today</Text>
              <Ionicons name="chevron-forward" size={24} color={Theme.colors.text.secondary} />
            </View>
            
            <View style={styles.nutritionProgress}>
              <HProgressRing
                progress={(nutritionData.calories_consumed / nutritionData.calories_goal) * 100}
                size={80}
                strokeWidth={8}
                color={Theme.colors.accent.success}
                label={`${nutritionData.calories_consumed}`}
                sublabel="calories"
              />
              
              <View style={styles.macrosContainer}>
                <View style={styles.macroItem}>
                  <View style={[styles.macroDot, { backgroundColor: Theme.colors.nutrition.protein }]} />
                  <Text style={styles.macroLabel}>Protein</Text>
                  <Text style={styles.macroValue}>{nutritionData.protein}g</Text>
                </View>
                <View style={styles.macroItem}>
                  <View style={[styles.macroDot, { backgroundColor: Theme.colors.nutrition.carbs }]} />
                  <Text style={styles.macroLabel}>Carbs</Text>
                  <Text style={styles.macroValue}>{nutritionData.carbs}g</Text>
                </View>
                <View style={styles.macroItem}>
                  <View style={[styles.macroDot, { backgroundColor: Theme.colors.nutrition.fats }]} />
                  <Text style={styles.macroLabel}>Fats</Text>
                  <Text style={styles.macroValue}>{nutritionData.fats}g</Text>
                </View>
              </View>
            </View>
          </TouchableOpacity>
        </HCard>

        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <TouchableOpacity
            style={[styles.actionCard, styles.actionCardPrimary]}
            onPress={() => navigation.navigate('AICoachScreen' as never)}
          >
            <View style={styles.actionIcon}>
              <Ionicons name="sparkles" size={32} color={Theme.colors.primary[500]} />
            </View>
            <Text style={styles.actionTitle}>AI Workout</Text>
            <Text style={styles.actionSubtitle}>Generate new plan</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.actionCard, styles.actionCardSuccess]}
            onPress={() => navigation.navigate('MealPlannerMain' as never)}
          >
            <View style={styles.actionIcon}>
              <Ionicons name="restaurant" size={32} color={Theme.colors.accent.success} />
            </View>
            <Text style={styles.actionTitle}>Meal Plan</Text>
            <Text style={styles.actionSubtitle}>Plan your nutrition</Text>
          </TouchableOpacity>
        </View>

        {/* Progress Summary */}
        <HCard variant="elevated" style={styles.progressCard}>
          <TouchableOpacity
            onPress={() => navigation.navigate('Progress' as never)}
            activeOpacity={0.7}
          >
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Your Progress</Text>
              <Ionicons name="chevron-forward" size={24} color={Theme.colors.text.secondary} />
            </View>
            
            <View style={styles.progressGrid}>
              <View style={styles.progressItem}>
                <Ionicons name="flame" size={24} color={Theme.colors.accent.error} />
                <Text style={styles.progressValue}>{streak}</Text>
                <Text style={styles.progressLabel}>Day Streak</Text>
              </View>
              
              <View style={styles.progressItem}>
                <Ionicons name="trending-up" size={24} color={Theme.colors.accent.success} />
                <Text style={styles.progressValue}>+5.2%</Text>
                <Text style={styles.progressLabel}>This Week</Text>
              </View>
              
              <View style={styles.progressItem}>
                <Ionicons name="trophy" size={24} color={Theme.colors.accent.warning} />
                <Text style={styles.progressValue}>23</Text>
                <Text style={styles.progressLabel}>Workouts</Text>
              </View>
            </View>
          </TouchableOpacity>
        </HCard>
      </Animated.ScrollView>

      {/* Custom No Workout Popup */}
      <Modal
        visible={showNoWorkoutPopup}
        transparent
        animationType="fade"
        onRequestClose={() => setShowNoWorkoutPopup(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalIconContainer}>
              <Ionicons name="calendar-outline" size={48} color={Theme.colors.text.secondary} />
            </View>
            
            <Text style={styles.modalTitle}>No Planned Workouts</Text>
            <Text style={styles.modalMessage}>
              You don't have any workouts scheduled. Would you like to create a personalized workout plan?
            </Text>
            
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalButtonSecondary}
                onPress={() => setShowNoWorkoutPopup(false)}
              >
                <Text style={styles.modalButtonSecondaryText}>Maybe Later</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.modalButtonPrimary}
                onPress={() => {
                  setShowNoWorkoutPopup(false);
                  navigation.navigate('AICoachScreen' as never);
                }}
              >
                <Text style={styles.modalButtonPrimaryText}>Create Plan</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background.secondary,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Theme.colors.background.secondary,
  },
  headerContainer: {
    position: 'relative',
    overflow: 'hidden',
  },
  headerBackground: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Theme.colors.primary[500],
  },
  headerContent: {
    flex: 1,
    padding: DesignSystem.spacing.lg,
    paddingTop: Platform.OS === 'ios' ? DesignSystem.spacing.md : DesignSystem.spacing.xl,
    justifyContent: 'space-between',
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: DesignSystem.spacing.md,
  },
  greetingContainer: {
    flex: 1,
    marginRight: DesignSystem.spacing.md,
  },
  greeting: {
    ...DesignSystem.text.heading2,
    color: Theme.colors.text.primary,
    marginBottom: DesignSystem.spacing.xs,
  },
  motivationalQuote: {
    ...DesignSystem.text.bodySecondary,
    color: 'rgba(255, 255, 255, 0.9)',
    lineHeight: 20,
  },
  avatarContainer: {
    ...DesignSystem.shadows.medium,
    borderRadius: 25,
  },
  quickStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: DesignSystem.spacing.lg,
    gap: DesignSystem.spacing.sm,
  },
  statCard: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 12,
    padding: DesignSystem.spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  statValue: {
    ...DesignSystem.text.heading3,
    color: Theme.colors.text.primary,
    fontSize: 16,
    fontWeight: '700',
  },
  statLabel: {
    ...DesignSystem.text.caption,
    color: 'rgba(255, 255, 255, 0.9)',
    marginTop: DesignSystem.spacing.xs,
    fontSize: 11,
    textAlign: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: DesignSystem.spacing.lg,
    paddingTop: DesignSystem.spacing.md,
    paddingBottom: DesignSystem.spacing.xxl,
  },
  workoutCard: {
    marginTop: Theme.spacing.lg,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Theme.spacing.md,
  },
  cardTitle: {
    ...Theme.typography.heading.h5,
    color: Theme.colors.text.primary,
    marginBottom: Theme.spacing.xs,
  },
  workoutName: {
    ...Theme.typography.body.large,
    color: Theme.colors.text.secondary,
    marginBottom: Theme.spacing.xs,
  },
  noWorkoutText: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.tertiary,
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: Theme.spacing.xs,
  },
  muscleChip: {
    marginRight: Theme.spacing.xs,
    marginBottom: Theme.spacing.xs,
  },
  startButton: {
    marginTop: Theme.spacing.md,
  },
  nutritionCard: {
    marginTop: Theme.spacing.md,
  },
  nutritionProgress: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: Theme.spacing.md,
  },
  macrosContainer: {
    flex: 1,
    marginLeft: Theme.spacing.lg,
  },
  macroItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Theme.spacing.xs,
  },
  macroDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: Theme.spacing.xs,
  },
  macroLabel: {
    ...Theme.typography.body.small,
    color: Theme.colors.text.secondary,
    flex: 1,
  },
  macroValue: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.primary,
    fontWeight: '600',
  },
  quickActions: {
    flexDirection: 'row',
    marginTop: Theme.spacing.md,
    gap: Theme.spacing.sm,
  },
  actionCard: {
    flex: 1,
    height: 120,
    borderRadius: 16,
    padding: DesignSystem.spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Theme.colors.card.background,
    borderWidth: 1,
    borderColor: Theme.colors.card.border,
    ...DesignSystem.shadows.medium,
  },
  actionCardPrimary: {
    backgroundColor: Theme.colors.primary[50],
    borderColor: Theme.colors.primary[200],
  },
  actionCardSuccess: {
    backgroundColor: Theme.colors.accent.successLight,
    borderColor: Theme.colors.accent.success + '40',
  },
  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: DesignSystem.spacing.sm,
  },
  actionTitle: {
    ...DesignSystem.text.heading3,
    fontSize: 16,
    color: Theme.colors.text.primary,
    marginTop: DesignSystem.spacing.sm,
    textAlign: 'center',
  },
  actionSubtitle: {
    ...DesignSystem.text.caption,
    color: Theme.colors.text.secondary,
    marginTop: DesignSystem.spacing.xs,
    textAlign: 'center',
  },
  progressCard: {
    marginTop: Theme.spacing.md,
  },
  progressGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: Theme.spacing.lg,
  },
  progressItem: {
    alignItems: 'center',
  },
  progressValue: {
    ...Theme.typography.heading.h5,
    color: Theme.colors.text.primary,
    marginTop: Theme.spacing.xs,
  },
  progressLabel: {
    ...Theme.typography.caption.small,
    color: Theme.colors.text.secondary,
    marginTop: Theme.spacing.xxs,
  },
  workoutDate: {
    ...Theme.typography.caption.medium,
    color: Theme.colors.text.secondary,
    marginTop: Theme.spacing.xxs,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Theme.spacing.lg,
  },
  modalContent: {
    backgroundColor: Theme.colors.background.primary,
    borderRadius: Theme.radius.xl,
    padding: Theme.spacing.xl,
    alignItems: 'center',
    maxWidth: width * 0.85,
    width: '100%',
  },
  modalIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Theme.colors.neutral[100],
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Theme.spacing.lg,
  },
  modalTitle: {
    ...Theme.typography.heading.h4,
    color: Theme.colors.text.primary,
    textAlign: 'center',
    marginBottom: Theme.spacing.sm,
  },
  modalMessage: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.secondary,
    textAlign: 'center',
    marginBottom: Theme.spacing.xl,
    lineHeight: 24,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: Theme.spacing.md,
    width: '100%',
  },
  modalButtonSecondary: {
    flex: 1,
    paddingVertical: Theme.spacing.md,
    paddingHorizontal: Theme.spacing.lg,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.neutral[100],
    alignItems: 'center',
  },
  modalButtonSecondaryText: {
    ...Theme.typography.label.medium,
    color: Theme.colors.text.secondary,
  },
  modalButtonPrimary: {
    flex: 1,
    paddingVertical: Theme.spacing.md,
    paddingHorizontal: Theme.spacing.lg,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.primary[500],
    alignItems: 'center',
  },
  modalButtonPrimaryText: {
    ...Theme.typography.label.medium,
    color: Theme.colors.text.primary,
    fontWeight: '600',
  },
});