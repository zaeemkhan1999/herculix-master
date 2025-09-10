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
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../../config/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Theme } from '../../theme';
import { HCard, HButton, HInput, HChip } from '../ui';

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
  exercise_name: string;
  muscle_group: string;
  instructions?: string;
  equipment?: string;
}

interface ManualWorkoutBuilderProps {
  visible: boolean;
  onClose: () => void;
  onWorkoutCreated?: () => void;
}

export default function ManualWorkoutBuilderV4({ 
  visible, 
  onClose, 
  onWorkoutCreated 
}: ManualWorkoutBuilderProps) {
  const { user } = useAuth();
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

  useEffect(() => {
    if (visible) {
      resetForm();
      loadExercisesFromDatabase();
    }
  }, [visible]);

  const resetForm = () => {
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
      const { data, error } = await supabase
        .from('exercises')
        .select('*')
        .order('name');

      if (error) throw error;
      
      const formattedExercises = (data || []).map((ex: any) => ({
        id: ex.id,
        exercise_name: ex.name || ex.exercise_name,
        muscle_group: ex.muscle_group,
        instructions: ex.instructions,
        equipment: ex.equipment,
        video_url: ex.video_url,
      }));

      setAvailableExercises(formattedExercises);
      setFilteredExercises(formattedExercises);
    } catch (error) {
      console.error('Error loading exercises:', error);
    }
  };

  const searchExercises = (query: string) => {
    setExerciseSearch(query);
    
    if (!query.trim()) {
      setFilteredExercises(availableExercises);
      return;
    }

    const filtered = availableExercises.filter(exercise =>
      exercise.exercise_name.toLowerCase().includes(query.toLowerCase()) ||
      (exercise.muscle_group || '').toLowerCase().includes(query.toLowerCase())
    );

    setFilteredExercises(filtered);
  };

  const selectExercise = (exercise: DatabaseExercise) => {
    setCurrentExercise(prev => ({
      ...prev,
      exercise_name: exercise.exercise_name,
      muscle_group: exercise.muscle_group,
    }));
    setShowExerciseSearch(false);
    setExerciseSearch('');
  };

  const addExercise = () => {
    if (!currentExercise.exercise_name.trim()) {
      Alert.alert('Error', 'Please enter an exercise name');
      return;
    }

    if (currentExercise.sets < 1 || currentExercise.sets > 10) {
      Alert.alert('Error', 'Sets must be between 1 and 10');
      return;
    }

    const newExercise: Exercise = {
      id: Date.now().toString(),
      exercise_name: currentExercise.exercise_name.trim(),
      sets: currentExercise.sets,
      rep_range: currentExercise.rep_range,
      rest_seconds: currentExercise.rest_seconds,
      rpe_target: currentExercise.rpe_target,
      notes: currentExercise.notes?.trim(),
      muscle_group: currentExercise.muscle_group,
    };

    setExercises(prev => [...prev, newExercise]);
    
    // Reset current exercise form
    setCurrentExercise({
      exercise_name: '',
      sets: 3,
      rep_range: '8-12',
      rest_seconds: 90,
      rpe_target: 7,
      notes: '',
    });
  };

  const removeExercise = (exerciseId: string) => {
    setExercises(prev => prev.filter(ex => ex.id !== exerciseId));
  };

  const saveWorkout = async () => {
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
      // Create manual workout
      const { data: workoutData, error: workoutError } = await supabase
        .from('manual_workouts')
        .insert({
          user_id: user?.id,
          workout_name: workoutName.trim(),
          created_at: new Date().toISOString(),
          is_completed: false,
        })
        .select()
        .single();

      if (workoutError) throw workoutError;

      // Add exercises to the workout
      const exerciseInserts = exercises.map((exercise, index) => ({
        workout_id: workoutData.id,
        exercise_name: exercise.exercise_name,
        sets: exercise.sets,
        rep_range: exercise.rep_range,
        rest_seconds: exercise.rest_seconds,
        rpe_target: exercise.rpe_target,
        notes: exercise.notes,
        muscle_group: exercise.muscle_group,
        exercise_order: index + 1,
      }));

      const { error: exerciseError } = await supabase
        .from('manual_workout_exercises')
        .insert(exerciseInserts);

      if (exerciseError) throw exerciseError;

      Alert.alert(
        'Success!',
        'Your workout has been created successfully.',
        [{ text: 'OK', onPress: () => {
          onClose();
          onWorkoutCreated?.();
        }}]
      );
    } catch (error) {
      console.error('Error saving workout:', error);
      Alert.alert('Error', 'Failed to save workout. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const renderExerciseForm = () => (
    <View style={styles.exerciseForm}>
      <Text style={styles.sectionTitle}>Add Exercise</Text>
      
      {/* Exercise Name Input with Search */}
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Exercise Name *</Text>
        <TouchableOpacity
          style={styles.searchInput}
          onPress={() => setShowExerciseSearch(true)}
        >
          <Text style={[
            styles.searchInputText,
            !currentExercise.exercise_name && styles.placeholder
          ]}>
            {currentExercise.exercise_name || 'Search exercises...'}
          </Text>
          <Ionicons name="search" size={20} color={Theme.colors.text.tertiary} />
        </TouchableOpacity>
      </View>

      <View style={styles.inputRow}>
        {/* Sets */}
        <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
          <Text style={styles.inputLabel}>Sets</Text>
          <View style={styles.numberInput}>
            <TouchableOpacity
              style={styles.numberButton}
              onPress={() => setCurrentExercise(prev => ({ 
                ...prev, 
                sets: Math.max(1, prev.sets - 1) 
              }))}
            >
              <Ionicons name="remove" size={16} color={Theme.colors.text.primary} />
            </TouchableOpacity>
            <Text style={styles.numberValue}>{currentExercise.sets}</Text>
            <TouchableOpacity
              style={styles.numberButton}
              onPress={() => setCurrentExercise(prev => ({ 
                ...prev, 
                sets: Math.min(10, prev.sets + 1) 
              }))}
            >
              <Ionicons name="add" size={16} color={Theme.colors.text.primary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Rep Range */}
        <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
          <Text style={styles.inputLabel}>Rep Range</Text>
          <HInput
            value={currentExercise.rep_range}
            onChangeText={(text) => setCurrentExercise(prev => ({ ...prev, rep_range: text }))}
            placeholder="8-12"
          />
        </View>
      </View>

      <View style={styles.inputRow}>
        {/* Rest Seconds */}
        <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
          <Text style={styles.inputLabel}>Rest (seconds)</Text>
          <View style={styles.numberInput}>
            <TouchableOpacity
              style={styles.numberButton}
              onPress={() => setCurrentExercise(prev => ({ 
                ...prev, 
                rest_seconds: Math.max(30, prev.rest_seconds - 15) 
              }))}
            >
              <Ionicons name="remove" size={16} color={Theme.colors.text.primary} />
            </TouchableOpacity>
            <Text style={styles.numberValue}>{currentExercise.rest_seconds}</Text>
            <TouchableOpacity
              style={styles.numberButton}
              onPress={() => setCurrentExercise(prev => ({ 
                ...prev, 
                rest_seconds: Math.min(300, prev.rest_seconds + 15) 
              }))}
            >
              <Ionicons name="add" size={16} color={Theme.colors.text.primary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* RPE Target */}
        <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
          <Text style={styles.inputLabel}>RPE Target</Text>
          <View style={styles.numberInput}>
            <TouchableOpacity
              style={styles.numberButton}
              onPress={() => setCurrentExercise(prev => ({ 
                ...prev, 
                rpe_target: Math.max(1, (prev.rpe_target || 7) - 1) 
              }))}
            >
              <Ionicons name="remove" size={16} color={Theme.colors.text.primary} />
            </TouchableOpacity>
            <Text style={styles.numberValue}>{currentExercise.rpe_target}</Text>
            <TouchableOpacity
              style={styles.numberButton}
              onPress={() => setCurrentExercise(prev => ({ 
                ...prev, 
                rpe_target: Math.min(10, (prev.rpe_target || 7) + 1) 
              }))}
            >
              <Ionicons name="add" size={16} color={Theme.colors.text.primary} />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Notes */}
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Notes (optional)</Text>
        <HInput
          value={currentExercise.notes}
          onChangeText={(text) => setCurrentExercise(prev => ({ ...prev, notes: text }))}
          placeholder="Any specific instructions..."
          multiline
          numberOfLines={2}
        />
      </View>

      <HButton
        title="Add Exercise"
        onPress={addExercise}
        variant="primary"
        style={styles.addButton}
        leftIcon={<Ionicons name="add" size={20} color="white" />}
      />
    </View>
  );

  const renderExerciseList = () => (
    <View style={styles.exerciseList}>
      <Text style={styles.sectionTitle}>
        Workout Exercises ({exercises.length})
      </Text>
      
      {exercises.length === 0 ? (
        <HCard variant="outlined" style={styles.emptyCard}>
          <Ionicons name="fitness-outline" size={48} color={Theme.colors.text.tertiary} />
          <Text style={styles.emptyText}>No exercises added yet</Text>
          <Text style={styles.emptySubtext}>Add your first exercise above</Text>
        </HCard>
      ) : (
        <View style={styles.exerciseItems}>
          {exercises.map((exercise, index) => (
            <HCard key={exercise.id} variant="outlined" style={styles.exerciseItem}>
              <View style={styles.exerciseItemHeader}>
                <View style={styles.exerciseItemInfo}>
                  <Text style={styles.exerciseItemName}>{exercise.exercise_name}</Text>
                  <Text style={styles.exerciseItemDetails}>
                    {exercise.sets} sets × {exercise.rep_range} reps
                  </Text>
                  {exercise.muscle_group && (
                    <HChip 
                      label={exercise.muscle_group}
                      variant="secondary"
                      size="small"
                      style={styles.muscleChip}
                    />
                  )}
                </View>
                
                <TouchableOpacity
                  style={styles.removeButton}
                  onPress={() => removeExercise(exercise.id!)}
                >
                  <Ionicons name="trash-outline" size={20} color={Theme.colors.accent.error} />
                </TouchableOpacity>
              </View>
              
              {exercise.notes && (
                <Text style={styles.exerciseNotes}>{exercise.notes}</Text>
              )}
            </HCard>
          ))}
        </View>
      )}
    </View>
  );

  const renderExerciseSearchModal = () => (
    <Modal
      visible={showExerciseSearch}
      animationType="slide"
      presentationStyle="pageSheet"
    >
      <SafeAreaView style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={() => setShowExerciseSearch(false)}>
            <Text style={styles.modalCancel}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.modalTitle}>Search Exercises</Text>
          <View style={{ width: 60 }} />
        </View>

        <View style={styles.searchContainer}>
          <HInput
            value={exerciseSearch}
            onChangeText={searchExercises}
            placeholder="Search exercises..."
            leftIcon={<Ionicons name="search" size={20} color={Theme.colors.text.tertiary} />}
            autoFocus
          />
        </View>

        <FlatList
          data={filteredExercises}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.exerciseSearchItem}
              onPress={() => selectExercise(item)}
            >
              <View style={styles.exerciseSearchInfo}>
                <Text style={styles.exerciseSearchName}>{item.exercise_name}</Text>
                <Text style={styles.exerciseSearchMuscle}>{item.muscle_group}</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={Theme.colors.text.tertiary} />
            </TouchableOpacity>
          )}
          style={styles.exerciseSearchList}
          showsVerticalScrollIndicator={false}
        />
      </SafeAreaView>
    </Modal>
  );

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen">
      <LinearGradient colors={Theme.colors.gradients.primary as any} style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color="white" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Create Workout</Text>
            <TouchableOpacity onPress={saveWorkout} disabled={loading || exercises.length === 0}>
              {loading ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text style={[
                  styles.headerSave, 
                  (exercises.length === 0) && styles.headerSaveDisabled
                ]}>
                  Save
                </Text>
              )}
            </TouchableOpacity>
          </View>

          <KeyboardAvoidingView 
            style={styles.content}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          >
            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Workout Name */}
              <View style={styles.workoutSection}>
                <HCard variant="elevated" style={styles.workoutCard}>
                  <View style={styles.inputGroup}>
                    <Text style={styles.workoutLabel}>Workout Name *</Text>
                    <HInput
                      value={workoutName}
                      onChangeText={setWorkoutName}
                      placeholder="Enter workout name..."
                    />
                  </View>
                </HCard>
              </View>

              {/* Exercise Form */}
              <View style={styles.section}>
                <HCard variant="elevated" style={styles.card}>
                  {renderExerciseForm()}
                </HCard>
              </View>

              {/* Exercise List */}
              <View style={styles.section}>
                {renderExerciseList()}
              </View>
            </ScrollView>
          </KeyboardAvoidingView>

          {renderExerciseSearchModal()}
        </SafeAreaView>
      </LinearGradient>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Theme.spacing.lg,
    paddingVertical: Theme.spacing.md,
  },
  headerTitle: {
    ...Theme.typography.heading.h5,
    color: 'white',
    fontWeight: 'bold',
  },
  headerSave: {
    ...Theme.typography.body.medium,
    color: 'white',
    fontWeight: '600',
  },
  headerSaveDisabled: {
    opacity: 0.5,
  },
  content: {
    flex: 1,
  },
  workoutSection: {
    padding: Theme.spacing.lg,
    paddingBottom: 0,
  },
  workoutCard: {
    backgroundColor: 'rgba(255,255,255,0.95)',
    padding: Theme.spacing.lg,
  },
  workoutLabel: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.primary,
    fontWeight: '600',
    marginBottom: Theme.spacing.sm,
  },
  section: {
    padding: Theme.spacing.lg,
    paddingTop: Theme.spacing.md,
  },
  card: {
    backgroundColor: 'rgba(255,255,255,0.95)',
    padding: Theme.spacing.lg,
  },
  sectionTitle: {
    ...Theme.typography.heading.h6,
    color: Theme.colors.text.primary,
    fontWeight: 'bold',
    marginBottom: Theme.spacing.lg,
  },
  exerciseForm: {
    flex: 1,
  },
  inputGroup: {
    marginBottom: Theme.spacing.lg,
  },
  inputRow: {
    flexDirection: 'row',
    marginBottom: Theme.spacing.lg,
  },
  inputLabel: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.primary,
    fontWeight: '600',
    marginBottom: Theme.spacing.sm,
  },
  searchInput: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: Theme.colors.neutral[200],
    borderRadius: Theme.radius.md,
    padding: Theme.spacing.md,
    backgroundColor: Theme.colors.background.primary,
  },
  searchInputText: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.primary,
    flex: 1,
  },
  placeholder: {
    color: Theme.colors.text.tertiary,
  },
  numberInput: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Theme.colors.neutral[200],
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.background.primary,
  },
  numberButton: {
    padding: Theme.spacing.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  numberValue: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.primary,
    fontWeight: '600',
    minWidth: 40,
    textAlign: 'center',
  },
  addButton: {
    marginTop: Theme.spacing.md,
  },
  exerciseList: {
    flex: 1,
  },
  emptyCard: {
    padding: Theme.spacing.xl,
    alignItems: 'center',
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
  exerciseItems: {
    gap: Theme.spacing.md,
  },
  exerciseItem: {
    padding: Theme.spacing.lg,
  },
  exerciseItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  exerciseItemInfo: {
    flex: 1,
  },
  exerciseItemName: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.primary,
    fontWeight: '600',
    marginBottom: Theme.spacing.xs,
  },
  exerciseItemDetails: {
    ...Theme.typography.caption.medium,
    color: Theme.colors.text.secondary,
    marginBottom: Theme.spacing.sm,
  },
  muscleChip: {
    alignSelf: 'flex-start',
  },
  removeButton: {
    padding: Theme.spacing.sm,
    marginLeft: Theme.spacing.md,
  },
  exerciseNotes: {
    ...Theme.typography.caption.medium,
    color: Theme.colors.text.secondary,
    marginTop: Theme.spacing.sm,
    fontStyle: 'italic',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: Theme.colors.background.primary,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Theme.spacing.lg,
    paddingVertical: Theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.neutral[100],
  },
  modalTitle: {
    ...Theme.typography.heading.h6,
    color: Theme.colors.text.primary,
    fontWeight: 'bold',
  },
  modalCancel: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.secondary,
  },
  searchContainer: {
    padding: Theme.spacing.lg,
  },
  exerciseSearchList: {
    flex: 1,
  },
  exerciseSearchItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Theme.spacing.lg,
    paddingVertical: Theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.neutral[100],
  },
  exerciseSearchInfo: {
    flex: 1,
  },
  exerciseSearchName: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.primary,
    fontWeight: '600',
  },
  exerciseSearchMuscle: {
    ...Theme.typography.caption.medium,
    color: Theme.colors.text.secondary,
    marginTop: Theme.spacing.xxs,
  },
});
