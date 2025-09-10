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
import { HCard, HButton, HChip } from '../../components/ui';

// Modals would be updated to V2
import ManualWorkoutBuilder from '../../components/workout/ManualWorkoutBuilder';

export default function WorkoutScreenV2() {
  const navigation = useNavigation();
  const { user } = useAuth();
  
  const [upcomingWorkouts, setUpcomingWorkouts] = useState<any[]>([]);
  const [todayWorkouts, setTodayWorkouts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showManualBuilder, setShowManualBuilder] = useState(false);

  useFocusEffect(
    React.useCallback(() => {
      loadWorkouts();
    }, [user])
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
        ...(todayManual.data || []).map(w => ({ 
          ...w, 
          type: 'manual', 
          id: w.manual_plan_id,
          name: w.plan_name,
          is_completed: w.status === 'completed'
        })),
        ...(todayGenerated.data || []).map(w => ({ 
          ...w, 
          type: 'generated', 
          id: w.generated_workout_id,
          name: w.name || w.workout_structure_json?.workout_name,
          is_completed: w.completion_status === 'completed'
        }))
      ];

      // Combine and format upcoming workouts
      const upcomingWorkoutsData = [
        ...(upcomingManual.data || []).map(w => ({ 
          ...w, 
          type: 'manual',
          id: w.manual_plan_id,
          name: w.plan_name,
          is_completed: w.status === 'completed'
        })),
        ...(upcomingGenerated.data || []).map(w => ({ 
          ...w, 
          type: 'generated',
          id: w.generated_workout_id,
          name: w.name || w.workout_structure_json?.workout_name,
          is_completed: w.completion_status === 'completed'
        }))
      ].sort((a, b) => new Date(a.scheduled_date).getTime() - new Date(b.scheduled_date).getTime());

      setTodayWorkouts(todayWorkoutsData);
      setUpcomingWorkouts(upcomingWorkoutsData);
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
  
  const navigateToWorkoutPlayer = (workout: any) => {
    (navigation as any).navigate('WorkoutPlayerScreen', {
      workoutId: workout.id,
      workoutName: workout.name || workout.plan_name,
      isManual: workout.type === 'manual'
    });
  };

  const renderWorkoutCard = (workout: any, showDate = false) => {
    const isCompleted = workout.is_completed;
    const exerciseCount = workout.workout_structure_json?.exercises?.length || 
                        workout.exercises?.length || 0;
    const duration = workout.workout_structure_json?.estimated_duration_minutes || 
                    workout.duration_minutes || 45;
    
    return (
      <TouchableOpacity 
        key={workout.id}
        onPress={() => navigateToWorkoutPlayer(workout)}
        style={styles.workoutCardTouch}
      >
        <HCard variant={isCompleted ? "outlined" : "elevated"} style={styles.workoutCard}>
          <View style={styles.cardHeader}>
            <View style={styles.workoutTitleRow}>
              <Text style={styles.workoutName}>{workout.name}</Text>
              {isCompleted && <HChip label="Completed" color="success" size="small"/>}
            </View>
            {showDate && (
              <Text style={styles.workoutDate}>
                {new Date(workout.scheduled_date).toLocaleDateString('en-US', { 
                  weekday: 'short', 
                  month: 'short', 
                  day: 'numeric' 
                })}
              </Text>
            )}
          </View>
          <View style={styles.workoutDetails}>
            <View style={styles.detailItem}>
              <Ionicons name="time-outline" size={16} color={Theme.colors.text.secondary} />
              <Text style={styles.detailText}>{duration} min</Text>
            </View>
            <View style={styles.detailItem}>
              <Ionicons name="fitness-outline" size={16} color={Theme.colors.text.secondary} />
              <Text style={styles.detailText}>{exerciseCount} exercises</Text>
            </View>
            <View style={styles.detailItem}>
              <Ionicons 
                name={workout.type === 'generated' ? 'sparkles' : 'create-outline'} 
                size={16} 
                color={Theme.colors.text.secondary} 
              />
              <Text style={styles.detailText}>
                {workout.type === 'generated' ? 'AI' : 'Manual'}
              </Text>
            </View>
          </View>
        </HCard>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Workouts</Text>
      </View>
      
      <ScrollView
        style={styles.scrollView}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Create Workout */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Create New Workout</Text>
          
          {/* AI Generate - Primary Action */}
          <TouchableOpacity 
            style={styles.aiGenerateButton}
            onPress={() => navigation.navigate('AICoachScreen' as never)}
            activeOpacity={0.9}
          >
            <LinearGradient
              colors={Theme.colors.gradients.purple}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.aiGenerateGradient}
            >
              <View style={styles.aiGenerateContent}>
                <View style={styles.aiIconContainer}>
                  <Ionicons name="sparkles" size={28} color={Theme.colors.text.primary} />
                </View>
                <View style={styles.aiTextContainer}>
                  <Text style={styles.aiGenerateTitle}>AI Workout Generator</Text>
                  <Text style={styles.aiGenerateSubtitle}>Personalized workouts in seconds</Text>
                </View>
                <View style={styles.aiArrowContainer}>
                  <Ionicons name="arrow-forward" size={24} color={Theme.colors.text.primary} />
                </View>
              </View>
            </LinearGradient>
          </TouchableOpacity>
          
          {/* Manual Build - Secondary Action */}
          <TouchableOpacity 
            style={styles.manualBuildButton} 
            onPress={() => setShowManualBuilder(true)}
            activeOpacity={0.7}
          >
            <View style={styles.manualBuildContent}>
              <Ionicons name="construct-outline" size={24} color={Theme.colors.primary[500]} />
              <Text style={styles.manualBuildText}>Build Your Own</Text>
              <Ionicons name="chevron-forward" size={20} color={Theme.colors.text.secondary} />
            </View>
          </TouchableOpacity>
        </View>

        {/* Today's Workouts */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Today's Workouts</Text>
          {loading ? (
            <ActivityIndicator size="large" color={Theme.colors.primary[500]} />
          ) : todayWorkouts.length > 0 ? (
            <View style={styles.workoutsList}>
              {todayWorkouts.map(w => renderWorkoutCard(w))}
            </View>
          ) : (
            <HCard variant="elevated" style={styles.emptyCard}>
              <Ionicons name="fitness-outline" size={48} color={Theme.colors.text.tertiary} />
              <Text style={styles.emptyText}>No workouts scheduled for today</Text>
              <Text style={styles.emptySubtext}>Use the AI Generator above to create one</Text>
            </HCard>
          )}
        </View>

        {/* Upcoming Workouts */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Upcoming</Text>
          {loading ? (
            <ActivityIndicator size="large" color={Theme.colors.primary[500]} />
          ) : upcomingWorkouts.length > 0 ? (
            <View style={styles.workoutsList}>
              {upcomingWorkouts.map(w => renderWorkoutCard(w, true))}
            </View>
          ) : (
            <HCard variant="elevated" style={styles.emptyCard}>
              <Ionicons name="calendar-outline" size={48} color={Theme.colors.text.tertiary} />
              <Text style={styles.emptyText}>No upcoming workouts</Text>
              <Text style={styles.emptySubtext}>Your future workouts will appear here</Text>
            </HCard>
          )}
        </View>
      </ScrollView>

      <ManualWorkoutBuilder
        visible={showManualBuilder}
        onClose={() => setShowManualBuilder(false)}
        onWorkoutCreated={loadWorkouts}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background.secondary,
  },
  header: {
    padding: Theme.spacing.lg,
    backgroundColor: Theme.colors.background.primary,
  },
  headerTitle: {
    ...Theme.typography.heading.h3,
    color: Theme.colors.text.primary,
  },
  scrollView: {
    flex: 1,
  },
  section: {
    padding: Theme.spacing.md,
  },
  sectionTitle: {
    ...Theme.typography.heading.h5,
    color: Theme.colors.text.primary,
    marginBottom: Theme.spacing.md,
  },
  createContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  createText: {
    flex: 1,
    marginLeft: Theme.spacing.md,
  },
  createTitle: {
    ...Theme.typography.heading.h6,
    color: Theme.colors.text.primary,
  },
  createSubtitle: {
    ...Theme.typography.body.small,
    color: 'rgba(255,255,255,0.8)',
  },
  manualButton: {
    marginTop: Theme.spacing.md,
    alignItems: 'center',
  },
  manualText: {
    ...Theme.typography.body.medium,
    color: Theme.colors.primary[500],
    textDecorationLine: 'underline',
  },
  workoutCard: {
    marginBottom: Theme.spacing.md,
  },
  workoutCardTouch: {
    marginBottom: Theme.spacing.sm,
  },
  cardHeader: {
    marginBottom: Theme.spacing.sm,
  },
  workoutTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  workoutName: {
    ...Theme.typography.heading.h6,
    color: Theme.colors.text.primary,
    flex: 1,
  },
  workoutDate: {
    ...Theme.typography.caption.small,
    color: Theme.colors.text.secondary,
    marginTop: Theme.spacing.xs,
  },
  workoutDetails: {
    flexDirection: 'row',
    gap: Theme.spacing.md,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.xs,
  },
  detailText: {
    ...Theme.typography.caption.medium,
    color: Theme.colors.text.secondary,
  },
  workoutsList: {
    marginTop: Theme.spacing.sm,
  },
  emptyCard: {
    alignItems: 'center',
    padding: Theme.spacing.xl,
    marginTop: Theme.spacing.sm,
  },
  emptyText: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.primary,
    marginTop: Theme.spacing.md,
  },
  emptySubtext: {
    ...Theme.typography.body.small,
    color: Theme.colors.text.secondary,
    marginTop: Theme.spacing.xs,
  },
  // New AI Generate Button Styles
  aiGenerateButton: {
    marginBottom: Theme.spacing.md,
    borderRadius: Theme.radius.lg,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  aiGenerateGradient: {
    padding: Theme.spacing.lg,
  },
  aiGenerateContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  aiIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Theme.spacing.md,
  },
  aiTextContainer: {
    flex: 1,
  },
  aiGenerateTitle: {
    ...Theme.typography.heading.h5,
    color: Theme.colors.text.primary,
    fontWeight: '700',
    marginBottom: Theme.spacing.xxs,
  },
  aiGenerateSubtitle: {
    ...Theme.typography.body.medium,
    color: 'rgba(255, 255, 255, 0.9)',
  },
  aiArrowContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  manualBuildButton: {
    backgroundColor: Theme.colors.background.primary,
    borderRadius: Theme.radius.md,
    borderWidth: 1,
    borderColor: Theme.colors.neutral[200],
    padding: Theme.spacing.md,
  },
  manualBuildContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  manualBuildText: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.primary,
    fontWeight: '600',
    flex: 1,
    marginLeft: Theme.spacing.sm,
  },
});