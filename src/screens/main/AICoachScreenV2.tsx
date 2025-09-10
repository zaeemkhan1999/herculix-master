import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  TextInput,
  Alert,
  Dimensions,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../../config/supabase';
import { useAuth } from '../../contexts/AuthContext';
// Use React Native's crypto.randomUUID instead of uuid package
import { Text } from 'react-native';
import { Theme } from '../../theme';
import { HCard, HButton, HChip, HInput } from '../../components/ui';
import HStepper from '../../components/ui/HStepper';

const { width, height } = Dimensions.get('window');

const OPENAI_API_KEY = process.env.EXPO_PUBLIC_OPENAI_API_KEY;

type WorkoutPreferences = {
  notes: string;
  session_count: number;
  split: string;
  rest_days: string[];
  muscle_focus?: string[];
  session_duration?: string;
  intensity_level?: string;
  workout_focus?: string;
};

const SPLIT_OPTIONS = [
  { value: 'upper_lower', label: 'Upper / Lower', icon: 'body', description: 'Alternate between upper and lower body' },
  { value: 'push_pull_legs', label: 'Push / Pull / Legs', icon: 'fitness', description: 'Classic bodybuilding split' },
  { value: 'chest_back_legs_arms', label: '4-Day Split', icon: 'barbell', description: 'Chest, Back, Legs, Arms' },
  { value: 'full_body', label: 'Full Body', icon: 'accessibility', description: 'Work entire body each session' }
];

const SESSION_COUNT_OPTIONS = [2, 3, 4, 5, 6];

const DAYS_OF_WEEK = [
  { value: 'monday', label: 'Mon' },
  { value: 'tuesday', label: 'Tue' },
  { value: 'wednesday', label: 'Wed' },
  { value: 'thursday', label: 'Thu' },
  { value: 'friday', label: 'Fri' },
  { value: 'saturday', label: 'Sat' },
  { value: 'sunday', label: 'Sun' }
];

const DURATION_OPTIONS = [
  { value: '30', label: '30 min', description: 'Quick & efficient' },
  { value: '45', label: '45 min', description: 'Balanced workout' },
  { value: '60', label: '60 min', description: 'Comprehensive training' },
  { value: '90', label: '90 min', description: 'Extended session' },
];

const INTENSITY_OPTIONS = [
  { value: 'beginner', label: 'Beginner', icon: 'star-outline', color: Theme.colors.accent.success },
  { value: 'intermediate', label: 'Intermediate', icon: 'star-half', color: Theme.colors.accent.warning },
  { value: 'advanced', label: 'Advanced', icon: 'star', color: Theme.colors.accent.error },
];

