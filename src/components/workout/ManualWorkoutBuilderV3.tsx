import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  FlatList,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../../config/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Theme } from '../../theme';
import { HCard, HButton, HInput, HChip } from '../ui';

// Helper function to calculate realistic workout duration
const calculateWorkoutDuration = (exercises: Exercise[]): number => {
  if (exercises.length === 0) return 0;
  
  let totalMinutes = 0;
  
  exercises.forEach(exercise => {
    // Parse rep range to get average reps
    const repRange = exercise.rep_range;
    let avgReps = 10; // default
    
    if (repRange.includes('-')) {
      const [min, max] = repRange.split('-').map(n => parseInt(n.trim()));
      avgReps = (min + max) / 2;
    } else if (repRange.includes('x')) {
      avgReps = parseInt(repRange.split('x')[1]?.trim() || '10');
    } else {
      avgReps = parseInt(repRange) || 10;
    }
    
    // Estimate time per set: 30 seconds average + rest time
    const timePerSet = 0.5 + (exercise.rest_seconds / 60); // in minutes
    const exerciseTime = exercise.sets * timePerSet;
    
    totalMinutes += exerciseTime;
  });
  
  // Add 5-10 minutes for warmup/transition between exercises
  const warmupTime = 5;
  const transitionTime = Math.max(0, (exercises.length - 1) * 0.5); // 30 seconds between exercises
  
  return Math.round(totalMinutes + warmupTime + transitionTime);
};

interface Exercise {
  id?: string;
  exercise_name: string;
  sets: number;
  rep_range: string;
  rest_seconds: number;
  rpe_target?: number;
  notes?: string;
  muscle_group?: string;
}

interface DatabaseExercise {
  id: string;
  name: string;
  muscle_group: string;
  instructions?: string;
  equipment?: string;
  video_url?: string;
}

interface ManualWorkoutBuilderProps {
  visible: boolean;
  onClose: () => void;
  onWorkoutCreated?: () => void;
}

