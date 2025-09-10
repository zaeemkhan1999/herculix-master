import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  SafeAreaView,
  ActivityIndicator,
  Alert,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Theme } from '../../theme';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../config/supabase';

interface WorkoutGeneratorModalProps {
  visible: boolean;
  onClose: () => void;
  onWorkoutGenerated?: () => void;
}

interface WorkoutConfig {
  muscle_groups: string[];
  workout_type: 'strength' | 'cardio' | 'hiit' | 'flexibility' | 'mixed';
  duration: '15' | '30' | '45' | '60' | '90';
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  equipment: string[];
}

const MUSCLE_GROUPS = [
  { id: 'chest', label: 'Chest', icon: 'body' },
  { id: 'back', label: 'Back', icon: 'fitness' },
  { id: 'shoulders', label: 'Shoulders', icon: 'triangle' },
  { id: 'arms', label: 'Arms', icon: 'barbell' },
  { id: 'legs', label: 'Legs', icon: 'walk' },
  { id: 'core', label: 'Core', icon: 'ellipse' },
  { id: 'glutes', label: 'Glutes', icon: 'diamond' },
];

const WORKOUT_TYPES = [
  { id: 'strength', label: 'Strength Training', description: 'Build muscle & power', icon: 'barbell', color: Theme.colors.accent.warning },
  { id: 'cardio', label: 'Cardio', description: 'Improve endurance', icon: 'heart', color: Theme.colors.accent.warning },
  { id: 'hiit', label: 'HIIT', description: 'High intensity intervals', icon: 'flash', color: Theme.colors.accent.info },
  { id: 'flexibility', label: 'Flexibility', description: 'Stretch & mobility', icon: 'leaf', color: Theme.colors.accent.success },
  { id: 'mixed', label: 'Mixed', description: 'Combination workout', icon: 'shuffle', color: Theme.colors.primary[500] },
];

const DURATIONS = [
  { id: '15', label: '15 min', description: 'Quick session' },
  { id: '30', label: '30 min', description: 'Standard workout' },
  { id: '45', label: '45 min', description: 'Extended session' },
  { id: '60', label: '60 min', description: 'Full workout' },
  { id: '90', label: '90 min', description: 'Intense session' },
];

const DIFFICULTY_LEVELS = [
  { id: 'beginner', label: 'Beginner', description: 'New to fitness', icon: 'leaf', color: Theme.colors.accent.success },
  { id: 'intermediate', label: 'Intermediate', description: 'Some experience', icon: 'flame', color: Theme.colors.accent.warning },
  { id: 'advanced', label: 'Advanced', description: 'Experienced athlete', icon: 'flash', color: Theme.colors.accent.warning },
];

const EQUIPMENT_OPTIONS = [
  { id: 'bodyweight', label: 'Bodyweight Only' },
  { id: 'dumbbells', label: 'Dumbbells' },
  { id: 'barbells', label: 'Barbells' },
  { id: 'resistance_bands', label: 'Resistance Bands' },
  { id: 'kettlebells', label: 'Kettlebells' },
  { id: 'machines', label: 'Gym Machines' },
  { id: 'cardio_equipment', label: 'Cardio Equipment' },
];

