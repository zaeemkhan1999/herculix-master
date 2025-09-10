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
const SCREEN_HEIGHT = height;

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
  sets: number;
  rep_range: string;
  rest_seconds: number;
  notes: string;
  video_url?: string;
  currentSet: number;
  completed_sets: ExerciseSet[];
}

export default function WorkoutPlayerScreenV2() {
  const route = useRoute();
  const navigation = useNavigation();
  const { user } = useAuth();
  const { workoutId, workoutName, isManual } = route.params as any;
  
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isResting, setIsResting] = useState(false);
  const [restTimer, setRestTimer] = useState(0);
  const [totalTime, setTotalTime] = useState(0);
  const [showExerciseList, setShowExerciseList] = useState(false);
  const [showWeightInput, setShowWeightInput] = useState(false);
  const [currentWeight, setCurrentWeight] = useState('');

  

  const timerInterval = useRef<ReturnType<typeof setInterval> | null>(null);
  const workoutTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const progressAnimation = useRef(new Animated.Value(0)).current;

  const currentExercise = exercises[currentExerciseIndex];
  const totalExercises = exercises.length;
  const completedExercises = exercises.filter(ex => 
    ex.completed_sets.every(set => set.completed)
  ).length;
  const workoutProgress = totalExercises > 0 ? (completedExercises / totalExercises) * 100 : 0;

  useEffect(() => {
    loadWorkoutExercises();
    startWorkoutTimer();
    
    return () => {
      if (timerInterval.current) clearInterval(timerInterval.current as any);
      if (workoutTimer.current) clearInterval(workoutTimer.current as any);
    };
  }, [workoutId]);



  useEffect(() => {
    Animated.timing(progressAnimation, {
      toValue: workoutProgress,
      duration: 500,
      useNativeDriver: false,
    }).start();
  }, [workoutProgress]);

  const startWorkoutTimer = () => {
    workoutTimer.current = setInterval(() => {
      setTotalTime(prev => prev + 1);
    }, 1000);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getExerciseVideoUrl = (exerciseName: string, originalUrl?: string) => {
    // Return a storage path within the bucket (NOT an external URL)
    // 1) If originalUrl references the storage bucket, extract the path
    if (originalUrl) {
      const bucketPathMatch = originalUrl.match(/(?:^|\/)exercise_media\/(.+\.mp4)$/i);
      if (bucketPathMatch) {
        return `exercise_media/${bucketPathMatch[1]}`;
      }
    }

    // 2) Otherwise, derive a slug path from the exercise name
    const slug = exerciseName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '');
    return `exercise_media/${slug}.mp4`;
  };



  const loadWorkoutExercises = async () => {
    try {
      setLoading(true);
      let exerciseData;

      if (isManual) {
        const { data, error } = await supabase
          .from('manual_workout_exercises')
          .select('*')
          .eq('workout_id', workoutId)
          .order('order_in_workout');
        
        if (error) throw error;
        exerciseData = data;
      } else {
        // For generated workouts, exercises are in the workout_structure_json
        const { data: workoutData, error } = await supabase
          .from('generated_workout')
          .select('workout_structure_json')
          .eq('generated_workout_id', workoutId)
          .single();
        
        if (error) throw error;
        
        // Extract exercises from the JSON structure
        exerciseData = workoutData?.workout_structure_json?.exercises || [];
      }

      const formattedExercises: Exercise[] = exerciseData.map((ex, index) => {
        const exerciseName = ex.exercise_name || ex.name || `Exercise ${index + 1}`;
        const setCount = ex.sets || ex.sets_count || 3;
        const repRange = ex.rep_range || ex.reps || '8-12';
        const restSeconds = ex.rest_seconds || ex.rest_time || ex.rest || 60;
        const notes = ex.notes || ex.instructions || '';
        const videoUrl = ex.video_url || ex.video || '';
        
        // Parse rep range to get starting reps
        const repsStarting = parseInt(repRange.toString().split('-')[0]) || 10;

        return {
          exercise_unit_id: ex.id || `exercise_${index}`,
          exercise_name: exerciseName,
          sets: setCount,
          rep_range: repRange.toString(),
          rest_seconds: restSeconds,
          notes: notes,
          video_url: videoUrl,
          currentSet: 1,
          completed_sets: Array.from({ length: setCount }, (_, i) => ({
            set_number: i + 1,
            reps: repsStarting,
            weight: undefined,
            completed: false,
            rest_seconds: restSeconds,
          })),
        };
      });

      setExercises(formattedExercises);
    } catch (error) {
      console.error('Error loading exercises:', error);
      Alert.alert('Error', 'Failed to load workout exercises');
    } finally {
      setLoading(false);
    }
  };

  const startRestTimer = (seconds: number) => {
    setIsResting(true);
    setRestTimer(seconds);
    
    timerInterval.current = setInterval(() => {
      setRestTimer(prev => {
        if (prev <= 1) {
          if (timerInterval.current) clearInterval(timerInterval.current);
          setIsResting(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const skipRest = () => {
    if (timerInterval.current) clearInterval(timerInterval.current as any);
    setIsResting(false);
    setRestTimer(0);
  };

  const completeSet = () => {
    if (!currentExercise) return;

    const weight = currentWeight ? parseFloat(currentWeight) : undefined;
    
    const updatedExercises = [...exercises];
    const setIndex = currentExercise.currentSet - 1;
    
    updatedExercises[currentExerciseIndex].completed_sets[setIndex] = {
      ...updatedExercises[currentExerciseIndex].completed_sets[setIndex],
      completed: true,
      weight,
    };

    if (currentExercise.currentSet < currentExercise.sets) {
      updatedExercises[currentExerciseIndex].currentSet += 1;
      startRestTimer(currentExercise.rest_seconds);
    } else {
      // Move to next exercise
      if (currentExerciseIndex < exercises.length - 1) {
        setCurrentExerciseIndex(currentExerciseIndex + 1);
      }
    }

    setExercises(updatedExercises);
    setCurrentWeight('');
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
              if (user?.id) {
                await trackWorkoutActivity(user.id);
              }
              
              const { error } = await supabase
                .from(isManual ? 'manual_workouts' : 'generated_workout')
                .update({ is_completed: true, completed_at: new Date().toISOString() })
                .eq('id', workoutId);

              if (error) throw error;

              Alert.alert(
                'Workout Complete! 💪',
                `Great job! You completed ${completedExercises} exercises in ${formatTime(totalTime)}.`,
                [{ text: 'OK', onPress: () => navigation.goBack() }]
              );
            } catch (error) {
              console.error('Error completing workout:', error);
              Alert.alert('Error', 'Failed to save workout completion');
            }
          },
        },
      ]
    );
  };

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
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={Theme.colors.text.primary} />
        </TouchableOpacity>
        
        <View style={styles.headerCenter}>
          <Text style={styles.workoutName}>{workoutName}</Text>
          <Text style={styles.timer}>{formatTime(totalTime)}</Text>
        </View>
        
        <TouchableOpacity onPress={() => setShowExerciseList(true)} style={styles.menuButton}>
          <Ionicons name="list" size={24} color={Theme.colors.text.primary} />
        </TouchableOpacity>
      </View>

      {/* Progress Bar */}
      <View style={styles.progressContainer}>
        <Animated.View
          style={[
            styles.progressBar,
            {
              width: '100%',
            },
          ]}
        />
      </View>

      

      {/* Main Content */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Current Set Card */}
        <HCard variant="elevated" style={styles.currentSetCard}>
          <View style={styles.setHeader}>
            <Text style={styles.setTitle}>Current Set</Text>
            <HProgressRing
              progress={(currentExercise?.currentSet || 0) / (currentExercise?.sets || 1) * 100}
              size={60}
              strokeWidth={6}
              label={`${currentExercise?.currentSet || 0}/${currentExercise?.sets || 0}`}
              sublabel="sets"
            />
          </View>
          
          {currentExercise?.notes && (
            <View style={styles.notesContainer}>
              <Ionicons name="information-circle" size={16} color={Theme.colors.text.secondary} />
              <Text style={styles.notesText}>{currentExercise.notes}</Text>
            </View>
          )}
          
          <View style={styles.setActions}>
            <TouchableOpacity
              style={styles.weightButton}
              onPress={() => setShowWeightInput(true)}
            >
              <Ionicons name="barbell" size={20} color={Theme.colors.text.secondary} />
              <Text style={styles.weightButtonText}>
                {currentWeight || 'Add Weight'}
              </Text>
            </TouchableOpacity>
            
            <HButton
              title={isResting ? `Rest ${restTimer}s` : 'Complete Set'}
              variant="gradient"
              size="medium"
              onPress={isResting ? skipRest : completeSet}
              disabled={currentExercise?.currentSet > currentExercise?.sets}
              style={styles.completeButton}
            />
          </View>
        </HCard>

        {/* Previous Sets */}
        {currentExercise && currentExercise.completed_sets.some(set => set.completed) && (
          <HCard variant="outlined" style={styles.previousSetsCard}>
            <Text style={styles.sectionTitle}>Previous Sets</Text>
            {currentExercise.completed_sets.map((set, index) => (
              set.completed && (
                <View key={index} style={styles.previousSet}>
                  <Text style={styles.setNumber}>Set {set.set_number}</Text>
                  <View style={styles.setDetails}>
                    <HChip
                      label={`${set.reps} reps`}
                      size="small"
                      variant="filled"
                      color="primary"
                    />
                    {set.weight && (
                      <HChip
                        label={`${set.weight} lbs`}
                        size="small"
                        variant="outlined"
                        color="neutral"
                        style={styles.weightChip}
                      />
                    )}
                  </View>
                </View>
              )
            ))}
          </HCard>
        )}

        {/* Complete Workout Button */}
        {completedExercises === totalExercises && totalExercises > 0 && (
          <HButton
            title="Complete Workout"
            variant="gradient"
            size="large"
            fullWidth
            onPress={completeWorkout}
            style={styles.completeWorkoutButton}
            gradientColors={Theme.colors.gradients.success}
          />
        )}
      </ScrollView>

      {/* Exercise List Bottom Sheet */}
      <HBottomSheet
        visible={showExerciseList}
        onClose={() => setShowExerciseList(false)}
        title="Workout Overview"
        height={SCREEN_HEIGHT * 0.7}
      >
        <View style={styles.exerciseListHeader}>
          <Text style={styles.progressText}>
            {completedExercises} of {totalExercises} exercises completed
          </Text>
          <HProgressRing
            progress={workoutProgress}
            size={80}
            strokeWidth={8}
            color={Theme.colors.accent.success}
          />
        </View>
        
        {exercises.map((exercise, index) => {
          const isCompleted = exercise.completed_sets.every(set => set.completed);
          const isCurrent = index === currentExerciseIndex;
          
          return (
            <TouchableOpacity
              key={index}
              style={[
                styles.exerciseListItem,
                isCurrent && styles.currentExerciseItem,
                isCompleted && styles.completedExerciseItem,
              ]}
              onPress={() => {
                setCurrentExerciseIndex(index);
                setShowExerciseList(false);
              }}
            >
              <View style={styles.exerciseListIcon}>
                {isCompleted ? (
                  <Ionicons name="checkmark-circle" size={24} color={Theme.colors.accent.success} />
                ) : isCurrent ? (
                  <Ionicons name="play-circle" size={24} color={Theme.colors.primary[500]} />
                ) : (
                  <Ionicons name="ellipse-outline" size={24} color={Theme.colors.text.tertiary} />
                )}
              </View>
              
              <View style={styles.exerciseListContent}>
                <Text style={[styles.exerciseListName, isCompleted && styles.completedText]}>
                  {exercise.exercise_name}
                </Text>
                <Text style={styles.exerciseListDetails}>
                  {exercise.sets} sets • {exercise.rep_range} reps
                </Text>
              </View>
              
              {isCurrent && (
                <HChip label="Current" size="small" color="primary" />
              )}
            </TouchableOpacity>
          );
        })}
      </HBottomSheet>

      {/* Weight Input Bottom Sheet */}
      <HBottomSheet
        visible={showWeightInput}
        onClose={() => setShowWeightInput(false)}
        title="Log Weight"
        height={300}
      >
        <View style={styles.weightInputContainer}>
          <Text style={styles.weightInputLabel}>Weight (lbs)</Text>
          <TextInput
            style={styles.weightInput}
            value={currentWeight}
            onChangeText={setCurrentWeight}
            keyboardType="numeric"
            placeholder="0"
            placeholderTextColor={Theme.colors.text.tertiary}
            autoFocus
          />
          <HButton
            title="Save"
            variant="primary"
            size="medium"
            fullWidth
            onPress={() => setShowWeightInput(false)}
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
    zIndex: 10,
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

  content: {
    flex: 1,
    padding: Theme.spacing.md,
  },
  currentSetCard: {
    marginBottom: Theme.spacing.md,
  },
  setHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Theme.spacing.md,
  },
  setTitle: {
    ...Theme.typography.heading.h5,
    color: Theme.colors.text.primary,
  },
  notesContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: Theme.colors.neutral[50],
    padding: Theme.spacing.sm,
    borderRadius: Theme.radius.sm,
    marginBottom: Theme.spacing.md,
  },
  notesText: {
    ...Theme.typography.body.small,
    color: Theme.colors.text.secondary,
    marginLeft: Theme.spacing.xs,
    flex: 1,
  },
  setActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.sm,
  },
  weightButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Theme.spacing.sm,
    backgroundColor: Theme.colors.neutral[50],
    borderRadius: Theme.radius.md,
    borderWidth: 1,
    borderColor: Theme.colors.neutral[200],
  },
  weightButtonText: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.secondary,
    marginLeft: Theme.spacing.xs,
  },
  completeButton: {
    flex: 1,
  },
  previousSetsCard: {
    marginBottom: Theme.spacing.md,
  },
  sectionTitle: {
    ...Theme.typography.heading.h6,
    color: Theme.colors.text.primary,
    marginBottom: Theme.spacing.md,
  },
  previousSet: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.neutral[100],
  },
  setNumber: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.secondary,
  },
  setDetails: {
    flexDirection: 'row',
    gap: Theme.spacing.xs,
  },
  weightChip: {
    marginLeft: Theme.spacing.xs,
  },
  completeWorkoutButton: {
    marginTop: Theme.spacing.xl,
    marginBottom: Theme.spacing.xl,
  },
  exerciseListHeader: {
    alignItems: 'center',
    marginBottom: Theme.spacing.xl,
  },
  progressText: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.secondary,
    marginBottom: Theme.spacing.md,
  },
  exerciseListItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.neutral[100],
  },
  currentExerciseItem: {
    backgroundColor: Theme.colors.primary[50],
    marginHorizontal: -Theme.spacing.lg,
    paddingHorizontal: Theme.spacing.lg,
  },
  completedExerciseItem: {
    opacity: 0.7,
  },
  exerciseListIcon: {
    marginRight: Theme.spacing.md,
  },
  exerciseListContent: {
    flex: 1,
  },
  exerciseListName: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.primary,
    marginBottom: Theme.spacing.xxs,
  },
  completedText: {
    textDecorationLine: 'line-through',
    color: Theme.colors.text.tertiary,
  },
  exerciseListDetails: {
    ...Theme.typography.caption.medium,
    color: Theme.colors.text.secondary,
  },
  weightInputContainer: {
    alignItems: 'center',
  },
  weightInputLabel: {
    ...Theme.typography.label.large,
    color: Theme.colors.text.primary,
    marginBottom: Theme.spacing.md,
  },
  weightInput: {
    width: 150,
    height: 60,
    fontSize: 32,
    fontWeight: 'bold',
    textAlign: 'center',
    color: Theme.colors.text.primary,
    borderBottomWidth: 2,
    borderBottomColor: Theme.colors.primary[500],
    marginBottom: Theme.spacing.xl,
  },
  saveWeightButton: {
    width: 200,
  },
});