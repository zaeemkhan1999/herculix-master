import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
  Alert,
  Modal,
  Animated,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../config/supabase';
import { Theme } from '../../theme';
import { HerculixGradients } from '../../theme/colors';
import { Calendar } from 'react-native-calendars';
import WorkoutGeneratorModal from '../../components/workout/WorkoutGeneratorModal';
import EnhancedMealPlanBuilder from '../../components/nutrition/EnhancedMealPlanBuilder';
import { safeMap, isValidArray } from '../../utils/safeArray';

const { width, height } = Dimensions.get('window');

export default function HomeScreen() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [todayStats, setTodayStats] = useState({
    workouts: 0,
    completedWorkouts: 0,
    streak: 0,
    totalWorkouts: 0,
    caloriesBurned: 0,
    workoutMinutes: 0,
  });
  const [todayWorkouts, setTodayWorkouts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showWorkoutGenerator, setShowWorkoutGenerator] = useState(false);
  const [showMealPlanBuilder, setShowMealPlanBuilder] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const [greeting, setGreeting] = useState('');
  const scrollY = new Animated.Value(0);

  useEffect(() => {
    if (user) {
      loadTodayStats();
      loadTodayWorkouts();
    }
    setDynamicGreeting();
  }, [selectedDate, user]);

  const setDynamicGreeting = () => {
    const hour = new Date().getHours();
    const firstName = user?.user_metadata?.first_name || 'Champion';
    
    if (hour < 12) {
      setGreeting(`Good morning, ${firstName}`);
    } else if (hour < 17) {
      setGreeting(`Good afternoon, ${firstName}`);
    } else {
      setGreeting(`Good evening, ${firstName}`);
    }
  };

  const loadTodayStats = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      
      const [
        todayManualResult,
        todayGeneratedResult,
        completedManualResult,
        completedGeneratedResult,
        userStreak,
        totalManualResult,
        totalGeneratedResult
      ] = await Promise.all([
        supabase.from('manual_plan').select('*', { count: 'exact', head: true }).eq('user_id', user.id).eq('scheduled_date', today),
        supabase.from('generated_workout').select('*', { count: 'exact', head: true }).eq('user_id', user.id).eq('scheduled_date', today),
        supabase.from('manual_plan').select('*', { count: 'exact', head: true }).eq('user_id', user.id).eq('scheduled_date', today).eq('completion_status', 'completed'),
        supabase.from('generated_workout').select('*', { count: 'exact', head: true }).eq('user_id', user.id).eq('scheduled_date', today).eq('completion_status', 'completed'),
        supabase.from('user_streak').select('current_streak').eq('user_id', user.id).single(),
        supabase.from('manual_plan').select('*', { count: 'exact', head: true }).eq('user_id', user.id),
        supabase.from('generated_workout').select('*', { count: 'exact', head: true }).eq('user_id', user.id)
      ]);

      const workoutCount = (todayManualResult?.count || 0) + (todayGeneratedResult?.count || 0);
      const completedCount = (completedManualResult?.count || 0) + (completedGeneratedResult?.count || 0);
      const totalWorkoutCount = (totalManualResult?.count || 0) + (totalGeneratedResult?.count || 0);

      setTodayStats({
        workouts: workoutCount,
        completedWorkouts: completedCount,
        streak: userStreak?.data?.current_streak || 0,
        totalWorkouts: totalWorkoutCount,
        caloriesBurned: completedCount * 350,
        workoutMinutes: completedCount * 45,
      });
    } catch (error) {
      console.error('Error loading today stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadTodayWorkouts = async () => {
    if (!user) return;
    
    try {
      const [manualWorkouts, generatedWorkouts] = await Promise.all([
        supabase
          .from('manual_plan')
          .select('*')
          .eq('user_id', user.id)
          .eq('scheduled_date', selectedDate)
          .limit(3),
        supabase
          .from('generated_workout')
          .select('*')
          .eq('user_id', user.id)
          .eq('scheduled_date', selectedDate)
          .limit(3)
      ]);

      const allWorkouts = [
        ...(manualWorkouts?.data || []).map(w => ({ ...w, type: 'manual' })),
        ...(generatedWorkouts?.data || []).map(w => ({ ...w, type: 'generated' }))
      ];

      setTodayWorkouts(allWorkouts || []);
    } catch (error) {
      console.error('Error loading today workouts:', error);
      setTodayWorkouts([]); // Ensure we always set an array on error
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    if (dateString === today.toISOString().split('T')[0]) {
      return 'Today';
    } else if (dateString === tomorrow.toISOString().split('T')[0]) {
      return 'Tomorrow';
    } else {
      return date.toLocaleDateString('en-US', { 
        weekday: 'short', 
        month: 'short', 
        day: 'numeric' 
      });
    }
  };

  const getMotivationalMessage = () => {
    const messages = [
      "Time to crush your goals! 💪",
      "Every rep counts! 🔥",
      "Your only competition is yesterday's you ⚡",
      "Stronger than yesterday 🚀",
      "Progress over perfection 💎",
    ];
    return messages[Math.floor(Math.random() * messages.length)];
  };

  const navigateToWorkout = (workout: any) => {
    if (!workout) return;
    
    const status = workout?.completion_status || 'pending';
    
    if (status === 'completed') {
      (navigation as any).navigate('FullWorkoutDetailScreen', {
        workoutId: workout?.manual_plan_id || workout?.generated_workout_id,
        isManual: !!workout?.manual_plan_id,
      });
    } else {
      (navigation as any).navigate('WorkoutPlayerScreen', {
        workoutId: workout?.manual_plan_id || workout?.generated_workout_id,
        isManual: !!workout?.manual_plan_id,
      });
    }
  };

  // Show loading if user is not ready
  if (!user) {
    console.log('🔧 HomeScreen: User not ready, showing loading...');
    return (
      <LinearGradient colors={HerculixGradients.darkness as any} style={styles.container}>
        <View style={[styles.loadingContainer, { flex: 1, justifyContent: 'center' }]}>
          <ActivityIndicator size="large" color={Theme.colors.primary[500]} />
        </View>
      </LinearGradient>
    );
  }

  console.log('🔧 HomeScreen rendering with user:', !!user);
  console.log('🔧 HomeScreen todayWorkouts:', Array.isArray(todayWorkouts) ? `Array(${todayWorkouts.length})` : typeof todayWorkouts);

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      <LinearGradient colors={HerculixGradients.darkness as any} style={styles.container}>
        <Animated.ScrollView 
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { y: scrollY } } }],
            { useNativeDriver: false }
          )}
          scrollEventThrottle={16}
        >
          {/* Hero Header Section */}
          <View style={styles.heroSection}>
            <LinearGradient
              colors={[Theme.colors.primary[500], Theme.colors.accent.info]}
              style={styles.heroGradient}
            >
              <View style={styles.heroContent}>
                <View style={styles.greetingSection}>
                  <Text style={styles.greeting}>{greeting}</Text>
                  <Text style={styles.motivationalText}>{getMotivationalMessage()}</Text>
                </View>
                
                {/* Date Selector */}
                <TouchableOpacity 
                  style={styles.dateSelector}
                  onPress={() => setShowCalendar(true)}
                >
                  <View style={styles.dateContent}>
                    <Text style={styles.dateText}>{formatDate(selectedDate)}</Text>
                    <Text style={styles.fullDate}>
                      {new Date(selectedDate).toLocaleDateString('en-US', { 
                        month: 'long', 
                        day: 'numeric',
                        year: 'numeric'
                      })}
                    </Text>
                  </View>
                  <Ionicons name="calendar" size={24} color={Theme.colors.text.primary} />
                </TouchableOpacity>
              </View>
            </LinearGradient>
          </View>

          {/* Stats Cards */}
          <View style={styles.statsSection}>
            <View style={styles.statsGrid}>
              <View style={styles.statCard}>
                <LinearGradient
                  colors={[Theme.colors.accent.success, Theme.colors.accent.successLight]}
                  style={styles.statGradient}
                >
                  <Ionicons name="fitness" size={28} color={Theme.colors.text.primary} />
                  <Text style={styles.statNumber}>{todayStats.completedWorkouts}</Text>
                  <Text style={styles.statLabel}>Completed</Text>
                </LinearGradient>
              </View>
              
              <View style={styles.statCard}>
                <LinearGradient
                  colors={[Theme.colors.gradients.sunset[0], Theme.colors.accent.warning]}
                  style={styles.statGradient}
                >
                  <Ionicons name="flame" size={28} color={Theme.colors.text.primary} />
                  <Text style={styles.statNumber}>{todayStats.streak}</Text>
                  <Text style={styles.statLabel}>Day Streak</Text>
                </LinearGradient>
              </View>
            </View>
            
            <View style={styles.statsGrid}>
              <View style={styles.statCard}>
                <LinearGradient
                  colors={[Theme.colors.primary[400], Theme.colors.neutral[900]]}
                  style={styles.statGradient}
                >
                  <Ionicons name="flash" size={28} color={Theme.colors.text.primary} />
                  <Text style={styles.statNumber}>{todayStats.caloriesBurned}</Text>
                  <Text style={styles.statLabel}>Calories</Text>
                </LinearGradient>
              </View>
              
              <View style={styles.statCard}>
                <LinearGradient
                  colors={[Theme.colors.primary[500], Theme.colors.primary[400]]}
                  style={styles.statGradient}
                >
                  <Ionicons name="time" size={28} color={Theme.colors.text.primary} />
                  <Text style={styles.statNumber}>{todayStats.workoutMinutes}</Text>
                  <Text style={styles.statLabel}>Minutes</Text>
                </LinearGradient>
              </View>
            </View>
          </View>

          {/* Quick Actions */}
          <View style={styles.quickActionsSection}>
            <Text style={styles.sectionTitle}>Quick Actions</Text>
            <View style={styles.quickActionsGrid}>
              <TouchableOpacity 
                style={styles.quickActionCard}
                onPress={() => (navigation as any).navigate('AICoachScreen')}
              >
                <LinearGradient
                  colors={[Theme.colors.accent.info, Theme.colors.primary[500]]}
                  style={styles.quickActionGradient}
                >
                  <Ionicons name="fitness" size={32} color={Theme.colors.text.primary} />
                  <Text style={styles.quickActionTitle}>AI Workout</Text>
                  <Text style={styles.quickActionSubtitle}>Generate training plan</Text>
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.quickActionCard}
                onPress={() => setShowMealPlanBuilder(true)}
              >
                <LinearGradient
                  colors={[Theme.colors.accent.success, Theme.colors.accent.successLight]}
                  style={styles.quickActionGradient}
                >
                  <Ionicons name="restaurant" size={32} color={Theme.colors.text.primary} />
                  <Text style={styles.quickActionTitle}>Meal Plan</Text>
                  <Text style={styles.quickActionSubtitle}>Plan your nutrition</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>

          {/* Today's Schedule */}
          <View style={styles.scheduleSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Today's Schedule</Text>
              <TouchableOpacity onPress={() => (navigation as any).navigate('WorkoutMain')}>
                <Text style={styles.viewAllText}>View All</Text>
              </TouchableOpacity>
            </View>
            
            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={Theme.colors.primary[500]} />
              </View>
            ) : isValidArray(todayWorkouts) ? (
              <View style={styles.workoutsContainer}>
                {safeMap(todayWorkouts.slice(0, 3), (workout, index) => (
                  <TouchableOpacity
                    key={workout?.manual_plan_id || workout?.generated_workout_id || `workout-${index}`}
                    style={styles.modernWorkoutCard}
                    onPress={() => navigateToWorkout(workout)}
                  >
                    <View style={styles.workoutCardContent}>
                      <View style={styles.workoutIcon}>
                        <Ionicons 
                          name={workout?.type === 'generated' ? 'flash' : 'create'} 
                          size={24} 
                          color={Theme.colors.primary[500]} 
                        />
                      </View>
                      <View style={styles.workoutDetails}>
                        <Text style={styles.workoutTitle}>
                          {workout?.plan_name || workout?.workout_structure_json?.workout_name || 'Unnamed Workout'}
                        </Text>
                        <Text style={styles.workoutMetaText}>
                          {workout?.workout_structure_json?.estimated_duration_minutes || 45} min • 
                          {workout?.workout_structure_json?.exercises?.length || 'Unknown'} exercises
                        </Text>
                      </View>
                      <View style={styles.workoutStatusIcon}>
                        <Ionicons
                          name={workout?.completion_status === 'completed' ? 'checkmark-circle' : 'play-circle-outline'}
                          size={28}
                          color={workout?.completion_status === 'completed' ? Theme.colors.accent.success : Theme.colors.text.secondary}
                        />
                      </View>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            ) : (
              <View style={styles.emptySchedule}>
                <LinearGradient
                  colors={['rgba(255, 255, 255, 0.1)', 'rgba(255, 255, 255, 0.05)']}
                  style={styles.emptyGradient}
                >
                  <Ionicons name="calendar-outline" size={64} color={Theme.colors.text.tertiary} />
                  <Text style={styles.emptyTitle}>No workouts scheduled</Text>
                  <Text style={styles.emptySubtitle}>Create your first workout with AI Coach</Text>
                  <TouchableOpacity 
                    style={styles.createWorkoutButton}
                    onPress={() => (navigation as any).navigate('AICoachScreen')}
                  >
                    <Text style={styles.createWorkoutText}>Create Workout</Text>
                  </TouchableOpacity>
                </LinearGradient>
              </View>
            )}
          </View>
        </Animated.ScrollView>

        {/* Calendar Modal */}
        <Modal
          visible={showCalendar}
          animationType="slide"
          presentationStyle="pageSheet"
          onRequestClose={() => setShowCalendar(false)}
        >
          <View style={styles.calendarModal}>
            <View style={styles.calendarHeader}>
              <TouchableOpacity onPress={() => setShowCalendar(false)}>
                <Ionicons name="close" size={24} color={Theme.colors.text.secondary} />
              </TouchableOpacity>
              <Text style={styles.calendarTitle}>Select Date</Text>
              <View style={{ width: 24 }} />
            </View>
            <Calendar
              onDayPress={(day) => {
                setSelectedDate(day.dateString);
                setShowCalendar(false);
              }}
              markedDates={{
                [selectedDate]: {
                  selected: true,
                  selectedColor: Theme.colors.primary[500],
                },
              }}
              theme={{
                backgroundColor: Theme.colors.background.primary,
                calendarBackground: Theme.colors.background.primary,
                textSectionTitleColor: Theme.colors.text.secondary,
                selectedDayBackgroundColor: Theme.colors.primary[500],
                selectedDayTextColor: Theme.colors.text.primary,
                todayTextColor: Theme.colors.primary[500],
                dayTextColor: Theme.colors.text.primary,
                textDisabledColor: Theme.colors.text.tertiary,
                dotColor: Theme.colors.primary[500],
                selectedDotColor: Theme.colors.text.primary,
                arrowColor: Theme.colors.primary[500],
                monthTextColor: Theme.colors.text.primary,
                indicatorColor: Theme.colors.primary[500],
                textDayFontFamily: 'monospace',
                textMonthFontFamily: 'monospace',
                textDayHeaderFontFamily: 'monospace',
              }}
            />
          </View>
        </Modal>

        {/* Modals */}
        <WorkoutGeneratorModal
          visible={showWorkoutGenerator}
          onClose={() => setShowWorkoutGenerator(false)}
          onWorkoutGenerated={() => {
            loadTodayWorkouts();
            setShowWorkoutGenerator(false);
          }}
        />

        <EnhancedMealPlanBuilder
          visible={showMealPlanBuilder}
          onClose={() => setShowMealPlanBuilder(false)}
          onPlanCreated={() => {
            setShowMealPlanBuilder(false);
          }}
        />
      </LinearGradient>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  
  // Hero Section
  heroSection: {
    paddingTop: 60,
    paddingBottom: 20,
  },
  heroGradient: {
    paddingHorizontal: 24,
    paddingVertical: 32,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  heroContent: {
    gap: 24,
  },
  greetingSection: {
    gap: 8,
  },
  greeting: {
    fontSize: 28,
    fontWeight: 'bold',
    color: Theme.colors.text.primary,
    fontFamily: 'monospace',
  },
  motivationalText: {
    fontSize: 16,
    color: 'rgba(0, 0, 0, 0.8)',
    fontFamily: 'monospace',
  },
  dateSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
    borderRadius: 16,
    padding: 16,
  },
  dateContent: {
    gap: 4,
  },
  dateText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Theme.colors.text.primary,
    fontFamily: 'monospace',
  },
  fullDate: {
    fontSize: 14,
    color: 'rgba(0, 0, 0, 0.7)',
    fontFamily: 'monospace',
  },

  // Stats Section
  statsSection: {
    paddingHorizontal: 24,
    paddingVertical: 32,
    gap: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 16,
  },
  statCard: {
    flex: 1,
    borderRadius: 20,
    overflow: 'hidden',
  },
  statGradient: {
    padding: 20,
    alignItems: 'center',
    gap: 8,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Theme.colors.text.primary,
    fontFamily: 'monospace',
  },
  statLabel: {
    fontSize: 12,
    color: 'rgba(0, 0, 0, 0.8)',
    fontFamily: 'monospace',
    textAlign: 'center',
  },

  // Quick Actions
  quickActionsSection: {
    paddingHorizontal: 24,
    paddingBottom: 32,
    gap: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Theme.colors.text.primary,
    fontFamily: 'monospace',
  },
  quickActionsGrid: {
    flexDirection: 'row',
    gap: 16,
  },
  quickActionCard: {
    flex: 1,
    borderRadius: 20,
    overflow: 'hidden',
  },
  quickActionGradient: {
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
  quickActionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Theme.colors.text.primary,
    fontFamily: 'monospace',
  },
  quickActionSubtitle: {
    fontSize: 12,
    color: 'rgba(0, 0, 0, 0.8)',
    fontFamily: 'monospace',
    textAlign: 'center',
  },

  // Schedule Section
  scheduleSection: {
    paddingHorizontal: 24,
    paddingBottom: 32,
    gap: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  viewAllText: {
    fontSize: 14,
    color: Theme.colors.primary[500],
    fontFamily: 'monospace',
    fontWeight: 'bold',
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  workoutsContainer: {
    gap: 12,
  },
  modernWorkoutCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
  },
  workoutCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  workoutIcon: {
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
    borderRadius: 12,
    padding: 12,
  },
  workoutDetails: {
    flex: 1,
    gap: 4,
  },
  workoutTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Theme.colors.text.primary,
    fontFamily: 'monospace',
  },
  workoutMetaText: {
    fontSize: 12,
    color: Theme.colors.text.secondary,
    fontFamily: 'monospace',
  },
  workoutStatusIcon: {
    padding: 4,
  },

  // Empty State
  emptySchedule: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  emptyGradient: {
    padding: 40,
    alignItems: 'center',
    gap: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Theme.colors.text.secondary,
    fontFamily: 'monospace',
  },
  emptySubtitle: {
    fontSize: 14,
    color: Theme.colors.text.tertiary,
    fontFamily: 'monospace',
    textAlign: 'center',
  },
  createWorkoutButton: {
    backgroundColor: Theme.colors.primary[500],
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 12,
    marginTop: 8,
  },
  createWorkoutText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: Theme.colors.text.primary,
    fontFamily: 'monospace',
  },

  // Calendar Modal
  calendarModal: {
    flex: 1,
    backgroundColor: Theme.colors.background.primary,
  },
  calendarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
  },
  calendarTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Theme.colors.text.primary,
    fontFamily: 'monospace',
  },
});