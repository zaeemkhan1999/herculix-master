import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  Alert,
  TextInput,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import DateTimePicker from '@react-native-community/datetimepicker';
import { supabase } from '../../config/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Theme } from '../../theme';

interface WorkoutManagementModalProps {
  visible: boolean;
  onClose: () => void;
  workout?: any;
  onWorkoutUpdated?: () => void;
  mode: 'create' | 'edit' | 'move' | 'delete';
}

export default function WorkoutManagementModal({
  visible,
  onClose,
  workout,
  onWorkoutUpdated,
  mode
}: WorkoutManagementModalProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [workoutName, setWorkoutName] = useState(workout?.plan_name || '');
  const [selectedDate, setSelectedDate] = useState(
    workout?.scheduled_date ? new Date(workout.scheduled_date) : new Date()
  );
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [notes, setNotes] = useState(workout?.notes || '');

  const handleCreateWorkout = async () => {
    if (!workoutName.trim()) {
      Alert.alert('Error', 'Please enter a workout name');
      return;
    }

    setLoading(true);
    try {
      const workoutStructure = {
        workout_name: workoutName,
        exercises: [], // Start with empty exercises - user can add them later
        estimated_duration_minutes: 45,
      };

      const { error } = await supabase
        .from('manual_plan')
        .insert({
          user_id: user.id,
          plan_name: workoutName,
          scheduled_date: selectedDate.toISOString().split('T')[0],
          workout_structure_json: workoutStructure,
          notes,
          status: 'not_started',
        });

      if (error) throw error;

      Alert.alert('Success', 'Workout created successfully!');
      onWorkoutUpdated?.();
      onClose();
    } catch (error) {
      console.error('Error creating workout:', error);
      Alert.alert('Error', 'Failed to create workout');
    } finally {
      setLoading(false);
    }
  };

  const handleEditWorkout = async () => {
    if (!workoutName.trim()) {
      Alert.alert('Error', 'Please enter a workout name');
      return;
    }

    setLoading(true);
    try {
      const table = workout.generated_workout_id ? 'generated_workout' : 'manual_plan';
      const idField = workout.generated_workout_id ? 'generated_workout_id' : 'manual_plan_id';
      const workoutId = workout.generated_workout_id || workout.manual_plan_id;

      // Update workout structure
      const updatedStructure = {
        ...workout.workout_structure_json,
        workout_name: workoutName,
      };

      const updateData: any = {
        notes,
      };

      if (table === 'manual_plan') {
        updateData.plan_name = workoutName;
        updateData.workout_structure_json = updatedStructure;
      } else {
        updateData.workout_structure_json = updatedStructure;
      }

      const { error } = await supabase
        .from(table)
        .update(updateData)
        .eq(idField, workoutId);

      if (error) throw error;

      Alert.alert('Success', 'Workout updated successfully!');
      onWorkoutUpdated?.();
      onClose();
    } catch (error) {
      console.error('Error updating workout:', error);
      Alert.alert('Error', 'Failed to update workout');
    } finally {
      setLoading(false);
    }
  };

  const handleMoveWorkout = async () => {
    setLoading(true);
    try {
      const table = workout.generated_workout_id ? 'generated_workout' : 'manual_plan';
      const idField = workout.generated_workout_id ? 'generated_workout_id' : 'manual_plan_id';
      const workoutId = workout.generated_workout_id || workout.manual_plan_id;

      const { error } = await supabase
        .from(table)
        .update({
          scheduled_date: selectedDate.toISOString().split('T')[0]
        })
        .eq(idField, workoutId);

      if (error) throw error;

      Alert.alert('Success', 'Workout moved successfully!');
      onWorkoutUpdated?.();
      onClose();
    } catch (error) {
      console.error('Error moving workout:', error);
      Alert.alert('Error', 'Failed to move workout');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteWorkout = async () => {
    Alert.alert(
      'Delete Workout',
      'Are you sure you want to delete this workout? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            try {
              const table = workout.generated_workout_id ? 'generated_workout' : 'manual_plan';
              const idField = workout.generated_workout_id ? 'generated_workout_id' : 'manual_plan_id';
              const workoutId = workout.generated_workout_id || workout.manual_plan_id;

              // First delete related workout logs
              await supabase
                .from('workout_log')
                .delete()
                .eq('source_id', workoutId);

              // Then delete the workout
              const { error } = await supabase
                .from(table)
                .delete()
                .eq(idField, workoutId);

              if (error) throw error;

              Alert.alert('Success', 'Workout deleted successfully!');
              onWorkoutUpdated?.();
              onClose();
            } catch (error) {
              console.error('Error deleting workout:', error);
              Alert.alert('Error', 'Failed to delete workout');
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  const handleDuplicateWorkout = async () => {
    setLoading(true);
    try {
      // Create a copy of the workout with a new date
      const workoutStructure = {
        ...workout.workout_structure_json,
        workout_name: `${workoutName} (Copy)`,
      };

      const { error } = await supabase
        .from('manual_plan')
        .insert({
          user_id: user.id,
          plan_name: `${workoutName} (Copy)`,
          scheduled_date: selectedDate.toISOString().split('T')[0],
          workout_structure_json: workoutStructure,
          notes: `Copy of: ${notes}`,
          status: 'not_started',
        });

      if (error) throw error;

      Alert.alert('Success', 'Workout duplicated successfully!');
      onWorkoutUpdated?.();
      onClose();
    } catch (error) {
      console.error('Error duplicating workout:', error);
      Alert.alert('Error', 'Failed to duplicate workout');
    } finally {
      setLoading(false);
    }
  };

  const onDateChange = (event: any, selectedDate?: Date) => {
    const currentDate = selectedDate || new Date();
    setShowDatePicker(Platform.OS === 'ios');
    setSelectedDate(currentDate);
  };

  const getModalTitle = () => {
    switch (mode) {
      case 'create':
        return 'Create New Workout';
      case 'edit':
        return 'Edit Workout';
      case 'move':
        return 'Move Workout';
      case 'delete':
        return 'Delete Workout';
      default:
        return 'Manage Workout';
    }
  };

  const getPrimaryAction = () => {
    switch (mode) {
      case 'create':
        return { text: 'Create Workout', action: handleCreateWorkout };
      case 'edit':
        return { text: 'Save Changes', action: handleEditWorkout };
      case 'move':
        return { text: 'Move Workout', action: handleMoveWorkout };
      case 'delete':
        return { text: 'Delete Workout', action: handleDeleteWorkout };
      default:
        return { text: 'Save', action: () => {} };
    }
  };

  const primaryAction = getPrimaryAction();

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={Theme.colors.text.inverse} />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>{getModalTitle()}</Text>
            <View style={{ width: 24 }} />
          </View>

          <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
            {/* Workout Name */}
            {(mode === 'create' || mode === 'edit') && (
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Workout Name</Text>
                <TextInput
                  style={styles.textInput}
                  value={workoutName}
                  onChangeText={setWorkoutName}
                  placeholder="Enter workout name"
                  placeholderTextColor={Theme.colors.text.secondary}
                />
              </View>
            )}

            {/* Date Selection */}
            {(mode === 'create' || mode === 'move' || mode === 'edit') && (
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Scheduled Date</Text>
                <TouchableOpacity
                  style={styles.dateButton}
                  onPress={() => setShowDatePicker(true)}
                >
                  <Text style={styles.dateButtonText}>
                    {selectedDate.toLocaleDateString()}
                  </Text>
                  <Ionicons name="calendar" size={20} color={Theme.colors.primary[500]} />
                </TouchableOpacity>

                {showDatePicker && (
                  <DateTimePicker
                    value={selectedDate}
                    mode="date"
                    display="default"
                    onChange={onDateChange}
                    minimumDate={new Date()}
                  />
                )}
              </View>
            )}

            {/* Notes */}
            {(mode === 'create' || mode === 'edit') && (
              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Notes (Optional)</Text>
                <TextInput
                  style={[styles.textInput, styles.textArea]}
                  value={notes}
                  onChangeText={setNotes}
                  placeholder="Add any notes about this workout"
                  placeholderTextColor={Theme.colors.text.secondary}
                  multiline
                  numberOfLines={3}
                />
              </View>
            )}

            {/* Delete Warning */}
            {mode === 'delete' && (
              <View style={styles.warningContainer}>
                <Ionicons name="warning" size={48} color={Theme.colors.accent.error} />
                <Text style={styles.warningTitle}>Delete Workout</Text>
                <Text style={styles.warningText}>
                  Are you sure you want to delete "{workout?.plan_name}"? This action cannot be undone and will also remove all workout logs associated with this workout.
                </Text>
              </View>
            )}

            {/* Quick Actions for Edit Mode */}
            {mode === 'edit' && (
              <View style={styles.quickActions}>
                <Text style={styles.quickActionsTitle}>Quick Actions</Text>
                
                <TouchableOpacity
                  style={styles.quickActionButton}
                  onPress={handleDuplicateWorkout}
                  disabled={loading}
                >
                  <Ionicons name="copy" size={20} color={Theme.colors.primary[500]} />
                  <Text style={styles.quickActionText}>Duplicate Workout</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.quickActionButton, styles.dangerAction]}
                  onPress={() => {
                    // Switch to delete mode
                    handleDeleteWorkout();
                  }}
                  disabled={loading}
                >
                  <Ionicons name="trash" size={20} color={Theme.colors.accent.error} />
                  <Text style={[styles.quickActionText, styles.dangerText]}>Delete Workout</Text>
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>

          {/* Footer Actions */}
          <View style={styles.modalFooter}>
            <TouchableOpacity
              style={[styles.footerButton, styles.cancelButton]}
              onPress={onClose}
              disabled={loading}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.footerButton, styles.primaryButton]}
              onPress={primaryAction.action}
              disabled={loading}
            >
              <LinearGradient
                colors={mode === 'delete' ? [Theme.colors.accent.error, Theme.colors.accent.error] : Theme.colors.gradients.primary as any}
                style={styles.primaryButtonGradient}
              >
                {loading ? (
                  <Text style={styles.primaryButtonText}>Loading...</Text>
                ) : (
                  <Text style={styles.primaryButtonText}>{primaryAction.text}</Text>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: Theme.colors.background.secondary,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    paddingBottom: 34, // Safe area bottom
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
  },
  modalTitle: {
    color: Theme.colors.text.inverse,
    fontSize: 18,
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },
  modalContent: {
    paddingHorizontal: 24,
    paddingTop: 20,
  },
  inputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    color: Theme.colors.text.inverse,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    fontFamily: 'monospace',
  },
  textInput: {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: Theme.colors.text.inverse,
    fontSize: 16,
    fontFamily: 'monospace',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  dateButton: {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
  },
  dateButtonText: {
    color: Theme.colors.text.inverse,
    fontSize: 16,
    fontFamily: 'monospace',
  },
  warningContainer: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  warningTitle: {
    color: Theme.colors.accent.error,
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 12,
    fontFamily: 'monospace',
  },
  warningText: {
    color: Theme.colors.text.secondary,
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
    fontFamily: 'monospace',
  },
  quickActions: {
    marginTop: 24,
    paddingTop: 24,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.1)',
  },
  quickActionsTitle: {
    color: Theme.colors.text.inverse,
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 16,
    fontFamily: 'monospace',
  },
  quickActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: 8,
    marginBottom: 8,
  },
  dangerAction: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
  },
  quickActionText: {
    color: Theme.colors.text.inverse,
    fontSize: 14,
    marginLeft: 12,
    fontFamily: 'monospace',
  },
  dangerText: {
    color: Theme.colors.accent.error,
  },
  modalFooter: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    paddingTop: 20,
    gap: 12,
  },
  footerButton: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  cancelButton: {
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
    paddingVertical: 16,
    alignItems: 'center',
  },
  primaryButton: {
    overflow: 'hidden',
  },
  primaryButtonGradient: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: Theme.colors.text.inverse,
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  primaryButtonText: {
    color: Theme.colors.text.inverse,
    fontSize: 16,
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },
}); 