export default function AICoachScreenV2() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const [currentStep, setCurrentStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [userProfile, setUserProfile] = useState<any>(null);
  
  // Form state
  const [preferences, setPreferences] = useState<WorkoutPreferences>({
    notes: '',
    session_count: 4,
    split: 'push_pull_legs',
    rest_days: [],
    session_duration: '45',
    intensity_level: 'intermediate',
    workout_focus: 'strength',
  });

  const steps = [
    { label: 'Workout Split', description: 'Choose your training style' },
    { label: 'Schedule', description: 'Set your training days' },
    { label: 'Preferences', description: 'Customize your workouts' },
    { label: 'Review', description: 'Confirm and generate' },
  ];

  useEffect(() => {
    loadUserProfile();
  }, [user]);

  const loadUserProfile = async () => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();
      
      if (error) throw error;
      if (data) {
        setUserProfile(data);
        // Set intensity based on fitness level
        if (data.fitness_level) {
          setPreferences(prev => ({ ...prev, intensity_level: data.fitness_level }));
        }
      }
    } catch (error) {
      console.error('Error loading user profile:', error);
    }
  };

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      generateWeekOfWorkouts();
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    } else {
      navigation.goBack();
    }
  };

  const getWorkoutFocus = (split: string, dayIndex: number): string => {
    const focusMap: { [key: string]: string[] } = {
      'upper_lower': ['upper body', 'lower body'],
      'push_pull_legs': ['push', 'pull', 'legs'],
      'chest_back_legs_arms': ['chest', 'back', 'legs', 'arms'],
      'full_body': ['full body']
    };
    
    const focuses = focusMap[split] || ['full body'];
    return focuses[dayIndex % focuses.length];
  };

  const generateWeekOfWorkouts = async () => {
    if (!user) return;
    
    setLoading(true);
    
    try {
      // Create workout program (using schema from working examples)
      const programId = crypto.randomUUID?.() || `program_${Date.now()}`;
      const { error: programError } = await supabase
        .from('workout_program')
        .insert({
          program_id: programId,
          user_id: user.id,
          plan_name: `AI ${preferences.split.replace(/_/g, ' ').toUpperCase()} Program`,
          notes: `${preferences.session_count} days/week • ${preferences.session_duration} min sessions`,
          session_count: preferences.session_count,
          split: preferences.split,
          is_accepted: false,
        });

      if (programError) throw programError;

      // Generate workouts for each training day
      const daysOfWeek = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
      const workoutDays = daysOfWeek.filter(day => !preferences.rest_days.includes(day));
      
      for (let i = 0; i < Math.min(preferences.session_count, workoutDays.length); i++) {
        const dayOfWeek = workoutDays[i];
        const dayFocus = getWorkoutFocus(preferences.split, i);
        
        await generateSingleWorkout(programId, dayOfWeek, dayFocus, i);
      }

      Alert.alert(
        'Success! 💪',
        'Your personalized workout program has been created!',
        [
          {
            text: 'View Workouts',
            onPress: () => navigation.navigate('WorkoutMain' as never),
          },
        ]
      );
    } catch (error) {
      console.error('Error generating workouts:', error);
      Alert.alert('Error', 'Failed to generate workout program. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const generateSingleWorkout = async (programId: string, dayOfWeek: string, dayFocus: string, dayIndex: number) => {
          const workoutId = crypto.randomUUID?.() || `workout_${Date.now()}`;
    const scheduledDate = getNextDateForDay(dayOfWeek);
    
    // Generate exercises using OpenAI
    const exercises = await generateExercisesWithAI(dayFocus, dayIndex);
    
    // Insert workout with exercises in workout_structure_json
    const { error: workoutError } = await supabase
      .from('generated_workout')
      .insert({
        generated_workout_id: workoutId,
        user_id: user.id,
        program_id: programId,
        scheduled_date: scheduledDate,
        workout_structure_json: {
          workout_name: `${dayFocus.charAt(0).toUpperCase() + dayFocus.slice(1)} Day`,
          exercises: exercises,
          total_exercises: exercises.length,
          estimated_duration: parseInt(preferences.session_duration || '45'),
          split_type: preferences.split,
          focus: dayFocus,
          intensity: preferences.intensity_level,
          muscle_groups: [dayFocus],
          difficulty_level: preferences.intensity_level,
        },
        notes: `AI ${dayFocus} workout - ${preferences.intensity_level}`,
        status: 'pending',
        source_type: 'ai',
      });

    if (workoutError) throw workoutError;
  };

  const generateExercisesWithAI = async (focus: string, dayIndex: number): Promise<any[]> => {
    try {
      const systemPrompt = `You are an expert fitness coach. Generate a personalized ${focus} workout as JSON only.
      CRITICAL REQUIREMENTS:
      - Split Type: ${preferences.split}
      - Day: ${dayIndex + 1}
      - Focus: ${focus}
      - EXACTLY 5-6 exercises
      - ${preferences.intensity_level === 'beginner' ? '2-3' : preferences.intensity_level === 'intermediate' ? '3-4' : '4-5'} sets per exercise
      - Duration: ~${preferences.session_duration} minutes
      - Include compound movements first, isolation exercises last
      
      Return ONLY this JSON structure:
      {
        "exercises": [
          {
            "name": "Exercise Name",
            "sets": 3,
            "reps": "8-10",
            "rest": 90,
            "notes": "Form tip or modification",
            "video_url": ""
          }
        ]
      }`;

      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: `Generate a ${focus} workout for day ${dayIndex + 1}.` }
          ],
          temperature: 0.7,
          max_tokens: 500,
        }),
      });

      const data = await response.json();
      const workoutData = JSON.parse(data.choices[0].message.content);
      
      return workoutData.exercises.slice(0, 6); // Ensure max 6 exercises
    } catch (error) {
      console.error('AI generation error:', error);
      // Fallback exercises
      return getFallbackExercises(focus);
    }
  };

  const getFallbackExercises = (focus: string): any[] => {
    const exerciseMap: { [key: string]: any[] } = {
      'push': [
        { name: 'Bench Press', sets: 4, reps: '8-10', rest: 90, notes: 'Control the descent', video_url: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4' },
        { name: 'Overhead Press', sets: 3, reps: '8-10', rest: 90, notes: 'Keep core tight', video_url: 'https://www.learningcontainer.com/wp-content/uploads/2020/05/sample-mp4-file.mp4' },
        { name: 'Dips', sets: 3, reps: '8-12', rest: 60, notes: 'Lean forward for chest', video_url: 'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/360/Big_Buck_Bunny_360_10s_1MB.mp4' },
        { name: 'Lateral Raises', sets: 3, reps: '12-15', rest: 45, notes: 'Pause at top', video_url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4' },
        { name: 'Tricep Extensions', sets: 3, reps: '12-15', rest: 45, notes: 'Keep elbows steady', video_url: 'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_5MB.mp4' },
      ],
      'pull': [
        { name: 'Pull-ups', sets: 4, reps: '6-10', rest: 90, notes: 'Full range of motion', video_url: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4' },
        { name: 'Barbell Rows', sets: 4, reps: '8-10', rest: 90, notes: 'Pull to lower chest', video_url: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4' },
        { name: 'Face Pulls', sets: 3, reps: '12-15', rest: 60, notes: 'Squeeze shoulder blades', video_url: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4' },
        { name: 'Barbell Curls', sets: 3, reps: '10-12', rest: 60, notes: 'Control the weight', video_url: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4' },
        { name: 'Hammer Curls', sets: 3, reps: '12-15', rest: 45, notes: 'Alternate arms', video_url: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4' },
      ],
      'legs': [
        { name: 'Squats', sets: 4, reps: '8-10', rest: 120, notes: 'Depth below parallel', video_url: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4' },
        { name: 'Romanian Deadlifts', sets: 4, reps: '8-10', rest: 90, notes: 'Feel hamstring stretch', video_url: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4' },
        { name: 'Leg Press', sets: 3, reps: '12-15', rest: 90, notes: 'Full range of motion', video_url: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4' },
        { name: 'Leg Curls', sets: 3, reps: '12-15', rest: 60, notes: 'Squeeze at top', video_url: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4' },
        { name: 'Calf Raises', sets: 4, reps: '15-20', rest: 45, notes: 'Pause at top', video_url: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4' },
      ],
      'upper body': [
        { name: 'Bench Press', sets: 4, reps: '8-10', rest: 90, notes: 'Control the weight', video_url: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4' },
        { name: 'Bent Over Rows', sets: 4, reps: '8-10', rest: 90, notes: 'Squeeze lats', video_url: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4' },
        { name: 'Overhead Press', sets: 3, reps: '8-10', rest: 90, notes: 'Full lockout', video_url: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4' },
        { name: 'Lat Pulldowns', sets: 3, reps: '10-12', rest: 60, notes: 'Pull to chest', video_url: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4' },
        { name: 'Dumbbell Curls', sets: 3, reps: '12-15', rest: 45, notes: 'Alternate arms', video_url: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4' },
      ],
      'lower body': [
        { name: 'Squats', sets: 4, reps: '8-10', rest: 120, notes: 'Keep knees tracking toes', video_url: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4' },
        { name: 'Deadlifts', sets: 4, reps: '6-8', rest: 120, notes: 'Maintain neutral spine', video_url: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4' },
        { name: 'Walking Lunges', sets: 3, reps: '12-15', rest: 90, notes: 'Step through heel', video_url: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4' },
        { name: 'Leg Extensions', sets: 3, reps: '12-15', rest: 60, notes: 'Squeeze quads', video_url: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4' },
        { name: 'Standing Calf Raises', sets: 4, reps: '15-20', rest: 45, notes: 'Full range', video_url: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4' },
      ],
      'full body': [
        { name: 'Squats', sets: 3, reps: '8-10', rest: 90, notes: 'Full depth', video_url: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4' },
        { name: 'Bench Press', sets: 3, reps: '8-10', rest: 90, notes: 'Control descent', video_url: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4' },
        { name: 'Bent Over Rows', sets: 3, reps: '8-10', rest: 90, notes: 'Pull to stomach', video_url: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4' },
        { name: 'Overhead Press', sets: 3, reps: '8-10', rest: 90, notes: 'Lock out at top', video_url: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4' },
        { name: 'Romanian Deadlifts', sets: 3, reps: '10-12', rest: 90, notes: 'Hinge at hips', video_url: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4' },
      ],
    };
    
    return exerciseMap[focus] || exerciseMap['full body'];
  };

  const getNextDateForDay = (dayName: string): string => {
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const today = new Date();
    const todayIndex = today.getDay();
    const targetIndex = days.indexOf(dayName.toLowerCase());
    
    let daysUntilTarget = targetIndex - todayIndex;
    if (daysUntilTarget <= 0) {
      daysUntilTarget += 7;
    }
    
    const targetDate = new Date(today);
    targetDate.setDate(today.getDate() + daysUntilTarget);
    
    return targetDate.toISOString().split('T')[0];
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 0: // Workout Split
        return (
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Choose Your Workout Split</Text>
            <Text style={styles.stepDescription}>
              Select a training split that matches your goals and schedule
            </Text>
            
            <View style={styles.optionsGrid}>
              {SPLIT_OPTIONS.map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.splitCard,
                    preferences.split === option.value && styles.selectedCard,
                  ]}
                  onPress={() => setPreferences({ ...preferences, split: option.value })}
                >
                  <Ionicons
                    name={option.icon as any}
                    size={32}
                    color={preferences.split === option.value ? Theme.colors.primary[500] : Theme.colors.text.secondary}
                  />
                  <Text style={[
                    styles.optionTitle,
                    preferences.split === option.value && styles.selectedText,
                  ]}>
                    {option.label}
                  </Text>
                  <Text style={styles.optionDescription}>{option.description}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        );

      case 1: // Schedule
        return (
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Set Your Training Schedule</Text>
            <Text style={styles.stepDescription}>
              How many days per week can you train?
            </Text>
            
            <View style={styles.sessionCountContainer}>
              {SESSION_COUNT_OPTIONS.map((count) => (
                <TouchableOpacity
                  key={count}
                  style={[
                    styles.sessionCountButton,
                    preferences.session_count === count && styles.selectedSessionCount,
                  ]}
                  onPress={() => setPreferences({ ...preferences, session_count: count })}
                >
                  <Text style={[
                    styles.sessionCountText,
                    preferences.session_count === count && styles.selectedSessionCountText,
                  ]}>
                    {count}
                  </Text>
                  <Text style={styles.sessionCountLabel}>days</Text>
                </TouchableOpacity>
              ))}
            </View>
            
            <Text style={styles.sectionTitle}>Select Your Rest Days</Text>
            <View style={styles.daysContainer}>
              {DAYS_OF_WEEK.map((day) => (
                <TouchableOpacity
                  key={day.value}
                  style={[
                    styles.dayButton,
                    preferences.rest_days.includes(day.value) && styles.restDayButton,
                  ]}
                  onPress={() => {
                    const newRestDays = preferences.rest_days.includes(day.value)
                      ? preferences.rest_days.filter(d => d !== day.value)
                      : [...preferences.rest_days, day.value];
                    setPreferences({ ...preferences, rest_days: newRestDays });
                  }}
                >
                  <Text style={[
                    styles.dayButtonText,
                    preferences.rest_days.includes(day.value) && styles.restDayText,
                  ]}>
                    {day.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        );

      case 2: // Preferences
        return (
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Customize Your Workouts</Text>
            
            <Text style={styles.sectionTitle}>Session Duration</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.optionsScroll}>
              {DURATION_OPTIONS.map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.durationCard,
                    preferences.session_duration === option.value && styles.selectedDurationCard,
                  ]}
                  onPress={() => setPreferences({ ...preferences, session_duration: option.value })}
                >
                  <Text style={[
                    styles.durationValue,
                    preferences.session_duration === option.value && styles.selectedText,
                  ]}>
                    {option.label}
                  </Text>
                  <Text style={styles.durationDescription}>{option.description}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            
            <Text style={styles.sectionTitle}>Intensity Level</Text>
            <View style={styles.intensityContainer}>
              {INTENSITY_OPTIONS.map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.intensityButton,
                    preferences.intensity_level === option.value && styles.selectedIntensityButton,
                  ]}
                  onPress={() => setPreferences({ ...preferences, intensity_level: option.value })}
                >
                  <Ionicons
                    name={option.icon as any}
                    size={24}
                    color={preferences.intensity_level === option.value ? Theme.colors.text.inverse : option.color}
                  />
                  <Text style={[
                    styles.intensityText,
                    preferences.intensity_level === option.value && styles.selectedIntensityText,
                  ]}>
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            
            <Text style={styles.sectionTitle}>Additional Notes</Text>
            <TextInput
              style={styles.notesInput}
              placeholder="Any injuries, preferences, or goals?"
              placeholderTextColor={Theme.colors.text.tertiary}
              value={preferences.notes}
              onChangeText={(text) => setPreferences({ ...preferences, notes: text })}
              multiline
              numberOfLines={3}
            />
          </View>
        );

      case 3: // Review
        return (
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Review Your Program</Text>
            <Text style={styles.stepDescription}>
              Confirm your selections and generate your personalized workout plan
            </Text>
            
            <HCard variant="elevated" style={styles.reviewCard}>
              <View style={styles.reviewItem}>
                <Text style={styles.reviewLabel}>Workout Split</Text>
                <Text style={styles.reviewValue}>
                  {SPLIT_OPTIONS.find(opt => opt.value === preferences.split)?.label}
                </Text>
              </View>
              
              <View style={styles.reviewDivider} />
              
              <View style={styles.reviewItem}>
                <Text style={styles.reviewLabel}>Training Days</Text>
                <Text style={styles.reviewValue}>{preferences.session_count} days per week</Text>
              </View>
              
              <View style={styles.reviewDivider} />
              
              <View style={styles.reviewItem}>
                <Text style={styles.reviewLabel}>Session Duration</Text>
                <Text style={styles.reviewValue}>{preferences.session_duration} minutes</Text>
              </View>
              
              <View style={styles.reviewDivider} />
              
              <View style={styles.reviewItem}>
                <Text style={styles.reviewLabel}>Intensity</Text>
                <Text style={styles.reviewValue}>
                  {preferences.intensity_level?.charAt(0).toUpperCase() + preferences.intensity_level?.slice(1)}
                </Text>
              </View>
              
              {preferences.notes && (
                <>
                  <View style={styles.reviewDivider} />
                  <View style={styles.reviewItem}>
                    <Text style={styles.reviewLabel}>Notes</Text>
                    <Text style={styles.reviewValue}>{preferences.notes}</Text>
                  </View>
                </>
              )}
            </HCard>
            
            <View style={styles.aiNote}>
              <Ionicons name="sparkles" size={20} color={Theme.colors.primary[500]} />
              <Text style={styles.aiNoteText}>
                AI will generate 5-6 exercises per workout, customized to your preferences
              </Text>
            </View>
          </View>
        );
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={Theme.colors.text.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>AI Workout Generator</Text>
        <View style={styles.placeholder} />
      </View>
      
      {/* Stepper */}
      <View style={styles.stepperContainer}>
        <HStepper
          steps={steps}
          currentStep={currentStep}
          onStepPress={(index) => setCurrentStep(index)}
        />
      </View>
      
      {/* Content */}
      <KeyboardAvoidingView
        style={styles.content}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {renderStepContent()}
        </ScrollView>
      </KeyboardAvoidingView>
      
      {/* Bottom Actions */}
      <View style={styles.bottomActions}>
        <HButton
          title={currentStep === 0 ? 'Cancel' : 'Back'}
          variant="secondary"
          size="medium"
          onPress={handleBack}
          style={styles.actionButton}
        />
        <HButton
          title={currentStep === steps.length - 1 ? 'Generate Workouts' : 'Next'}
          variant="gradient"
          size="medium"
          onPress={handleNext}
          loading={loading}
          disabled={loading}
          style={styles.actionButton}
          rightIcon={
            currentStep === steps.length - 1 ? (
              <Ionicons name="sparkles" size={20} color={Theme.colors.text.inverse} />
            ) : (
              <Ionicons name="arrow-forward" size={20} color={Theme.colors.text.inverse} />
            )
          }
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background.primary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Theme.spacing.md,
    paddingVertical: Theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.neutral[100],
  },
  backButton: {
    padding: Theme.spacing.xs,
  },
  headerTitle: {
    ...Theme.typography.heading.h5,
    color: Theme.colors.text.primary,
  },
  placeholder: {
    width: 40,
  },
  stepperContainer: {
    paddingHorizontal: Theme.spacing.lg,
    paddingVertical: Theme.spacing.md,
    backgroundColor: Theme.colors.background.secondary,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: Theme.spacing.xl,
  },
  stepContent: {
    padding: Theme.spacing.lg,
  },
  stepTitle: {
    ...Theme.typography.heading.h4,
    color: Theme.colors.text.primary,
    marginBottom: Theme.spacing.xs,
  },
  stepDescription: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.secondary,
    marginBottom: Theme.spacing.xl,
  },
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Theme.spacing.md,
  },
  splitCard: {
    width: (width - Theme.spacing.lg * 2 - Theme.spacing.md) / 2,
    padding: Theme.spacing.lg,
    backgroundColor: Theme.colors.background.secondary,
    borderRadius: Theme.radius.lg,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  selectedCard: {
    borderColor: Theme.colors.primary[500],
    backgroundColor: Theme.colors.primary[50],
  },
  optionTitle: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.primary,
    marginTop: Theme.spacing.sm,
    marginBottom: Theme.spacing.xs,
    fontWeight: '600',
    textAlign: 'center',
  },
  optionDescription: {
    ...Theme.typography.caption.small,
    color: Theme.colors.text.secondary,
    textAlign: 'center',
  },
  selectedText: {
    color: Theme.colors.primary[500],
  },
  sessionCountContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Theme.spacing.xl,
  },
  sessionCountButton: {
    width: 60,
    height: 60,
    borderRadius: Theme.radius.full,
    backgroundColor: Theme.colors.neutral[100],
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedSessionCount: {
    backgroundColor: Theme.colors.primary[500],
  },
  sessionCountText: {
    ...Theme.typography.heading.h5,
    color: Theme.colors.text.primary,
  },
  selectedSessionCountText: {
    color: Theme.colors.text.primary,
  },
  sessionCountLabel: {
    ...Theme.typography.caption.small,
    color: Theme.colors.text.secondary,
  },
  sectionTitle: {
    ...Theme.typography.heading.h6,
    color: Theme.colors.text.primary,
    marginBottom: Theme.spacing.md,
    marginTop: Theme.spacing.lg,
  },
  daysContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Theme.spacing.sm,
  },
  dayButton: {
    paddingHorizontal: Theme.spacing.md,
    paddingVertical: Theme.spacing.sm,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.neutral[100],
    minWidth: 45,
    alignItems: 'center',
  },
  restDayButton: {
    backgroundColor: Theme.colors.accent.error,
  },
  dayButtonText: {
    ...Theme.typography.body.small,
    color: Theme.colors.text.primary,
    fontWeight: '600',
  },
  restDayText: {
    color: Theme.colors.text.primary,
  },
  optionsScroll: {
    marginHorizontal: -Theme.spacing.lg,
    paddingHorizontal: Theme.spacing.lg,
  },
  durationCard: {
    padding: Theme.spacing.md,
    marginRight: Theme.spacing.sm,
    backgroundColor: Theme.colors.neutral[100],
    borderRadius: Theme.radius.md,
    alignItems: 'center',
    minWidth: 100,
  },
  selectedDurationCard: {
    backgroundColor: Theme.colors.primary[500],
  },
  durationValue: {
    ...Theme.typography.heading.h6,
    color: Theme.colors.text.primary,
    marginBottom: Theme.spacing.xxs,
  },
  durationDescription: {
    ...Theme.typography.caption.small,
    color: Theme.colors.text.secondary,
  },
  intensityContainer: {
    flexDirection: 'row',
    gap: Theme.spacing.md,
  },
  intensityButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Theme.spacing.md,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.neutral[100],
    gap: Theme.spacing.xs,
  },
  selectedIntensityButton: {
    backgroundColor: Theme.colors.primary[500],
  },
  intensityText: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.primary,
    fontWeight: '600',
  },
  selectedIntensityText: {
    color: Theme.colors.text.primary,
  },
  notesInput: {
    backgroundColor: Theme.colors.neutral[50],
    borderRadius: Theme.radius.md,
    padding: Theme.spacing.md,
    ...Theme.typography.body.medium,
    color: Theme.colors.text.primary,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  reviewCard: {
    marginBottom: Theme.spacing.lg,
  },
  reviewItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Theme.spacing.sm,
  },
  reviewLabel: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.secondary,
  },
  reviewValue: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.primary,
    fontWeight: '600',
    flex: 1,
    textAlign: 'right',
  },
  reviewDivider: {
    height: 1,
    backgroundColor: Theme.colors.neutral[100],
    marginVertical: Theme.spacing.xs,
  },
  aiNote: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.primary[50],
    padding: Theme.spacing.md,
    borderRadius: Theme.radius.md,
    gap: Theme.spacing.sm,
  },
  aiNoteText: {
    ...Theme.typography.body.small,
    color: Theme.colors.primary[700],
    flex: 1,
  },
  bottomActions: {
    flexDirection: 'row',
    padding: Theme.spacing.lg,
    gap: Theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.neutral[100],
    backgroundColor: Theme.colors.background.primary,
  },
  actionButton: {
    flex: 1,
  },
});