export default function ManualWorkoutBuilderV3({ 
  visible, 
  onClose, 
  onWorkoutCreated 
}: ManualWorkoutBuilderProps) {
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [workoutName, setWorkoutName] = useState('');
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(false);
  
  // Exercise search
  const [exerciseSearch, setExerciseSearch] = useState('');
  const [availableExercises, setAvailableExercises] = useState<DatabaseExercise[]>([]);
  const [filteredExercises, setFilteredExercises] = useState<DatabaseExercise[]>([]);
  const [showExerciseSearch, setShowExerciseSearch] = useState(false);
  
  // Current exercise being added
  const [currentExercise, setCurrentExercise] = useState<Exercise>({
    exercise_name: '',
    sets: 3,
    rep_range: '8-12',
    rest_seconds: 90,
    rpe_target: 7,
    notes: '',
  });

  // Freeform builder: no target muscle selection step

  useEffect(() => {
    if (visible) {
      resetForm();
      loadExercisesFromDatabase();
    }
  }, [visible]);

  const resetForm = () => {
    setStep(1);
    setWorkoutName('');
    setExercises([]);
    setExerciseSearch('');
    setShowExerciseSearch(false);
    setCurrentExercise({
      exercise_name: '',
      sets: 3,
      rep_range: '8-12',
      rest_seconds: 90,
      rpe_target: 7,
      notes: '',
    });
  };

  const loadExercisesFromDatabase = async () => {
    try {
      const { data: exercises, error } = await supabase
        .from('exercises')
        .select('id, name, muscle_group, instructions, equipment, video_url')
        .order('name');
      
      if (error) {
        console.error('Error loading exercises:', error);
        return;
      }
      
      setAvailableExercises(exercises || []);
    } catch (error) {
      console.error('Error loading exercises:', error);
    }
  };

  const searchExercises = (query: string) => {
    setExerciseSearch(query);
    
    if (!query.trim()) {
      setFilteredExercises(availableExercises);
      setShowExerciseSearch(true);
      return;
    }
    
    const filtered = availableExercises.filter(exercise => {
      const name = (exercise as any).name || (exercise as any).exercise_name || '';
      const muscle = (exercise as any).muscle_group || '';
      return (
        name.toLowerCase().includes(query.toLowerCase()) ||
        muscle.toLowerCase().includes(query.toLowerCase())
      );
    });
    
    setFilteredExercises(filtered);
    setShowExerciseSearch(true);
  };

  const selectExercise = (exercise: DatabaseExercise) => {
    setCurrentExercise(prev => ({ 
      ...prev, 
      exercise_name: (exercise as any).name || (exercise as any).exercise_name,
      muscle_group: exercise.muscle_group 
    }));
    setExerciseSearch((exercise as any).name || (exercise as any).exercise_name);
    setFilteredExercises([]);
  };

  const addExercise = () => {
    if (!currentExercise.exercise_name.trim()) {
      Alert.alert('Error', 'Please select an exercise');
      return;
    }

    const newExercise: Exercise = {
      ...currentExercise,
      id: Date.now().toString(),
      exercise_name: currentExercise.exercise_name.trim(),
    };

    setExercises(prev => [...prev, newExercise]);
    
    // Reset current exercise
    setCurrentExercise({
      exercise_name: '',
      sets: 3,
      rep_range: '8-12',
      rest_seconds: 90,
      rpe_target: 7,
      notes: '',
    });
    setExerciseSearch('');
    setShowExerciseSearch(false);
  };

  const removeExercise = (id: string) => {
    setExercises(prev => prev.filter(ex => ex.id !== id));
  };

  const saveWorkout = async () => {
    if (!user) return;
    
    if (!workoutName.trim()) {
      Alert.alert('Error', 'Please enter a workout name');
      return;
    }

    if (exercises.length === 0) {
      Alert.alert('Error', 'Please add at least one exercise');
      return;
    }

    setLoading(true);
    try {
      // Create workout structure
    const workoutStructure = {
        workout_name: workoutName,
        workout_goal: 'custom',
      focus: 'Custom',
        estimated_duration_minutes: calculateWorkoutDuration(exercises),
        difficulty_level: 'intermediate',
        exercises: exercises.map(ex => ({
          exercise_name: ex.exercise_name,
          sets: ex.sets,
          rep_range: ex.rep_range,
          rest_seconds: ex.rest_seconds,
          rpe_target: ex.rpe_target,
          notes: ex.notes,
          muscle_group: ex.muscle_group,
        })),
        created_by: 'manual',
        source: 'manual_builder'
      };

      const generateId = () => 'manual_' + Date.now().toString(36) + Math.random().toString(36).substr(2);
      const programId = generateId();
      const workoutId = generateId();

      // Create program first
      const { error: programError } = await supabase
        .from('workout_program')
        .insert({
          program_id: programId,
          user_id: user.id,
          plan_name: workoutName,
          notes: `Manual workout created in builder`,
          session_count: 1,
          split: 'custom',
          is_accepted: true // Auto-accept manual workouts
        });

      if (programError) {
        console.error('Program creation error:', programError);
        throw new Error('Failed to create workout program');
      }

      // Create generated workout
      const { error: workoutError } = await supabase
        .from('generated_workout')
        .insert({
          generated_workout_id: workoutId,
          program_id: programId,
          user_id: user.id,
          scheduled_date: new Date().toISOString().split('T')[0],
          workout_structure_json: workoutStructure,
          notes: `Manual workout`,
          status: 'pending',
          source_type: 'manual'
        });

      if (workoutError) {
        console.error('Workout creation error:', workoutError);
        throw new Error('Failed to create workout');
      }

      Alert.alert(
        '🎉 Workout Created!',
        `Your custom "${workoutName}" workout has been added to your schedule.`,
        [
          {
            text: 'Great!',
            onPress: () => {
              onWorkoutCreated?.();
              onClose();
            },
          },
        ]
      );
    } catch (error: any) {
      console.error('Error saving workout:', error);
      Alert.alert(
        'Error',
        'Failed to save workout. Please try again.\n\n' + (error.message || 'Unknown error')
      );
    } finally {
      setLoading(false);
    }
  };

  const nextStep = () => {
    if (step === 1 && !workoutName.trim()) {
      Alert.alert('Required', 'Please enter a workout name');
      return;
    }
    setStep(step + 1);
  };

  const prevStep = () => {
    setStep(step - 1);
  };

  const renderStepIndicator = () => (
    <View style={styles.stepIndicator}>
      {[1, 2, 3].map((stepNum) => (
        <View key={stepNum} style={styles.stepContainer}>
          <View style={[
            styles.stepCircle,
            step >= stepNum && styles.stepCircleActive
          ]}>
            <Text style={[
              styles.stepNumber,
              step >= stepNum && styles.stepNumberActive
            ]}>
              {stepNum}
            </Text>
          </View>
          {stepNum < 3 && (
            <View style={[
              styles.stepLine,
              step > stepNum && styles.stepLineActive
            ]} />
          )}
        </View>
      ))}
    </View>
  );

  const renderStep1 = () => (
    <ScrollView style={styles.stepContent}>
      <Text style={styles.stepTitle}>Workout Name</Text>
      <Text style={styles.stepSubtitle}>Give your workout a memorable name</Text>
      
      <HInput
        value={workoutName}
        onChangeText={setWorkoutName}
        placeholder="e.g. Push Day, Leg Blast, Upper Power"
        style={styles.nameInput}
      />
      
      <View style={styles.examples}>
        <Text style={styles.examplesTitle}>Popular Names:</Text>
        {['Push Day', 'Pull Day', 'Leg Day', 'Upper Body', 'Full Body', 'Core Blast'].map((name) => (
          <TouchableOpacity
            key={name}
            style={styles.exampleChip}
            onPress={() => setWorkoutName(name)}
          >
            <Text style={styles.exampleText}>{name}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </ScrollView>
  );

  // Removed step 2 (target muscles) for freeform building

  const renderStep3 = () => (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>Add Exercises</Text>
      <Text style={styles.stepSubtitle}>Build your workout with exercises</Text>
      
      {/* Exercise Search */}
      <View style={styles.exerciseSearchContainer}>
        <TextInput
          style={styles.exerciseSearchInput}
          value={exerciseSearch}
          onChangeText={searchExercises}
          placeholder="Search exercises..."
          placeholderTextColor={Theme.colors.text.tertiary}
        />
        <TouchableOpacity 
          style={styles.addExerciseButton}
          onPress={() => setShowExerciseSearch(true)}
        >
          <Ionicons name="add" size={20} color="white" />
        </TouchableOpacity>
      </View>

      {/* Exercise Search Results */}
      {filteredExercises.length > 0 && (
        <View style={styles.searchResults}>
          <FlatList
            data={filteredExercises}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.searchResultItem}
                onPress={() => selectExercise(item)}
              >
                <View>
                  <Text style={styles.searchResultName}>{item.name}</Text>
                  <Text style={styles.searchResultMuscle}>{item.muscle_group}</Text>
                </View>
                <Ionicons name="add-circle" size={24} color={Theme.colors.primary[500]} />
              </TouchableOpacity>
            )}
            style={styles.searchResultsList}
            showsVerticalScrollIndicator={false}
          />
        </View>
      )}

      {/* Exercise Configuration (when exercise is selected) */}
      {currentExercise.exercise_name && (
        <HCard variant="elevated" style={styles.exerciseConfigCard}>
          <Text style={styles.configTitle}>{currentExercise.exercise_name}</Text>
          
          <View style={styles.configRow}>
            <View style={styles.configItem}>
              <Text style={styles.configLabel}>Sets</Text>
              <TextInput
                style={styles.configInput}
                value={currentExercise.sets.toString()}
                onChangeText={(text) => setCurrentExercise(prev => ({ 
                  ...prev, 
                  sets: parseInt(text) || 3 
                }))}
                keyboardType="numeric"
                maxLength={2}
              />
            </View>
            
            <View style={styles.configItem}>
              <Text style={styles.configLabel}>Reps</Text>
              <TextInput
                style={styles.configInput}
                value={currentExercise.rep_range}
                onChangeText={(text) => setCurrentExercise(prev => ({ 
                  ...prev, 
                  rep_range: text 
                }))}
                placeholder="8-12"
              />
            </View>
            
            <View style={styles.configItem}>
              <Text style={styles.configLabel}>Rest (s)</Text>
              <TextInput
                style={styles.configInput}
                value={currentExercise.rest_seconds.toString()}
                onChangeText={(text) => setCurrentExercise(prev => ({ 
                  ...prev, 
                  rest_seconds: parseInt(text) || 90 
                }))}
                keyboardType="numeric"
                maxLength={3}
              />
            </View>
          </View>
          
          <HButton
            title="Add Exercise"
            onPress={addExercise}
            variant="primary"
            style={styles.addButton}
          />
        </HCard>
      )}

      {/* Added Exercises List */}
      <ScrollView style={styles.exercisesList} showsVerticalScrollIndicator={false}>
        {exercises.map((exercise) => (
          <HCard key={exercise.id} variant="outlined" style={styles.exerciseItem}>
            <View style={styles.exerciseHeader}>
              <Text style={styles.exerciseName}>{exercise.exercise_name}</Text>
              <TouchableOpacity onPress={() => removeExercise(exercise.id!)}>
                <Ionicons name="trash-outline" size={20} color={Theme.colors.accent.error} />
              </TouchableOpacity>
            </View>
            <Text style={styles.exerciseDetails}>
              {exercise.sets} sets × {exercise.rep_range} reps • {exercise.rest_seconds}s rest
            </Text>
          </HCard>
        ))}
        
        {exercises.length === 0 && (
          <View style={styles.emptyExercises}>
            <Ionicons name="fitness-outline" size={48} color={Theme.colors.text.tertiary} />
            <Text style={styles.emptyText}>No exercises added yet</Text>
            <Text style={styles.emptySubtext}>Search and add exercises above</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );

  const renderStep4 = () => (
    <ScrollView style={styles.stepContent}>
      <Text style={styles.stepTitle}>Review & Save</Text>
      <Text style={styles.stepSubtitle}>Your workout is ready!</Text>
      
      <HCard variant="elevated" style={styles.reviewCard}>
        <View style={styles.reviewHeader}>
          <Text style={styles.reviewWorkoutName}>{workoutName}</Text>
          <View style={styles.reviewStats}>
            <Text style={styles.reviewStat}>{exercises.length} exercises</Text>
            <Text style={styles.reviewStat}>~{calculateWorkoutDuration(exercises)} min</Text>
          </View>
        </View>
        
        {/* Freeform builder: no target muscles */}
        
        <View style={styles.reviewExercises}>
          {exercises.map((exercise, index) => (
            <Text key={exercise.id} style={styles.reviewExercise}>
              {index + 1}. {exercise.exercise_name} ({exercise.sets}×{exercise.rep_range})
            </Text>
          ))}
        </View>
      </HCard>
    </ScrollView>
  );

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen">
      <LinearGradient colors={Theme.colors.gradients.primary as any} style={styles.container}>
        <KeyboardAvoidingView 
          style={styles.keyboardView}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color="white" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Create Workout</Text>
            <View style={styles.headerRight}>
              {loading && <ActivityIndicator color="white" />}
            </View>
          </View>

          {/* Step Indicator */}
          {renderStepIndicator()}

          {/* Content */}
          <View style={styles.content}>
            {step === 1 && renderStep1()}
            {step === 2 && renderStep3()}
            {step === 3 && renderStep4()}
          </View>

          {/* Bottom Actions */}
          <View style={styles.bottomActions}>
            {step > 1 && (
              <HButton
                title="Back"
                onPress={prevStep}
                variant="secondary"
                style={styles.backButton}
              />
            )}
            
            {step < 3 ? (
              <HButton
                title="Next"
                onPress={nextStep}
                variant="primary"
                style={styles.nextButton}
                rightIcon={<Ionicons name="arrow-forward" size={20} color="white" />}
              />
            ) : (
              <HButton
                title="Save Workout"
                onPress={saveWorkout}
                variant="primary"
                style={styles.saveButton}
                loading={loading}
                rightIcon={<Ionicons name="checkmark" size={20} color="white" />}
              />
            )}
          </View>
        </KeyboardAvoidingView>
      </LinearGradient>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Theme.spacing.lg,
    paddingTop: 60,
    paddingBottom: Theme.spacing.lg,
  },
  headerTitle: {
    ...Theme.typography.heading.h5,
    color: 'white',
    fontWeight: 'bold',
  },
  headerRight: {
    width: 24,
    alignItems: 'center',
  },
  stepIndicator: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Theme.spacing.lg,
    paddingBottom: Theme.spacing.lg,
  },
  stepContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepCircleActive: {
    backgroundColor: 'white',
  },
  stepNumber: {
    ...Theme.typography.body.medium,
    color: 'white',
    fontWeight: 'bold',
  },
  stepNumberActive: {
    color: Theme.colors.primary[500],
  },
  stepLine: {
    width: 24,
    height: 2,
    backgroundColor: 'rgba(255,255,255,0.3)',
    marginHorizontal: Theme.spacing.xs,
  },
  stepLineActive: {
    backgroundColor: 'white',
  },
  content: {
    flex: 1,
    backgroundColor: 'white',
    borderTopLeftRadius: Theme.radius.xl,
    borderTopRightRadius: Theme.radius.xl,
    paddingTop: Theme.spacing.lg,
  },
  stepContent: {
    flex: 1,
    paddingHorizontal: Theme.spacing.lg,
  },
  stepTitle: {
    ...Theme.typography.heading.h4,
    color: Theme.colors.text.primary,
    marginBottom: Theme.spacing.xs,
    fontWeight: 'bold',
  },
  stepSubtitle: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.secondary,
    marginBottom: Theme.spacing.xl,
  },
  nameInput: {
    marginBottom: Theme.spacing.lg,
  },
  examples: {
    marginTop: Theme.spacing.lg,
  },
  examplesTitle: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.secondary,
    marginBottom: Theme.spacing.sm,
    fontWeight: '600',
  },
  exampleChip: {
    backgroundColor: Theme.colors.neutral[100],
    paddingHorizontal: Theme.spacing.md,
    paddingVertical: Theme.spacing.sm,
    borderRadius: Theme.radius.md,
    marginRight: Theme.spacing.sm,
    marginBottom: Theme.spacing.sm,
    alignSelf: 'flex-start',
  },
  exampleText: {
    ...Theme.typography.body.small,
    color: Theme.colors.text.primary,
  },
  muscleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Theme.spacing.sm,
  },
  muscleChip: {
    marginBottom: Theme.spacing.sm,
  },
  exerciseSearchContainer: {
    flexDirection: 'row',
    marginBottom: Theme.spacing.md,
    gap: Theme.spacing.sm,
  },
  exerciseSearchInput: {
    flex: 1,
    backgroundColor: Theme.colors.neutral[50],
    borderRadius: Theme.radius.md,
    paddingHorizontal: Theme.spacing.md,
    paddingVertical: Theme.spacing.sm,
    ...Theme.typography.body.medium,
    color: Theme.colors.text.primary,
  },
  addExerciseButton: {
    backgroundColor: Theme.colors.primary[500],
    borderRadius: Theme.radius.md,
    paddingHorizontal: Theme.spacing.md,
    paddingVertical: Theme.spacing.sm,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 48,
  },
  searchResults: {
    marginBottom: Theme.spacing.lg,
  },
  searchResultsList: {
    maxHeight: 200,
  },
  searchResultItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Theme.spacing.md,
    backgroundColor: Theme.colors.neutral[50],
    borderRadius: Theme.radius.md,
    marginBottom: Theme.spacing.xs,
  },
  searchResultName: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.primary,
    fontWeight: '600',
  },
  searchResultMuscle: {
    ...Theme.typography.caption.medium,
    color: Theme.colors.text.secondary,
  },
  exerciseConfigCard: {
    marginBottom: Theme.spacing.lg,
  },
  configTitle: {
    ...Theme.typography.heading.h6,
    color: Theme.colors.text.primary,
    marginBottom: Theme.spacing.md,
    fontWeight: 'bold',
  },
  configRow: {
    flexDirection: 'row',
    gap: Theme.spacing.md,
    marginBottom: Theme.spacing.md,
  },
  configItem: {
    flex: 1,
  },
  configLabel: {
    ...Theme.typography.caption.medium,
    color: Theme.colors.text.secondary,
    marginBottom: Theme.spacing.xs,
    fontWeight: '600',
  },
  configInput: {
    backgroundColor: Theme.colors.neutral[50],
    borderRadius: Theme.radius.sm,
    paddingHorizontal: Theme.spacing.sm,
    paddingVertical: Theme.spacing.xs,
    ...Theme.typography.body.medium,
    color: Theme.colors.text.primary,
    textAlign: 'center',
  },
  addButton: {
    marginTop: Theme.spacing.sm,
  },
  exercisesList: {
    flex: 1,
    marginTop: Theme.spacing.md,
  },
  exerciseItem: {
    marginBottom: Theme.spacing.sm,
  },
  exerciseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Theme.spacing.xs,
  },
  exerciseName: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.primary,
    fontWeight: '600',
    flex: 1,
  },
  exerciseDetails: {
    ...Theme.typography.caption.medium,
    color: Theme.colors.text.secondary,
  },
  emptyExercises: {
    alignItems: 'center',
    paddingVertical: Theme.spacing.xl * 2,
  },
  emptyText: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.secondary,
    marginTop: Theme.spacing.md,
    fontWeight: '600',
  },
  emptySubtext: {
    ...Theme.typography.caption.medium,
    color: Theme.colors.text.tertiary,
    marginTop: Theme.spacing.xs,
  },
  reviewCard: {
    marginBottom: Theme.spacing.lg,
  },
  reviewHeader: {
    marginBottom: Theme.spacing.md,
  },
  reviewWorkoutName: {
    ...Theme.typography.heading.h5,
    color: Theme.colors.text.primary,
    fontWeight: 'bold',
    marginBottom: Theme.spacing.xs,
  },
  reviewStats: {
    flexDirection: 'row',
    gap: Theme.spacing.md,
  },
  reviewStat: {
    ...Theme.typography.caption.medium,
    color: Theme.colors.text.secondary,
    backgroundColor: Theme.colors.neutral[100],
    paddingHorizontal: Theme.spacing.sm,
    paddingVertical: Theme.spacing.xs,
    borderRadius: Theme.radius.sm,
    fontWeight: '600',
  },
  reviewMuscles: {
    ...Theme.typography.body.small,
    color: Theme.colors.text.secondary,
    marginBottom: Theme.spacing.md,
  },
  reviewExercises: {
    gap: Theme.spacing.xs,
  },
  reviewExercise: {
    ...Theme.typography.body.small,
    color: Theme.colors.text.primary,
  },
  bottomActions: {
    flexDirection: 'row',
    padding: Theme.spacing.lg,
    backgroundColor: 'white',
    gap: Theme.spacing.md,
  },
  backButton: {
    flex: 1,
  },
  nextButton: {
    flex: 2,
  },
  saveButton: {
    flex: 1,
  },
});
