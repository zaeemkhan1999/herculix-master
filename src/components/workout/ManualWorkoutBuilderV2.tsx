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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../../config/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Theme } from '../../theme';
import { HCard, HButton, HInput, HChip } from '../ui';

interface Exercise {
  exercise_name: string;
  sets: number;
  rep_range: string;
  rest_seconds: number;
  rpe_target?: number;
  notes?: string;
  weight_kg?: number;
}

interface DatabaseExercise {
  id: string;
  name: string;
  muscle_group: string;
  instructions?: string;
}

interface ManualWorkoutBuilderProps {
  visible: boolean;
  onClose: () => void;
  onWorkoutCreated?: () => void;
}

export default function ManualWorkoutBuilderV2({ 
  visible, 
  onClose, 
  onWorkoutCreated 
}: ManualWorkoutBuilderProps) {
  const { user } = useAuth();
  const [workoutName, setWorkoutName] = useState('');
  const [exercises, setExercises] = useState<Exercise[]>([]);
  // Freeform builder: no target muscle selection
  const [estimatedDuration, setEstimatedDuration] = useState(45);
  const [loading, setLoading] = useState(false);
  const [showExerciseInput, setShowExerciseInput] = useState(false);
  
  // New exercise form
  const [newExercise, setNewExercise] = useState<Exercise>({
    exercise_name: '',
    sets: 3,
    rep_range: '8-12',
    rest_seconds: 90,
    rpe_target: 7,
    notes: '',
    weight_kg: 0,
  });

  // Exercise search
  const [exerciseSearch, setExerciseSearch] = useState('');
  const [availableExercises, setAvailableExercises] = useState<DatabaseExercise[]>([]);
  const [showExerciseDropdown, setShowExerciseDropdown] = useState(false);
  const [filteredExercises, setFilteredExercises] = useState<DatabaseExercise[]>([]);

  // Removed target muscle options

  const resetForm = () => {
    setWorkoutName('');
    setExercises([]);
    // no-op
    setEstimatedDuration(45);
    setExerciseSearch('');
    setShowExerciseDropdown(false);
    setNewExercise({
      exercise_name: '',
      sets: 3,
      rep_range: '8-12',
      rest_seconds: 90,
      rpe_target: 7,
      notes: '',
      weight_kg: 0,
    });
  };

  useEffect(() => {
    if (visible) {
      resetForm();
      loadExercisesFromDatabase();
    }
  }, [visible]);

  const loadExercisesFromDatabase = async () => {
    try {
      const { data: exercises, error } = await supabase
        .from('exercises')
        .select('id, name, muscle_group, instructions')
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
      setShowExerciseDropdown(false);
      setFilteredExercises([]);
      return;
    }
    
    const filtered = availableExercises.filter(exercise => 
      (exercise.name || (exercise as any).exercise_name || '').toLowerCase().includes(query.toLowerCase())
    );
    
    setFilteredExercises(filtered); // show the entire matching set
    setShowExerciseDropdown(filtered.length > 0);
  };

  const selectExercise = (exercise: DatabaseExercise) => {
    setNewExercise(prev => ({ ...prev, exercise_name: (exercise as any).exercise_name || exercise.name }));
    setExerciseSearch(exercise.name);
    setShowExerciseDropdown(false);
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
    const workoutStructure = {
        workout_name: workoutName,
        workout_goal: 'custom',
      focus: 'Custom workout',
        estimated_duration_minutes: estimatedDuration,
        difficulty_level: 'intermediate',
        exercises: exercises,
      muscle_groups: [],
        created_by: 'manual'
      };

      const generateId = () => Date.now().toString(36) + Math.random().toString(36).substr(2);
      const workoutData = {
        generated_workout_id: generateId(),
        program_id: generateId(),
        user_id: user.id,
        scheduled_date: new Date().toISOString().split('T')[0],
        workout_structure_json: workoutStructure,
        notes: `Manual workout`,
        status: 'pending',
        source_type: 'manual'
      };

      // Create program first
      const { error: programError } = await supabase
        .from('workout_program')
        .insert({
          program_id: workoutData.program_id,
          user_id: user.id,
          plan_name: workoutName,
          notes: `Manual workout`,
          session_count: 1,
          split: 'custom',
          is_accepted: false
        });

      if (programError) {
        console.error('Program creation error:', programError);
        throw programError;
      }

      // Create generated workout
      const { error: workoutError } = await supabase
        .from('generated_workout')
        .insert(workoutData);

      if (workoutError) {
        console.error('Workout creation error:', workoutError);
        throw workoutError;
      }

      Alert.alert(
        'Success!',
        'Your custom workout has been created and added to your schedule.',
        [
          {
            text: 'OK',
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
        'Failed to save workout. Please try again.\n\nDetails: ' + (error.message || 'Unknown error')
      );
    } finally {
      setLoading(false);
    }
  };

  const addExercise = () => {
    if (!newExercise.exercise_name.trim()) {
      Alert.alert('Error', 'Please enter an exercise name');
      return;
    }

    const exercise: Exercise = {
      ...newExercise,
      exercise_name: newExercise.exercise_name.trim(),
    };

    setExercises(prev => [...prev, exercise]);
    
    // Reset form
    setNewExercise({
      exercise_name: '',
      sets: 3,
      rep_range: '8-12',
      rest_seconds: 90,
      rpe_target: 7,
      notes: '',
      weight_kg: 0,
    });
    setExerciseSearch('');
    setShowExerciseInput(false);
  };

  const removeExercise = (index: number) => {
    setExercises(prev => prev.filter((_, i) => i !== index));
  };

  // Removed toggleMuscleGroup for freeform

  const renderExerciseSearchDropdown = () => {
    if (!showExerciseDropdown || filteredExercises.length === 0) return null;

    return (
      <View style={styles.exerciseDropdown}>
        <FlatList
          data={filteredExercises}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.exerciseDropdownItem}
              onPress={() => selectExercise(item)}
            >
              <Text style={styles.exerciseDropdownName}>{item.name}</Text>
              <Text style={styles.exerciseDropdownMuscle}>{item.muscle_group}</Text>
            </TouchableOpacity>
          )}
        />
      </View>
    );
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen">
      <LinearGradient colors={Theme.colors.gradients.primary as any} style={styles.container}>
        <KeyboardAvoidingView 
          style={styles.keyboardAvoidingView}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={onClose} disabled={loading}>
              <Ionicons name="close" size={24} color="white" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Build Workout</Text>
            <TouchableOpacity onPress={saveWorkout} disabled={loading}>
              {loading ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text style={styles.saveButton}>Save</Text>
              )}
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Workout Name */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Workout Name</Text>
              <HInput
                value={workoutName}
                onChangeText={setWorkoutName}
                placeholder="e.g. Push Day, Leg Blast, Upper Body"
                style={styles.workoutNameInput}
              />
            </View>

            {/* Removed target muscle page for freeform creation */}

            {/* Exercises */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Exercises ({exercises.length})</Text>
                <TouchableOpacity
                  style={styles.addExerciseButton}
                  onPress={() => setShowExerciseInput(true)}
                >
                  <Ionicons name="add" size={24} color={Theme.colors.primary[500]} />
                </TouchableOpacity>
              </View>

              {exercises.map((exercise, index) => (
                <HCard key={index} variant="outlined" style={styles.exerciseCard}>
                  <View style={styles.exerciseHeader}>
                    <Text style={styles.exerciseName}>{exercise.exercise_name}</Text>
                    <TouchableOpacity onPress={() => removeExercise(index)}>
                      <Ionicons name="trash" size={20} color={Theme.colors.accent.error} />
                    </TouchableOpacity>
                  </View>
                  <View style={styles.exerciseDetails}>
                    <Text style={styles.exerciseDetail}>{exercise.sets} sets</Text>
                    <Text style={styles.exerciseDetail}>{exercise.rep_range} reps</Text>
                    <Text style={styles.exerciseDetail}>{exercise.rest_seconds}s rest</Text>
                    {exercise.rpe_target && (
                      <Text style={styles.exerciseDetail}>RPE {exercise.rpe_target}</Text>
                    )}
                  </View>
                  {exercise.notes && (
                    <Text style={styles.exerciseNotes}>{exercise.notes}</Text>
                  )}
                </HCard>
              ))}

              {exercises.length === 0 && (
                <View style={styles.emptyExercises}>
                  <Ionicons name="fitness-outline" size={48} color={Theme.colors.text.tertiary} />
                  <Text style={styles.emptyText}>No exercises added yet</Text>
                  <Text style={styles.emptySubtext}>Tap the + button to add exercises</Text>
                </View>
              )}
            </View>

            {/* Summary */}
            {exercises.length > 0 && (
              <HCard variant="elevated" style={styles.summaryCard}>
                <Text style={styles.sectionTitle}>Workout Summary</Text>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Exercises:</Text>
                  <Text style={styles.summaryValue}>{exercises.length}</Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Estimated Time:</Text>
                  <Text style={styles.summaryValue}>{estimatedDuration} min</Text>
                </View>
                {/* Muscle groups summary removed */}
              </HCard>
            )}
          </ScrollView>
        </KeyboardAvoidingView>

        {/* Exercise Input Modal */}
        <Modal visible={showExerciseInput} animationType="slide" transparent>
          <View style={styles.modalOverlay}>
            <KeyboardAvoidingView 
              style={styles.modalContainer}
              behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
              <View style={styles.modalContent}>
                <View style={styles.modalHeader}>
                  <TouchableOpacity onPress={() => setShowExerciseInput(false)}>
                    <Ionicons name="close" size={24} color={Theme.colors.text.primary} />
                  </TouchableOpacity>
                  <Text style={styles.modalTitle}>Add Exercise</Text>
                  <TouchableOpacity onPress={addExercise}>
                    <Text style={styles.addButton}>Add</Text>
                  </TouchableOpacity>
                </View>

                <ScrollView style={styles.modalForm}>
                  {/* Exercise Name with Search */}
                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Exercise Name</Text>
                    <TextInput
                      style={styles.textInput}
                      value={exerciseSearch}
                      onChangeText={searchExercises}
                      placeholder="Search exercises..."
                      placeholderTextColor={Theme.colors.text.tertiary}
                    />
                    {renderExerciseSearchDropdown()}
                  </View>

                  {/* Sets, Reps, Rest */}
                  <View style={styles.inputRow}>
                    <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                      <Text style={styles.inputLabel}>Sets</Text>
                      <TextInput
                        style={styles.numberInput}
                        value={newExercise.sets.toString()}
                        onChangeText={(text) => setNewExercise(prev => ({ ...prev, sets: parseInt(text) || 3 }))}
                        keyboardType="numeric"
                        placeholder="3"
                        placeholderTextColor={Theme.colors.text.tertiary}
                      />
                    </View>
                    <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
                      <Text style={styles.inputLabel}>Rep Range</Text>
                      <TextInput
                        style={styles.numberInput}
                        value={newExercise.rep_range}
                        onChangeText={(text) => setNewExercise(prev => ({ ...prev, rep_range: text }))}
                        placeholder="8-12"
                        placeholderTextColor={Theme.colors.text.tertiary}
                      />
                    </View>
                  </View>

                  <View style={styles.inputRow}>
                    <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                      <Text style={styles.inputLabel}>Rest (seconds)</Text>
                      <TextInput
                        style={styles.numberInput}
                        value={newExercise.rest_seconds.toString()}
                        onChangeText={(text) => setNewExercise(prev => ({ ...prev, rest_seconds: parseInt(text) || 90 }))}
                        keyboardType="numeric"
                        placeholder="90"
                        placeholderTextColor={Theme.colors.text.tertiary}
                      />
                    </View>
                    <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
                      <Text style={styles.inputLabel}>RPE Target</Text>
                      <TextInput
                        style={styles.numberInput}
                        value={newExercise.rpe_target?.toString() || ''}
                        onChangeText={(text) => setNewExercise(prev => ({ ...prev, rpe_target: parseInt(text) || 7 }))}
                        keyboardType="numeric"
                        placeholder="7"
                        placeholderTextColor={Theme.colors.text.tertiary}
                      />
                    </View>
                  </View>

                  {/* Notes */}
                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Notes (Optional)</Text>
                    <TextInput
                      style={[styles.textInput, { height: 80 }]}
                      value={newExercise.notes}
                      onChangeText={(text) => setNewExercise(prev => ({ ...prev, notes: text }))}
                      placeholder="Form cues, tips, etc."
                      placeholderTextColor={Theme.colors.text.tertiary}
                      multiline
                      numberOfLines={3}
                      textAlignVertical="top"
                    />
                  </View>
                </ScrollView>
              </View>
            </KeyboardAvoidingView>
          </View>
        </Modal>
      </LinearGradient>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
    fontFamily: 'monospace',
  },
  saveButton: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  section: {
    marginBottom: 32,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'white',
    letterSpacing: 1,
    fontFamily: 'monospace',
  },
  workoutNameInput: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: 16,
    color: 'white',
    fontSize: 16,
    fontFamily: 'monospace',
  },
  muscleGroupGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  addExerciseButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: 8,
    borderRadius: 8,
  },
  exerciseCard: {
    marginBottom: 12,
  },
  exerciseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  exerciseName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Theme.colors.text.primary,
    fontFamily: 'monospace',
    flex: 1,
  },
  exerciseDetails: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  exerciseDetail: {
    color: Theme.colors.text.secondary,
    fontSize: 12,
    fontFamily: 'monospace',
  },
  exerciseNotes: {
    color: Theme.colors.text.secondary,
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: 8,
    fontFamily: 'monospace',
  },
  emptyExercises: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 16,
    marginTop: 16,
    fontFamily: 'monospace',
  },
  emptySubtext: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontSize: 14,
    marginTop: 4,
    fontFamily: 'monospace',
  },
  summaryCard: {
    marginBottom: 32,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  summaryLabel: {
    color: Theme.colors.text.secondary,
    fontSize: 14,
    fontFamily: 'monospace',
  },
  summaryValue: {
    color: Theme.colors.text.primary,
    fontSize: 14,
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    width: '90%',
    maxHeight: '80%',
    backgroundColor: Theme.colors.background.primary,
    borderRadius: 20,
    overflow: 'hidden',
  },
  modalContent: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.neutral[100],
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Theme.colors.text.primary,
    fontFamily: 'monospace',
  },
  addButton: {
    color: Theme.colors.primary[500],
    fontSize: 16,
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },
  modalForm: {
    flex: 1,
    padding: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputRow: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  inputLabel: {
    color: Theme.colors.text.secondary,
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
    fontFamily: 'monospace',
  },
  textInput: {
    backgroundColor: Theme.colors.neutral[50],
    borderRadius: 8,
    padding: 12,
    color: Theme.colors.text.primary,
    fontSize: 16,
    fontFamily: 'monospace',
  },
  numberInput: {
    backgroundColor: Theme.colors.neutral[50],
    borderRadius: 8,
    padding: 12,
    color: Theme.colors.text.primary,
    fontSize: 16,
    fontFamily: 'monospace',
  },
  exerciseDropdown: {
    backgroundColor: Theme.colors.background.primary,
    borderRadius: 8,
    marginTop: 4,
    maxHeight: 200,
    borderWidth: 1,
    borderColor: Theme.colors.neutral[100],
  },
  exerciseDropdownItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.neutral[50],
  },
  exerciseDropdownName: {
    fontSize: 16,
    color: Theme.colors.text.primary,
    fontWeight: '600',
  },
  exerciseDropdownMuscle: {
    fontSize: 12,
    color: Theme.colors.text.secondary,
    marginTop: 2,
  },
});
