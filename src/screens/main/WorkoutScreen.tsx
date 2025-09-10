import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { supabase } from '../../config/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Theme } from '../../theme';
import { HerculixGradients } from '../../theme/colors';
import WorkoutGeneratorModal from '../../components/workout/WorkoutGeneratorModal';
import AdviceBuilderModal from '../../components/advice/AdviceBuilderModal';
import ManualWorkoutBuilder from '../../components/workout/ManualWorkoutBuilder';
import { safeMap, isValidArray } from '../../utils/safeArray';

export default function WorkoutScreen() {
  const navigation = useNavigation();
  const { user } = useAuth();
  
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [upcomingWorkouts, setUpcomingWorkouts] = useState<any[]>([]);
  const [todayWorkouts, setTodayWorkouts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showWorkoutGenerator, setShowWorkoutGenerator] = useState(false);
  const [showAdviceBuilder, setShowAdviceBuilder] = useState(false);
  const [showManualBuilder, setShowManualBuilder] = useState(false);

  useEffect(() => {
    loadWorkouts();
  }, [selectedDate]);

  useFocusEffect(
    React.useCallback(() => {
      loadWorkouts();
    }, [])
  );

  const loadWorkouts = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

      // Load today's workouts
      const [todayManual, todayGenerated] = await Promise.all([
        supabase
          .from('manual_plan')
          .select('*')
          .eq('user_id', user.id)
          .eq('scheduled_date', today)
          .order('created_at', { ascending: false }),
        supabase
          .from('generated_workout')
          .select('*')
          .eq('user_id', user.id)
          .eq('scheduled_date', today)
          .order('created_at', { ascending: false })
      ]);

      // Load upcoming workouts (next 7 days)
      const [upcomingManual, upcomingGenerated] = await Promise.all([
        supabase
          .from('manual_plan')
          .select('*')
          .eq('user_id', user.id)
          .gt('scheduled_date', today)
          .lte('scheduled_date', nextWeek)
          .order('scheduled_date', { ascending: true }),
        supabase
          .from('generated_workout')
          .select('*')
          .eq('user_id', user.id)
          .gt('scheduled_date', today)
          .lte('scheduled_date', nextWeek)
          .order('scheduled_date', { ascending: true })
      ]);

      // Combine and format today's workouts
      const todayWorkoutsData = [
        ...(todayManual.data || []).map(w => ({ ...w, type: 'manual', isManual: true })),
        ...(todayGenerated.data || []).map(w => ({ ...w, type: 'generated', isManual: false }))
      ];

      // Combine and format upcoming workouts
      const upcomingWorkoutsData = [
        ...(upcomingManual.data || []).map(w => ({ ...w, type: 'manual', isManual: true })),
        ...(upcomingGenerated.data || []).map(w => ({ ...w, type: 'generated', isManual: false }))
      ].sort((a, b) => new Date(a.scheduled_date).getTime() - new Date(b.scheduled_date).getTime());

      setTodayWorkouts(todayWorkoutsData || []);
      setUpcomingWorkouts(upcomingWorkoutsData || []);
    } catch (error) {
      console.error('Error loading workouts:', error);
      setTodayWorkouts([]);
      setUpcomingWorkouts([]);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadWorkouts();
    setRefreshing(false);
  };

  const navigateToWorkoutGenerator = () => {
    setShowWorkoutGenerator(true);
  };

  const navigateToAdviceBuilder = () => {
    setShowAdviceBuilder(true);
  };

  const navigateToWorkoutPlayer = (workout: any) => {
    (navigation as any).navigate('WorkoutPlayerScreen', {
      workoutId: workout.isManual ? workout.manual_plan_id : workout.generated_workout_id,
      workoutName: workout.plan_name || workout.workout_structure_json?.workout_name,
      isManual: workout.isManual
    });
  };

  const navigateToWorkoutDetail = (workout: any) => {
    (navigation as any).navigate('FullWorkoutDetailScreen', {
      workoutId: workout.isManual ? workout.manual_plan_id : workout.generated_workout_id,
      workoutName: workout.plan_name || workout.workout_structure_json?.workout_name,
    });
  };

  const getWorkoutStatus = (workout: any) => {
    if (workout.isManual) {
      return workout.status || 'not_started';
    } else {
      return workout.completion_status || 'not_started';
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

  const renderWorkoutCard = (workout: any, showDate: boolean = false) => {
    const status = getWorkoutStatus(workout);
    const exerciseCount = workout.workout_structure_json?.exercises?.length || 0;
    const estimatedTime = workout.workout_structure_json?.estimated_duration_minutes || 45;

    return (
      <TouchableOpacity
        key={workout.isManual ? workout.manual_plan_id : workout.generated_workout_id}
        style={[
          styles.workoutCard,
          status === 'completed' && styles.completedWorkoutCard
        ]}
        onPress={() => status === 'completed' ? navigateToWorkoutDetail(workout) : navigateToWorkoutPlayer(workout)}
      >
        <View style={styles.workoutHeader}>
          <View style={styles.workoutInfo}>
            {showDate && (
              <Text style={styles.workoutDate}>{formatDate(workout.scheduled_date)}</Text>
            )}
            <Text style={styles.workoutName}>
              {workout.plan_name || workout.workout_structure_json?.workout_name || 'Unnamed Workout'}
            </Text>
            <View style={styles.workoutMeta}>
              <View style={styles.workoutMetaItem}>
                <Ionicons 
                  name={workout.type === 'generated' ? 'flash' : 'create'} 
                  size={12} 
                  color={Theme.colors.primary[500]} 
                />
                <Text style={styles.workoutMetaText}>
                  {workout.type === 'generated' ? 'AI Generated' : 'Manual'}
                </Text>
              </View>
              <View style={styles.workoutMetaItem}>
                <Ionicons name="time" size={12} color={Theme.colors.text.secondary} />
                <Text style={styles.workoutMetaText}>{estimatedTime}min</Text>
              </View>
              <View style={styles.workoutMetaItem}>
                <Ionicons name="fitness" size={12} color={Theme.colors.text.secondary} />
                <Text style={styles.workoutMetaText}>{exerciseCount} exercises</Text>
              </View>
            </View>
          </View>

          <View style={styles.workoutActions}>
            <View style={[
              styles.statusIndicator,
              status === 'completed' && styles.completedIndicator,
              status === 'in_progress' && styles.inProgressIndicator
            ]}>
                             <Ionicons 
                 name={
                   status === 'completed' ? 'checkmark-circle' : 
                   status === 'in_progress' ? 'play-circle' : 'ellipse-outline'
                 }  
                size={24} 
                color={
                  status === 'completed' ? Theme.colors.accent.success :
                  status === 'in_progress' ? Theme.colors.accent.info :
                  Theme.colors.text.secondary
                }
              />
            </View>
          </View>
        </View>

        {/* Exercise Preview */}
        {exerciseCount > 0 && (
          <View style={styles.exercisePreview}>
            {workout.workout_structure_json?.exercises?.slice(0, 3).map((exercise: any, index: number) => (
              <View key={index} style={styles.exerciseTag}>
                <Text style={styles.exerciseTagText}>
                  {exercise.exercise_name || `Exercise ${index + 1}`}
                </Text>
              </View>
            ))}
            {exerciseCount > 3 && (
              <Text style={styles.moreExercises}>+{exerciseCount - 3} more</Text>
            )}
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <LinearGradient
      colors={HerculixGradients.dark as any}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea}>
        <ScrollView 
          style={styles.scrollView}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={Theme.colors.primary[500]}
            />
          }
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>WORKOUTS</Text>
            <Text style={styles.headerSubtitle}>AI-POWERED TRAINING</Text>
          </View>

          {/* Workout Creation Section */}
          <View style={styles.sectionContainer}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>CREATE WORKOUT</Text>
              <TouchableOpacity onPress={navigateToWorkoutGenerator}>
                <Ionicons name="chatbubble-ellipses" size={24} color={Theme.colors.primary[500]} />
              </TouchableOpacity>
            </View>
            
            {/* AI Generated Workout Option */}
            <TouchableOpacity style={styles.aiCoachCard} onPress={() => (navigation as any).navigate('AICoachScreen')}>
              <LinearGradient
                colors={HerculixGradients.power as any}
                style={styles.aiCoachGradient}
              >
                <View style={styles.aiCoachContent}>
                  <Ionicons name="bulb" size={32} color={Theme.colors.text.primary} />
                  <View style={styles.aiCoachText}>
                    <Text style={styles.aiCoachTitle}>AI GENERATE</Text>
                    <Text style={styles.aiCoachSubtitle}>Create AI-powered training plan</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={24} color={Theme.colors.text.primary} />
                </View>
              </LinearGradient>
            </TouchableOpacity>

            {/* Build Your Own Workout Option */}
            <TouchableOpacity style={styles.buildWorkoutCard} onPress={() => setShowManualBuilder(true)}>
              <LinearGradient
                colors={[Theme.colors.primary[500], Theme.colors.neutral[900]]}
                style={styles.buildWorkoutGradient}
              >
                <View style={styles.aiCoachContent}>
                  <Ionicons name="construct" size={32} color={Theme.colors.text.primary} />
                  <View style={styles.aiCoachText}>
                    <Text style={styles.aiCoachTitle}>BUILD YOUR OWN</Text>
                    <Text style={styles.aiCoachSubtitle}>Create custom workout manually</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={24} color={Theme.colors.text.primary} />
                </View>
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* Today's Workouts */}
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>TODAY'S WORKOUTS</Text>
            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator color={Theme.colors.primary[500]} />
              </View>
            ) : isValidArray(todayWorkouts) ? (
              <View style={styles.workoutsContainer}>
                {safeMap(todayWorkouts, (workout) => renderWorkoutCard(workout, false))}
              </View>
            ) : (
              <View style={styles.emptyState}>
                <Ionicons name="fitness-outline" size={48} color={Theme.colors.text.secondary} />
                <Text style={styles.emptyText}>No workout scheduled for today</Text>
                <Text style={styles.emptySubtext}>Generate one with AI Coach above</Text>
              </View>
            )}
          </View>

          {/* Upcoming Workouts */}
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>UPCOMING WORKOUTS</Text>
            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator color={Theme.colors.primary[500]} />
              </View>
            ) : isValidArray(upcomingWorkouts) ? (
              <View style={styles.workoutsContainer}>
                {safeMap(upcomingWorkouts, (workout) => renderWorkoutCard(workout, true))}
              </View>
            ) : (
              <View style={styles.emptyState}>
                <Ionicons name="calendar-outline" size={48} color={Theme.colors.text.secondary} />
                <Text style={styles.emptyText}>No upcoming workouts</Text>
                <Text style={styles.emptySubtext}>Your future workouts will appear here</Text>
              </View>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>

      {/* Direct Action Modals */}
      <WorkoutGeneratorModal
        visible={showWorkoutGenerator}
        onClose={() => setShowWorkoutGenerator(false)}
        onWorkoutGenerated={() => {
          loadWorkouts();
          setShowWorkoutGenerator(false);
        }}
      />

      <AdviceBuilderModal
        visible={showAdviceBuilder}
        onClose={() => setShowAdviceBuilder(false)}
      />

      <ManualWorkoutBuilder
        visible={showManualBuilder}
        onClose={() => setShowManualBuilder(false)}
        onWorkoutCreated={() => {
          setShowManualBuilder(false);
          loadWorkouts(); // Refresh the workout list
        }}
      />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 24,
    paddingVertical: 32,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: Theme.colors.text.primary,
    letterSpacing: 4,
    fontFamily: 'monospace',
  },
  headerSubtitle: {
    fontSize: 12,
    color: Theme.colors.primary[500],
    letterSpacing: 2,
    marginTop: 4,
    fontFamily: 'monospace',
  },
  sectionContainer: {
    paddingHorizontal: 24,
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Theme.colors.text.secondary,
    letterSpacing: 2,
    marginBottom: 16,
    fontFamily: 'monospace',
  },
  aiCoachCard: {
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 12,
  },
  aiCoachGradient: {
    padding: 20,
  },
  buildWorkoutCard: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  buildWorkoutGradient: {
    padding: 20,
  },
  aiCoachContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  aiCoachText: {
    flex: 1,
    marginLeft: 16,
  },
  aiCoachTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Theme.colors.text.primary,
    marginBottom: 4,
    letterSpacing: 1,
    fontFamily: 'monospace',
  },
  aiCoachSubtitle: {
    fontSize: 14,
    color: Theme.colors.neutral[100],
  },
  emptyState: {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: 16,
    padding: 40,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
  },
  emptyText: {
    fontSize: 16,
    color: Theme.colors.text.primary,
    marginTop: 16,
    fontWeight: '600',
  },
  emptySubtext: {
    fontSize: 12,
    color: Theme.colors.text.secondary,
    marginTop: 4,
    textAlign: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  loadingContainer: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  workoutsContainer: {
    gap: 12,
  },
  workoutCard: {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
  },
  completedWorkoutCard: {
    borderColor: Theme.colors.accent.success,
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
  },
  workoutHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  workoutInfo: {
    flex: 1,
    marginRight: 16,
  },
  workoutDate: {
    fontSize: 12,
    color: Theme.colors.primary[500],
    fontWeight: 'bold',
    marginBottom: 4,
    fontFamily: 'monospace',
  },
  workoutName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Theme.colors.text.primary,
    marginBottom: 8,
    fontFamily: 'monospace',
  },
  workoutMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  workoutMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  workoutMetaText: {
    fontSize: 12,
    color: Theme.colors.text.secondary,
    fontFamily: 'monospace',
  },
  workoutActions: {
    alignItems: 'center',
  },
  statusIndicator: {
    padding: 4,
  },
  completedIndicator: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    borderRadius: 12,
  },
  inProgressIndicator: {
    backgroundColor: 'rgba(59, 130, 246, 0.2)',
    borderRadius: 12,
  },
  exercisePreview: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  exerciseTag: {
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  exerciseTagText: {
    fontSize: 10,
    color: Theme.colors.primary[500],
    fontFamily: 'monospace',
  },
  moreExercises: {
    fontSize: 10,
    color: Theme.colors.text.secondary,
    fontFamily: 'monospace',
    alignSelf: 'center',
  },
}); 