export default function WorkoutGeneratorModal({ visible, onClose, onWorkoutGenerated }: WorkoutGeneratorModalProps) {
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [config, setConfig] = useState<WorkoutConfig>({
    muscle_groups: [],
    workout_type: 'strength',
    duration: '30',
    difficulty: 'intermediate',
    equipment: ['bodyweight'],
  });

  useEffect(() => {
    if (visible) {
      loadUserPreferences();
    }
  }, [visible]);

  const loadUserPreferences = async () => {
    if (!user) return;

    try {
      const { data: profile } = await supabase
        .from('user_profile')
        .select('experience_level, fitness_goal, preferred_split')
        .eq('user_id', user.id)
        .single();

      if (profile) {
        // Auto-set difficulty based on experience level
        let difficulty: WorkoutConfig['difficulty'] = 'intermediate';
        if (profile.experience_level === 'beginner') difficulty = 'beginner';
        else if (profile.experience_level === 'advanced') difficulty = 'advanced';

        // Auto-set workout type based on goal
        let workout_type: WorkoutConfig['workout_type'] = 'strength';
        if (profile.fitness_goal === 'weight_loss') workout_type = 'hiit';
        else if (profile.fitness_goal === 'endurance') workout_type = 'cardio';

        setConfig(prev => ({ ...prev, difficulty, workout_type }));
      }
    } catch (error) {
      console.error('Error loading user preferences:', error);
    }
  };

  const handleNext = () => {
    if (step < 4) setStep(step + 1);
  };

  const handleBack = () => {
    if (step > 1) setStep(step - 1);
  };

  const toggleMuscleGroup = (muscleGroup: string) => {
    setConfig(prev => ({
      ...prev,
      muscle_groups: prev.muscle_groups.includes(muscleGroup)
        ? prev.muscle_groups.filter(mg => mg !== muscleGroup)
        : [...prev.muscle_groups, muscleGroup]
    }));
  };

  const toggleEquipment = (equipment: string) => {
    setConfig(prev => ({
      ...prev,
      equipment: prev.equipment.includes(equipment)
        ? prev.equipment.filter(eq => eq !== equipment)
        : [...prev.equipment, equipment]
    }));
  };

  const generateWorkout = async () => {
    if (!user) return;

    setGenerating(true);
    try {
      // Generate workout based on config
      const workoutStructure = {
        workout_name: `${config.workout_type.charAt(0).toUpperCase() + config.workout_type.slice(1)} Workout`,
        workout_goal: config.workout_type,
        focus: config.muscle_groups.join(', '),
        estimated_duration_minutes: parseInt(config.duration),
        difficulty_level: config.difficulty,
        equipment_needed: config.equipment,
        exercises: [] // Will be populated by future AI generation
      };

      const workoutData = {
        generated_workout_id: crypto.randomUUID?.() || `workout_${Date.now()}`,
        program_id: crypto.randomUUID?.() || `program_${Date.now()}`,
        user_id: user.id,
        scheduled_date: new Date().toISOString().split('T')[0],
        workout_structure_json: workoutStructure,
        notes: `${config.workout_type} workout targeting ${config.muscle_groups.join(', ')}`,
        status: 'pending'
      };

      const { error } = await supabase
        .from('generated_workout')
        .insert(workoutData);

      if (error) throw error;

      Alert.alert(
        'Workout Generated!',
        'Your personalized workout has been created and added to your workout list.',
        [
          {
            text: 'View Workouts',
            onPress: () => {
              onWorkoutGenerated?.();
              onClose();
            },
          },
          {
            text: 'Generate Another',
            onPress: () => setStep(1),
          },
        ]
      );
    } catch (error) {
      console.error('Error generating workout:', error);
      Alert.alert('Error', 'Failed to generate workout. Please try again.');
    } finally {
      setGenerating(false);
    }
  };

  const renderStep1 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Choose Workout Type</Text>
      <Text style={styles.stepDescription}>What kind of workout are you looking for?</Text>
      
      <View style={styles.optionsContainer}>
        {WORKOUT_TYPES.map((type) => (
          <TouchableOpacity
            key={type.id}
            style={[
              styles.workoutTypeCard,
              config.workout_type === type.id && styles.selectedCard
            ]}
            onPress={() => setConfig(prev => ({ ...prev, workout_type: type.id as any }))}
          >
            <View style={styles.workoutTypeHeader}>
              <Ionicons name={type.icon as any} size={32} color={type.color} />
              <View style={styles.workoutTypeInfo}>
                <Text style={[
                  styles.workoutTypeLabel,
                  config.workout_type === type.id && styles.selectedText
                ]}>
                  {type.label}
                </Text>
                <Text style={[
                  styles.workoutTypeDescription,
                  config.workout_type === type.id && styles.selectedSubtext
                ]}>
                  {type.description}
                </Text>
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderStep2 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Select Muscle Groups</Text>
      <Text style={styles.stepDescription}>Which areas do you want to target?</Text>
      
      <View style={styles.muscleGroupGrid}>
        {MUSCLE_GROUPS.map((group) => (
          <TouchableOpacity
            key={group.id}
            style={[
              styles.muscleGroupCard,
              config.muscle_groups.includes(group.id) && styles.selectedCard
            ]}
            onPress={() => toggleMuscleGroup(group.id)}
          >
            <Ionicons 
              name={group.icon as any} 
              size={24} 
              color={config.muscle_groups.includes(group.id) ? Theme.colors.text.inverse : Theme.colors.text.secondary} 
            />
            <Text style={[
              styles.muscleGroupLabel,
              config.muscle_groups.includes(group.id) && styles.selectedText
            ]}>
              {group.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderStep3 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Duration & Difficulty</Text>
      <Text style={styles.stepDescription}>How long and how challenging?</Text>
      
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Duration</Text>
        <View style={styles.durationGrid}>
          {DURATIONS.map((duration) => (
            <TouchableOpacity
              key={duration.id}
              style={[
                styles.durationCard,
                config.duration === duration.id && styles.selectedCard
              ]}
              onPress={() => setConfig(prev => ({ ...prev, duration: duration.id as any }))}
            >
              <Text style={[
                styles.durationLabel,
                config.duration === duration.id && styles.selectedText
              ]}>
                {duration.label}
              </Text>
              <Text style={[
                styles.durationDescription,
                config.duration === duration.id && styles.selectedSubtext
              ]}>
                {duration.description}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Difficulty</Text>
        <View style={styles.difficultyContainer}>
          {DIFFICULTY_LEVELS.map((level) => (
            <TouchableOpacity
              key={level.id}
              style={[
                styles.difficultyCard,
                config.difficulty === level.id && styles.selectedCard
              ]}
              onPress={() => setConfig(prev => ({ ...prev, difficulty: level.id as any }))}
            >
              <Ionicons name={level.icon as any} size={24} color={level.color} />
              <Text style={[
                styles.difficultyLabel,
                config.difficulty === level.id && styles.selectedText
              ]}>
                {level.label}
              </Text>
              <Text style={[
                styles.difficultyDescription,
                config.difficulty === level.id && styles.selectedSubtext
              ]}>
                {level.description}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </View>
  );

  const renderStep4 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Equipment Available</Text>
      <Text style={styles.stepDescription}>What equipment do you have access to?</Text>
      
      <View style={styles.equipmentGrid}>
        {EQUIPMENT_OPTIONS.map((equipment) => (
          <TouchableOpacity
            key={equipment.id}
            style={[
              styles.equipmentCard,
              config.equipment.includes(equipment.id) && styles.selectedCard
            ]}
            onPress={() => toggleEquipment(equipment.id)}
          >
            <Text style={[
              styles.equipmentLabel,
              config.equipment.includes(equipment.id) && styles.selectedText
            ]}>
              {equipment.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <LinearGradient colors={['#000000', '#111111', '#000000'] as any} style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={Theme.colors.text.inverse} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Workout Generator</Text>
            <Text style={styles.stepIndicator}>{step}/4</Text>
          </View>

          {/* Progress Bar */}
          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${(step / 4) * 100}%` }]} />
            </View>
          </View>

          {/* Content */}
          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {step === 1 && renderStep1()}
            {step === 2 && renderStep2()}
            {step === 3 && renderStep3()}
            {step === 4 && renderStep4()}
          </ScrollView>

          {/* Footer */}
          <View style={styles.footer}>
            {step > 1 && (
              <TouchableOpacity style={styles.backButton} onPress={handleBack}>
                <Text style={styles.backButtonText}>Back</Text>
              </TouchableOpacity>
            )}
            
            {step < 4 ? (
              <TouchableOpacity style={styles.nextButton} onPress={handleNext}>
                <LinearGradient
                  colors={[Theme.colors.primary[500], Theme.colors.accent.info]}
                  style={styles.nextButtonGradient}
                >
                  <Text style={styles.nextButtonText}>Next</Text>
                  <Ionicons name="arrow-forward" size={16} color={Theme.colors.text.inverse} />
                </LinearGradient>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity 
                style={styles.generateButton} 
                onPress={generateWorkout}
                disabled={generating}
              >
                <LinearGradient
                  colors={[Theme.colors.accent.success, Theme.colors.accent.successLight]}
                  style={styles.generateButtonGradient}
                >
                  {generating ? (
                    <ActivityIndicator size="small" color={Theme.colors.text.inverse} />
                  ) : (
                    <>
                      <Ionicons name="fitness" size={16} color={Theme.colors.text.inverse} />
                      <Text style={styles.generateButtonText}>Generate Workout</Text>
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            )}
          </View>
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
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Theme.colors.text.inverse,
    fontFamily: 'monospace',
    letterSpacing: 1,
  },
  stepIndicator: {
    fontSize: 14,
    color: Theme.colors.text.secondary,
    fontFamily: 'monospace',
  },
  progressContainer: {
    paddingHorizontal: 24,
    paddingBottom: 16,
  },
  progressBar: {
    height: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Theme.colors.primary[500],
    borderRadius: 2,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
  },
  stepContainer: {
    paddingVertical: 16,
  },
  stepTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Theme.colors.text.inverse,
    marginBottom: 8,
    fontFamily: 'monospace',
  },
  stepDescription: {
    fontSize: 16,
    color: Theme.colors.text.secondary,
    marginBottom: 24,
    lineHeight: 24,
  },
  optionsContainer: {
    gap: 12,
  },
  workoutTypeCard: {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: 12,
    padding: 16,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  selectedCard: {
    borderColor: Theme.colors.primary[500],
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
  },
  workoutTypeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  workoutTypeInfo: {
    flex: 1,
  },
  workoutTypeLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Theme.colors.text.inverse,
    marginBottom: 4,
  },
  workoutTypeDescription: {
    fontSize: 14,
    color: Theme.colors.text.secondary,
  },
  selectedText: {
    color: Theme.colors.text.inverse,
  },
  selectedSubtext: {
    color: Theme.colors.text.primary,
  },
  muscleGroupGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  muscleGroupCard: {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: 12,
    padding: 16,
    borderWidth: 2,
    borderColor: 'transparent',
    width: '30%',
    alignItems: 'center',
    gap: 8,
  },
  muscleGroupLabel: {
    fontSize: 12,
    color: Theme.colors.text.secondary,
    fontWeight: '600',
    textAlign: 'center',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Theme.colors.text.inverse,
    marginBottom: 12,
    fontFamily: 'monospace',
  },
  durationGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  durationCard: {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: 12,
    padding: 12,
    borderWidth: 2,
    borderColor: 'transparent',
    width: '30%',
    alignItems: 'center',
  },
  durationLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: Theme.colors.text.secondary,
    marginBottom: 2,
  },
  durationDescription: {
    fontSize: 10,
    color: Theme.colors.text.secondary,
    textAlign: 'center',
  },
  difficultyContainer: {
    gap: 12,
  },
  difficultyCard: {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: 12,
    padding: 16,
    borderWidth: 2,
    borderColor: 'transparent',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  difficultyLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Theme.colors.text.secondary,
  },
  difficultyDescription: {
    fontSize: 12,
    color: Theme.colors.text.secondary,
    marginLeft: 'auto',
  },
  equipmentGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  equipmentCard: {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  equipmentLabel: {
    fontSize: 12,
    color: Theme.colors.text.secondary,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.05)',
  },
  backButton: {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 20,
  },
  backButtonText: {
    fontSize: 14,
    color: Theme.colors.text.secondary,
    fontWeight: '600',
  },
  nextButton: {
    borderRadius: 20,
    overflow: 'hidden',
    flex: 1,
    marginLeft: 12,
  },
  nextButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    gap: 8,
  },
  nextButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: Theme.colors.text.inverse,
    fontFamily: 'monospace',
  },
  generateButton: {
    borderRadius: 20,
    overflow: 'hidden',
    flex: 1,
    marginLeft: 12,
  },
  generateButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    gap: 8,
  },
  generateButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: Theme.colors.text.inverse,
    fontFamily: 'monospace',
  },
}); 