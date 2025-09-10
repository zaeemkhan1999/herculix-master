import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  Dimensions,
  StatusBar,
  Animated,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRoute, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

import { supabase } from '../../config/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Theme } from '../../theme';
import { HCard, HButton, HProgressRing, HChip } from '../../components/ui';
import HBottomSheet from '../../components/ui/HBottomSheet';
import { trackWorkoutActivity } from '../../lib/progress/activityTracker';

const { width, height } = Dimensions.get('window');

interface ExerciseSet {
  set_number: number;
  reps: number;
  weight?: number;
  completed: boolean;
  rest_seconds: number;
}

interface Exercise {
  exercise_unit_id: string;
  exercise_name: string;
  sets: ExerciseSet[];
  instructions?: string;
  video_url?: string;
  muscle_group?: string;
  rep_range?: string;
}

export default function WorkoutPlayerScreenV3() {
  const route = useRoute();
  const navigation = useNavigation();
  const { user } = useAuth();
  // Video player instance for expo-video
  
  const { workoutId, workoutName, isManual = false } = route.params as any;
  
  const [loading, setLoading] = useState(true);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
  const [totalTime, setTotalTime] = useState(0);
  const [restTime, setRestTime] = useState(0);
  const [isResting, setIsResting] = useState(false);
  const [showWeightInput, setShowWeightInput] = useState(false);
  const [tempWeight, setTempWeight] = useState('');
  const [selectedSetIndex, setSelectedSetIndex] = useState(0);
  const [completedExercises, setCompletedExercises] = useState(0);
  
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const restTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    loadWorkout();
    startTimer();
    return () => {
      if (timer.current) clearInterval(timer.current as any);
      if (restTimer.current) clearInterval(restTimer.current as any);
    };
  }, []);

  const startTimer = () => {
    timer.current = setInterval(() => {
      setTotalTime(prev => prev + 1);
    }, 1000);
  };

  const startRestTimer = (seconds: number) => {
    setRestTime(seconds);
    setIsResting(true);
    
    restTimer.current = setInterval(() => {
      setRestTime(prev => {
        if (prev <= 1) {
          setIsResting(false);
          if (restTimer.current) clearInterval(restTimer.current as any);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const loadWorkout = async () => {
    try {
      setLoading(true);
      
      const tableName = isManual ? 'manual_plan' : 'generated_workout';
      const idColumn = isManual ? 'manual_plan_id' : 'generated_workout_id';
      const { data: workoutData, error: workoutError } = await supabase
        .from(tableName)
        .select('*')
        .eq(idColumn, workoutId)
        .single();

      if (workoutError) throw workoutError;

      let exerciseData: Exercise[] = [];
      
      if (isManual) {
        // Load manual workout exercises
        const { data: manualExercises, error: exerciseError } = await supabase
          .from('manual_workout_exercises')
          .select('*')
          .eq('workout_id', workoutId)
          .order('exercise_order');

        if (exerciseError) throw exerciseError;

        exerciseData = manualExercises.map((ex: any, index: number) => ({
          exercise_unit_id: `manual_${index}`,
          exercise_name: ex.exercise_name,
          sets: Array.from({ length: ex.sets }, (_, setIndex) => ({
            set_number: setIndex + 1,
            reps: parseInt(ex.rep_range?.split('-')[0] || '10'),
            weight: 0,
            completed: false,
            rest_seconds: ex.rest_seconds || 90,
          })),
          instructions: ex.notes || '',
          video_url: '',
          muscle_group: ex.muscle_group,
          rep_range: ex.rep_range,
        }));
      } else {
        // Load generated workout exercises from JSON structure on generated_workout
        const json = (workoutData as any)?.workout_structure_json;
        const rawExercises: any[] = json?.exercises || [];

        exerciseData = rawExercises.map((ex: any, index: number) => {
          const exerciseName = ex.exercise_name || ex.name || `Exercise ${index + 1}`;
          const setCount = ex.sets || ex.sets_count || 3;
          const repRange = ex.rep_range || ex.reps || '8-12';
          const restSeconds = ex.rest_seconds || ex.rest_time || ex.rest || 60;
          const notes = ex.notes || ex.instructions || '';
          const videoUrl = ex.video_url || ex.video || '';
          const repsStarting = parseInt(repRange.toString().split('-')[0]) || 10;

          return {
            exercise_unit_id: ex.id || `exercise_${index}`,
            exercise_name: exerciseName,
            sets: Array.from({ length: setCount }, (_, i) => ({
              set_number: i + 1,
              reps: repsStarting,
              weight: 0,
              completed: false,
              rest_seconds: restSeconds,
            })),
            instructions: notes,
            video_url: videoUrl,
            muscle_group: ex.muscle_group,
          } as Exercise;
        });
      }

      setExercises(exerciseData);
    } catch (error) {
      console.error('Error loading workout:', error);
      Alert.alert('Error', 'Failed to load workout');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };


  




  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const completeSet = (exerciseIndex: number, setIndex: number) => {
    const updatedExercises = [...exercises];
    updatedExercises[exerciseIndex].sets[setIndex].completed = true;
    setExercises(updatedExercises);

    // Start rest timer
    const restSeconds = updatedExercises[exerciseIndex].sets[setIndex].rest_seconds;
    if (setIndex < updatedExercises[exerciseIndex].sets.length - 1) {
      startRestTimer(restSeconds);
    }

    // Check if exercise is complete
    const allSetsCompleted = updatedExercises[exerciseIndex].sets.every(set => set.completed);
    if (allSetsCompleted && exerciseIndex === currentExerciseIndex) {
      setCompletedExercises(prev => prev + 1);
      
      // Move to next exercise or complete workout
      if (exerciseIndex < exercises.length - 1) {
        setTimeout(() => {
          setCurrentExerciseIndex(exerciseIndex + 1);
        }, 1000);
      }
    }
  };

  const addWeight = (exerciseIndex: number, setIndex: number) => {
    setSelectedSetIndex(setIndex);
    setTempWeight('');
    setShowWeightInput(true);
  };

  const saveWeight = () => {
    const weight = parseFloat(tempWeight);
    if (!isNaN(weight) && weight > 0) {
      const updatedExercises = [...exercises];
      updatedExercises[currentExerciseIndex].sets[selectedSetIndex].weight = weight;
      setExercises(updatedExercises);
    }
    setShowWeightInput(false);
  };

  const completeWorkout = async () => {
    Alert.alert(
      'Complete Workout',
      'Are you sure you want to finish this workout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Complete',
          onPress: async () => {
            try {
              // Track activity for progress
              if (user?.id) {
                await trackWorkoutActivity(user.id);
              }
              
              // Update workout completion in database
              if (isManual) {
                const { error: updateError } = await supabase
                  .from('manual_plan')
                  .update({ 
                    completion_status: 'completed'
                  })
                  .eq('manual_plan_id', workoutId);

                if (updateError) {
                  console.error('Error updating manual workout completion:', updateError);
                  throw updateError;
                }
              } else {
                const { error: updateError } = await supabase
                  .from('generated_workout')
                  .update({ 
                    completion_status: 'completed'
                  })
                  .eq('generated_workout_id', workoutId);

                if (updateError) {
                  console.error('Error updating generated workout completion:', updateError);
                  throw updateError;
                }
              }

              // Save exercise data with weights and calculate volume
              let totalVolume = 0;
              let totalReps = 0;
              let exerciseCount = 0;

              // Calculate totals for all exercises
              exercises.forEach((exercise) => {
                if (exercise.sets.some(set => set.completed)) {
                  exerciseCount++;
                  exercise.sets.forEach((set) => {
                    if (set.completed) {
                      totalReps += set.reps;
                      totalVolume += (set.weight || 0) * set.reps;
                    }
                  });
                }
              });

              // Save individual exercise logs to workout_log table
              for (const exercise of exercises) {
                for (const [setIndex, set] of exercise.sets.entries()) {
                  if (set.completed) {
                    const { error: logError } = await supabase
                      .from('workout_log')
                      .insert({
                        user_id: user?.id,
                        workout_id: workoutId,
                        exercise_unit_id: exercise.exercise_unit_id || `manual_${exercise.exercise_name}`,
                        set_number: set.set_number,
                        reps: set.reps,
                        weight_actual: set.weight || 0,
                        source_type: isManual ? 'manual' : 'generated',
                        source_id: workoutId,
                        date: new Date().toISOString(),
                      });

                    if (logError) {
                      console.warn('Could not save exercise log:', logError);
                    }
                  }
                }
              }

              // Save workout session summary
              const sessionData = {
                user_id: user?.id,
                workout_id: workoutId,
                workout_type: isManual ? 'manual' : 'generated',
                duration_minutes: Math.floor(totalTime / 60),
                total_volume: totalVolume,
                total_reps: totalReps,
                exercise_count: exerciseCount,
                completed_at: new Date().toISOString(),
                exercise_data: exercises.map((exercise) => ({
                  exercise_name: exercise.exercise_name,
                  sets_completed: exercise.sets.filter(set => set.completed).length,
                  total_sets: exercise.sets.length,
                  weights_used: exercise.sets.map(set => set.weight || 0),
                  total_reps: exercise.sets.filter(set => set.completed).reduce((sum, set) => sum + set.reps, 0),
                  volume: exercise.sets.filter(set => set.completed).reduce((sum, set) => sum + ((set.weight || 0) * set.reps), 0),
                })),
              };

              const { error: sessionError } = await supabase
                .from('workout_sessions')
                .insert(sessionData);

              if (sessionError) {
                console.warn('Could not save session data:', sessionError);
              }

              Alert.alert(
                'Workout Complete! 💪',
                `Great job! You completed ${completedExercises} exercises in ${formatTime(totalTime)}.`,
                [{ text: 'OK', onPress: () => navigation.goBack() }]
              );
            } catch (error) {
              console.error('Error completing workout:', error);
              Alert.alert('Error', 'Failed to save workout completion. The workout was completed but may not be recorded.');
              navigation.goBack();
            }
          },
        },
      ]
    );
  };

  const currentExercise = exercises[currentExerciseIndex];

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Theme.colors.primary[500]} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color={Theme.colors.text.primary} />
        </TouchableOpacity>
        
        <View style={styles.headerCenter}>
          <Text style={styles.workoutName}>{workoutName}</Text>
          <Text style={styles.timer}>{formatTime(totalTime)}</Text>
        </View>
        
        <TouchableOpacity style={styles.menuButton}>
          <Ionicons name="ellipsis-horizontal" size={24} color={Theme.colors.text.primary} />
        </TouchableOpacity>
      </View>

      {/* Progress Bar */}
      <View style={styles.progressContainer}>
        <View 
          style={[
            styles.progressBar, 
            { width: `${((currentExerciseIndex + 1) / exercises.length) * 100}%` }
          ]} 
        />
      </View>

      {/* Rest Timer Overlay */}
      {isResting && (
        <View style={styles.restOverlay}>
          <LinearGradient
            colors={['rgba(0,0,0,0.8)', 'rgba(0,0,0,0.9)']}
            style={styles.restContainer}
          >
            <Text style={styles.restTitle}>Rest Time</Text>
            <Text style={styles.restTimer}>{formatTime(restTime)}</Text>
            <HButton
              title="Skip Rest"
              variant="secondary"
              onPress={() => {
                setIsResting(false);
                if (restTimer.current) clearInterval(restTimer.current);
              }}
              style={styles.skipButton}
            />
          </LinearGradient>
        </View>
      )}

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>


        {/* Exercise Info */}
        {currentExercise && (
          <View style={styles.exerciseSection}>
            <HCard variant="elevated" style={styles.exerciseCard}>
              <View style={styles.exerciseHeader}>
                <View>
                  <Text style={styles.exerciseName}>{currentExercise.exercise_name}</Text>
                  <Text style={styles.exerciseProgress}>
                    Exercise {currentExerciseIndex + 1} of {exercises.length}
                  </Text>
                </View>
                {currentExercise.muscle_group && (
                  <HChip 
                    label={currentExercise.muscle_group}
                    variant="filled"
                    size="small"
                  />
                )}
              </View>

              {currentExercise.instructions && (
                <View style={styles.instructionsContainer}>
                  <Text style={styles.instructionsTitle}>Instructions</Text>
                  <Text style={styles.instructions}>{currentExercise.instructions}</Text>
                </View>
              )}

              {/* Sets */}
              <View style={styles.setsContainer}>
                <Text style={styles.setsTitle}>Sets</Text>
                {currentExercise.sets.map((set, setIndex) => (
                  <View key={setIndex} style={styles.setRow}>
                    <View style={styles.setInfo}>
                      <Text style={styles.setNumber}>{set.set_number}</Text>
                      <Text style={styles.setDetails}>
                        {currentExercise.rep_range || `${set.reps} reps`}
                      </Text>
                      {set.weight && set.weight > 0 && (
                        <Text style={styles.setWeight}>{set.weight}kg</Text>
                      )}
                    </View>
                    
                    <View style={styles.setActions}>
                      <TouchableOpacity
                        style={styles.weightButton}
                        onPress={() => addWeight(currentExerciseIndex, setIndex)}
                      >
                        <Ionicons name="fitness" size={20} color={Theme.colors.primary[500]} />
                      </TouchableOpacity>
                      
                      <HButton
                        title={set.completed ? "✓" : "Complete"}
                        variant={set.completed ? "primary" : "secondary"}
                        onPress={() => completeSet(currentExerciseIndex, setIndex)}
                        disabled={set.completed}
                        size="small"
                      />
                    </View>
                  </View>
                ))}
              </View>
            </HCard>
          </View>
        )}

        {/* Navigation */}
        <View style={styles.navigationSection}>
          <HButton
            title="Previous Exercise"
            variant="secondary"
            onPress={() => {
              if (currentExerciseIndex > 0) {
                setCurrentExerciseIndex(currentExerciseIndex - 1);
              }
            }}
            disabled={currentExerciseIndex === 0}
            style={styles.navButton}
          />
          
          <HButton
            title="Next Exercise"
            variant="secondary"
            onPress={() => {
              if (currentExerciseIndex < exercises.length - 1) {
                setCurrentExerciseIndex(currentExerciseIndex + 1);
              }
            }}
            disabled={currentExerciseIndex === exercises.length - 1}
            style={styles.navButton}
          />
        </View>

        {/* Complete Workout Button */}
        <View style={styles.completeSection}>
          <HButton
            title="Complete Workout"
            variant="primary"
            onPress={completeWorkout}
            style={styles.completeWorkoutButton}
            leftIcon={<Ionicons name="checkmark-circle" size={20} color={Theme.colors.text.inverse} />}
          />
        </View>
      </ScrollView>

      {/* Weight Input Modal */}
      <HBottomSheet
        visible={showWeightInput}
        onClose={() => setShowWeightInput(false)}
        title="Add Weight"
      >
        <View style={styles.weightInputContainer}>
          <Text style={styles.weightInputLabel}>
            Set {selectedSetIndex + 1} Weight (kg)
          </Text>
          <TextInput
            style={styles.weightInput}
            value={tempWeight}
            onChangeText={setTempWeight}
            placeholder="Enter weight"
            keyboardType="numeric"
            autoFocus
          />
          <HButton
            title="Save Weight"
            onPress={saveWeight}
            style={styles.saveWeightButton}
          />
        </View>
      </HBottomSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background.primary,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Theme.colors.background.primary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Theme.spacing.md,
    paddingVertical: Theme.spacing.sm,
    backgroundColor: Theme.colors.background.primary,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.neutral[100],
  },
  backButton: {
    padding: Theme.spacing.xs,
  },
  menuButton: {
    padding: Theme.spacing.xs,
  },
  headerCenter: {
    alignItems: 'center',
  },
  workoutName: {
    ...Theme.typography.heading.h6,
    color: Theme.colors.text.primary,
    fontWeight: 'bold',
  },
  timer: {
    ...Theme.typography.caption.medium,
    color: Theme.colors.text.secondary,
  },
  progressContainer: {
    height: 4,
    backgroundColor: Theme.colors.neutral[100],
  },
  progressBar: {
    height: '100%',
    backgroundColor: Theme.colors.primary[500],
  },
  restOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1000,
    justifyContent: 'center',
    alignItems: 'center',
  },
  restContainer: {
    padding: Theme.spacing.xl,
    borderRadius: Theme.radius.lg,
    alignItems: 'center',
    margin: Theme.spacing.lg,
  },
  restTitle: {
    ...Theme.typography.heading.h4,
    color: Theme.colors.text.primary,
    marginBottom: Theme.spacing.sm,
  },
  restTimer: {
    ...Theme.typography.heading.h1,
    color: Theme.colors.text.primary,
    fontWeight: 'bold',
    marginBottom: Theme.spacing.lg,
  },
  skipButton: {
    minWidth: 120,
  },
  content: {
    flex: 1,
  },

  exerciseSection: {
    padding: Theme.spacing.lg,
  },
  exerciseCard: {
    padding: Theme.spacing.lg,
  },
  exerciseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Theme.spacing.md,
  },
  exerciseName: {
    ...Theme.typography.heading.h5,
    color: Theme.colors.text.primary,
    fontWeight: 'bold',
    marginBottom: Theme.spacing.xs,
  },
  exerciseProgress: {
    ...Theme.typography.caption.medium,
    color: Theme.colors.text.secondary,
  },
  instructionsContainer: {
    marginBottom: Theme.spacing.lg,
  },
  instructionsTitle: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.primary,
    fontWeight: '600',
    marginBottom: Theme.spacing.sm,
  },
  instructions: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.secondary,
    lineHeight: 20,
  },
  setsContainer: {
    marginTop: Theme.spacing.md,
  },
  setsTitle: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.primary,
    fontWeight: '600',
    marginBottom: Theme.spacing.md,
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.neutral[100],
  },
  setInfo: {
    flex: 1,
  },
  setNumber: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.primary,
    fontWeight: 'bold',
  },
  setDetails: {
    ...Theme.typography.caption.medium,
    color: Theme.colors.text.secondary,
    marginTop: Theme.spacing.xxs,
  },
  setWeight: {
    ...Theme.typography.caption.small,
    color: Theme.colors.primary[500],
    fontWeight: '600',
    marginTop: Theme.spacing.xxs,
  },
  setActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.sm,
  },
  weightButton: {
    padding: Theme.spacing.sm,
    borderRadius: Theme.radius.sm,
    backgroundColor: Theme.colors.primary[50],
  },
  navigationSection: {
    flexDirection: 'row',
    paddingHorizontal: Theme.spacing.lg,
    gap: Theme.spacing.md,
  },
  navButton: {
    flex: 1,
  },
  completeSection: {
    padding: Theme.spacing.lg,
    paddingTop: Theme.spacing.xl,
  },
  completeWorkoutButton: {
    backgroundColor: Theme.colors.accent.success,
  },
  weightInputContainer: {
    padding: Theme.spacing.lg,
  },
  weightInputLabel: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.primary,
    fontWeight: '600',
    marginBottom: Theme.spacing.md,
  },
  weightInput: {
    borderWidth: 1,
    borderColor: Theme.colors.neutral[200],
    borderRadius: Theme.radius.md,
    padding: Theme.spacing.md,
    fontSize: 16,
    marginBottom: Theme.spacing.lg,
  },
  saveWeightButton: {
    marginTop: Theme.spacing.md,
  },

});
