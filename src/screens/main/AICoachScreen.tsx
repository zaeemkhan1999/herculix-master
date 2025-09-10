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
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { FontAwesome5 } from '@expo/vector-icons';
import { supabase } from '../../config/supabase';
import { useAuth } from '../../contexts/AuthContext';
// Use React Native's crypto.randomUUID instead of uuid package
import { Text } from 'react-native';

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

// Split options from the example
const SPLIT_OPTIONS = [
  { value: 'upper_lower', label: 'UPPER / LOWER' },
  { value: 'push_pull_legs', label: 'PUSH / PULL / LEGS' },
  { value: 'chest_back_legs_arms', label: 'CHEST / BACK / LEGS / ARMS' },
  { value: 'full_body', label: 'FULL BODY' }
];

const SESSION_COUNT_OPTIONS = [1, 2, 3, 4, 5, 6, 7];

const DAYS_OF_WEEK = [
  { value: 'monday', label: 'Mon' },
  { value: 'tuesday', label: 'Tue' },
  { value: 'wednesday', label: 'Wed' },
  { value: 'thursday', label: 'Thu' },
  { value: 'friday', label: 'Fri' },
  { value: 'saturday', label: 'Sat' },
  { value: 'sunday', label: 'Sun' }
];


export default function AICoachScreen() {
  const navigation = useNavigation();
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [preferences, setPreferences] = useState<WorkoutPreferences>({
    notes: '',
    session_count: 3,
    split: 'full_body',
    rest_days: [],
    muscle_focus: ['full_body'],
    session_duration: '45',
    intensity_level: 'intermediate',
    workout_focus: 'strength',
  });

  useEffect(() => {
    loadUserProfile();
  }, []);

  const loadUserProfile = async () => {
    try {
      if (!user) return;
      
      const { data, error } = await supabase
        .from('user')
        .select('*')
        .eq('user_id', user.id)
        .single();
      
      if (error) throw error;
      
      setUserProfile(data);
      // Set default preferences from user profile
      setPreferences(prev => ({
        ...prev,
        split: data.split || 'full_body',
        rest_days: data.rest_days || []
      }));
    } catch (error) {
      console.error('Error loading user profile:', error);
    }
  };

  const handleNext = () => {
    // Skip rest days step if user trains 7 days a week
    if (step === 2 && preferences.session_count >= 7) {
      setStep(4); // Skip step 3 (rest days)
    } else if (step < 4) {
      setStep(step + 1);
    } else {
      handleGenerateWorkout();
    }
  };

  const handleBack = () => {
    // Handle skipped rest days step
    if (step === 4 && preferences.session_count >= 7) {
      setStep(2); // Skip back to session count step
    } else if (step > 1) {
      setStep(step - 1);
    } else {
      navigation.goBack();
    }
  };

  const handleGenerateWorkout = async () => {
    setLoading(true);
    try {
      if (!user) throw new Error('User not authenticated');

      console.log('🚀 Starting optimized AI workout generation...');

      // Get minimal user profile for AI context
      const { data: userProfile, error: userError } = await supabase
        .from('user')
        .select('fitness_level, fitness_goal, weight_kg')
        .eq('user_id', user.id)
        .single();

      if (userError) throw userError;



      // Generate a full week of workouts
      const generateWeekOfWorkouts = async () => {
        const weekWorkouts = [];
        const programId = crypto.randomUUID?.() || `program_${Date.now()}`;
        
        // Create workout schedule for the week
        const workoutDays = [];
        const restDays = preferences.rest_days || [];
        const daysOfWeek = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
        
        // If user trains 7 days, no rest days
        if (preferences.session_count >= 7) {
          workoutDays.push(...daysOfWeek);
        } else {
          // Add workout days (excluding rest days)
          let workoutsScheduled = 0;
          for (const day of daysOfWeek) {
            if (workoutsScheduled < preferences.session_count) {
              if (!restDays.includes(day)) {
                workoutDays.push(day);
                workoutsScheduled++;
              }
            }
          }
        }

        console.log(`📅 Generating ${workoutDays.length} workouts for days:`, workoutDays);

        // Generate workout for each scheduled day
        for (let i = 0; i < workoutDays.length; i++) {
          const dayOfWeek = workoutDays[i];
          
          // Get specific focus for this day based on split
          const getDayFocus = (dayIndex: number, split: string) => {
            switch (split) {
              case 'upper_lower':
                return dayIndex % 2 === 0 ? 'upper body' : 'lower body';
              case 'push_pull_legs':
                const pplFocuses = ['push (chest, shoulders, triceps)', 'pull (back, biceps)', 'legs (quads, hamstrings, glutes)'];
                return pplFocuses[dayIndex % 3];
              case 'chest_back_legs_arms':
                const cblaFocuses = ['chest', 'back', 'legs', 'arms'];
                return cblaFocuses[dayIndex % 4];
              default:
                return 'full body';
            }
          };

          const dayFocus = getDayFocus(i, preferences.split);
          
          // Generate AI prompt for this specific day
          const dayPrompt = `You are an expert fitness coach. Generate a personalized ${dayFocus} workout for ${dayOfWeek.toUpperCase()} as JSON only.

CRITICAL REQUIREMENTS:
- Split Type: ${preferences.split}
- Day: ${dayOfWeek.charAt(0).toUpperCase() + dayOfWeek.slice(1)}
- Focus: ${dayFocus}
- EXACTLY 5-6 exercises for ${dayFocus}
- 2-4 sets per exercise based on fitness level: ${userProfile?.fitness_level || 'intermediate'}
- Duration: ~${preferences.session_duration || '45'} minutes
- Make it challenging and varied for day ${i + 1} of the week

EXERCISE SELECTION RULES:
${preferences.split === 'push_pull_legs' && dayFocus.includes('push') ? 
  '- Focus on chest, shoulders, triceps movements like bench press, overhead press, dips, lateral raises' :
  preferences.split === 'push_pull_legs' && dayFocus.includes('pull') ?
  '- Focus on back, biceps movements like deadlifts, rows, pull-ups, curls, face pulls' :
  preferences.split === 'push_pull_legs' && dayFocus.includes('legs') ?
  '- Focus on leg movements like squats, lunges, leg press, calf raises, hip thrusts' :
  preferences.split === 'upper_lower' && dayFocus.includes('upper') ?
  '- Focus on upper body: chest, back, shoulders, arms exercises' :
  preferences.split === 'upper_lower' && dayFocus.includes('lower') ?
  '- Focus on lower body: legs, glutes, calves exercises' :
  '- Include compound movements hitting multiple muscle groups'}

Return ONLY this JSON:
{
  "workout_name": "string (creative name for ${dayFocus} - ${dayOfWeek})",
  "workout_goal": "${dayFocus}",
  "focus": "${dayFocus}",
  "estimated_duration_minutes": ${preferences.session_duration || 45},
  "difficulty_level": "${userProfile?.fitness_level || 'intermediate'}",
  "day_of_week": "${dayOfWeek}",
  "exercises": [
    {
      "exercise_name": "string (specific exercise name)",
      "sets": number,
      "rep_range": "string (like '8-12' or '6-10')",
      "rest_seconds": number,
      "rpe_target": number,
      "notes": "string (form cues or tips)"
    }
  ]
}`;

          console.log(`🏋️ Generating ${dayFocus} workout for ${dayOfWeek}...`);

          const dayResponse = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${process.env.EXPO_PUBLIC_OPENAI_API_KEY}`,
            },
            body: JSON.stringify({
              model: "gpt-4o-mini",
              messages: [
                {
                  role: "system",
                  content: dayPrompt
                },
                {
                  role: "user",
                  content: `Generate a ${dayFocus} workout for ${dayOfWeek}. User level: ${userProfile?.fitness_level || 'intermediate'}, Goal: ${userProfile?.fitness_goal || 'general fitness'}`
                }
              ],
              response_format: { type: "json_object" },
              temperature: 0.8, // Higher for variety between days
              max_tokens: 1000,
            }),
          });

          if (!dayResponse.ok) {
            console.error(`Failed to generate workout for ${dayOfWeek}`);
            continue;
          }

          const dayData = await dayResponse.json();
          const dayWorkout = JSON.parse(dayData.choices[0].message.content);
          
          weekWorkouts.push({
            day: dayOfWeek,
            focus: dayFocus,
            workout: dayWorkout,
            date: new Date(Date.now() + i * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
          });
        }

        return { weekWorkouts, programId };
      };

      console.log('🤖 Generating full week of AI workouts...');
      const { weekWorkouts, programId } = await generateWeekOfWorkouts();
      
      console.log(`✅ Generated ${weekWorkouts.length} workouts for the week`);

      // Create program first (required by foreign key constraint)
      const { error: programError } = await supabase
        .from('workout_program')
        .insert({
          program_id: programId,
          user_id: user.id,
          plan_name: `${preferences.split.replace('_', ' ').toUpperCase()} - Week Plan`,
          notes: `AI generated weekly plan - ${preferences.split || 'Custom'} split`,
          session_count: weekWorkouts.length,
          split: preferences.split || 'full_body',
          is_accepted: false
        });

      if (programError) throw programError;

      // Insert all workouts for the week
      const workoutsToInsert = weekWorkouts.map((dayWorkout, index) => ({
        generated_workout_id: crypto.randomUUID?.() || `workout_${Date.now()}_${index}`,
        program_id: programId,
        user_id: user.id,
        scheduled_date: dayWorkout.date,
        workout_structure_json: dayWorkout.workout,
        notes: `${dayWorkout.focus} - ${dayWorkout.day}`,
        status: 'pending',
        source_type: 'ai'
      }));

      const { error: workoutError } = await supabase
        .from('generated_workout')
        .insert(workoutsToInsert);

      if (workoutError) throw workoutError;
      
      Alert.alert(
        '🎉 Weekly Workout Plan Generated!',
        `Created ${weekWorkouts.length} AI-generated workouts for the week!\n\nSplit: ${preferences.split.replace('_', ' ').toUpperCase()}\nWorkouts: ${weekWorkouts.map(w => w.focus).join(', ')}`,
        [
          {
            text: 'View Workout',
            onPress: () => navigation.navigate('WorkoutMain' as never),
          },
          {
            text: 'Generate Another',
            onPress: () => setStep(1),
          },
        ]
      );

    } catch (error: any) {
      console.error("Error in workout program generation:", {
        error: error,
        message: error?.message,
        stack: error?.stack,
        code: error?.code,
        details: error?.details
      });
      
      let userMessage = 'Failed to generate workout program. Please try again.';
      
      if (error?.message?.includes('JSON Parse error') || error?.message?.includes('malformed')) {
        userMessage = 'The AI had trouble creating your workout plan. Please try again with simpler preferences or different requirements.';
      } else if (error?.message?.includes('OpenAI API')) {
        userMessage = 'AI service temporarily unavailable. Please try again in a few moments.';
      } else if (error?.message?.includes('Network')) {
        userMessage = 'Network connection issue. Please check your internet and try again.';
      } else if (error?.code === 'PGRST204' || error?.message?.includes('column')) {
        userMessage = 'Database configuration issue. Please contact support.';
      }
      
      Alert.alert(
        'Workout Generation Failed', 
        `${userMessage}\n\nTechnical details: ${error?.message || 'Unknown error'}`
      );
    } finally {
      setLoading(false);
    }
  };

  const renderStep1 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Choose Your Split</Text>
      <Text style={styles.stepDescription}>
        What training split would you like to follow?
      </Text>
      
      {SPLIT_OPTIONS.map((split) => (
        <TouchableOpacity
          key={split.value}
          style={[
            styles.optionButton,
            preferences.split === split.value && styles.selectedOption
          ]}
          onPress={() => setPreferences(prev => ({ 
            ...prev, 
            split: split.value,
            muscle_focus: split.value === 'upper_lower' ? ['upper', 'lower'] :
                         split.value === 'push_pull_legs' ? ['push', 'pull', 'legs'] :
                         split.value === 'chest_back_legs_arms' ? ['chest', 'back', 'legs', 'arms'] :
                         ['full_body']
          }))}
        >
          <Text style={[
            styles.optionText,
            preferences.split === split.value && styles.selectedOptionText
          ]}>
            {split.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderStep2 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Training Frequency</Text>
      <Text style={styles.stepDescription}>
        How many days per week do you want to train?
      </Text>
      
      <View style={styles.sessionCountContainer}>
        {SESSION_COUNT_OPTIONS.map((count) => (
          <TouchableOpacity
            key={count}
            style={[
              styles.sessionCountButton,
              preferences.session_count === count && styles.selectedSessionCount
            ]}
            onPress={() => setPreferences(prev => ({ ...prev, session_count: count }))}
          >
            <Text style={[
              styles.sessionCountText,
              preferences.session_count === count && styles.selectedSessionCountText
            ]}>
              {count}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderStep3 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Rest Days</Text>
      <Text style={styles.stepDescription}>
        Select your preferred rest days (optional)
      </Text>
      
      <View style={styles.daysContainer}>
        {DAYS_OF_WEEK.map((day) => (
          <TouchableOpacity
            key={day.value}
            style={[
              styles.dayButton,
              preferences.rest_days.includes(day.value) && styles.selectedDay
            ]}
            onPress={() => {
              const newRestDays = preferences.rest_days.includes(day.value)
                ? preferences.rest_days.filter(d => d !== day.value)
                : [...preferences.rest_days, day.value];
              setPreferences(prev => ({ ...prev, rest_days: newRestDays }));
            }}
          >
            <Text style={[
              styles.dayText,
              preferences.rest_days.includes(day.value) && styles.selectedDayText
            ]}>
              {day.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderStep4 = () => (
    <View style={styles.stepContainer}>
      <Text style={styles.stepTitle}>Additional Notes</Text>
      <Text style={styles.stepDescription}>
        Any specific preferences or requirements? (optional)
      </Text>
      
      <TextInput
        style={styles.notesInput}
        placeholder="e.g., Focus on upper body, avoid deadlifts, etc."
        multiline
        value={preferences.notes}
        onChangeText={(text) => setPreferences(prev => ({ ...prev, notes: text }))}
        placeholderTextColor="#999"
      />
    </View>
  );

  const renderCurrentStep = () => {
    switch (step) {
      case 1: return renderStep1();
      case 2: return renderStep2();
      case 3: return renderStep3();
      case 4: return renderStep4();
      default: return renderStep1();
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#0EA5E9" />
        <Text style={styles.loadingText}>Generating your workout plan...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <FontAwesome5 name="arrow-left" size={20} color="#0EA5E9" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>AI Coach</Text>
        <View style={styles.headerRight} />
      </View>

      <View style={styles.progressContainer}>
        <View style={styles.progressBar}>
          <View 
            style={[
              styles.progressFill, 
              { width: `${(step / 4) * 100}%` }
            ]} 
          />
        </View>
        <Text style={styles.progressText}>Step {step} of 4</Text>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {renderCurrentStep()}
      </ScrollView>

      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={styles.nextButton}
          onPress={handleNext}
        >
          <Text style={styles.nextButtonText}>
            {step === 4 ? 'Generate Workout' : 'Next'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  headerRight: {
    width: 36,
  },
  progressContainer: {
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  progressBar: {
    height: 4,
    backgroundColor: '#E5E7EB',
    borderRadius: 2,
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#0EA5E9',
    borderRadius: 2,
  },
  progressText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  stepContainer: {
    flex: 1,
    paddingTop: 20,
  },
  stepTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 8,
  },
  stepDescription: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 32,
    lineHeight: 24,
  },
  optionButton: {
    backgroundColor: '#F9FAFB',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 20,
    marginBottom: 12,
  },
  selectedOption: {
    borderColor: '#0EA5E9',
    backgroundColor: '#EFF6FF',
  },
  optionText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    textAlign: 'center',
  },
  selectedOptionText: {
    color: '#0EA5E9',
  },
  sessionCountContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  sessionCountButton: {
    width: (width - 80) / 4,
    aspectRatio: 1,
    backgroundColor: '#F9FAFB',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  selectedSessionCount: {
    borderColor: '#0EA5E9',
    backgroundColor: '#EFF6FF',
  },
  sessionCountText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  selectedSessionCountText: {
    color: '#0EA5E9',
  },
  daysContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  dayButton: {
    width: (width - 80) / 4,
    aspectRatio: 1.2,
    backgroundColor: '#F9FAFB',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  selectedDay: {
    borderColor: '#0EA5E9',
    backgroundColor: '#EFF6FF',
  },
  dayText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  selectedDayText: {
    color: '#0EA5E9',
  },
  notesInput: {
    backgroundColor: '#F9FAFB',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#1F2937',
    minHeight: 120,
    textAlignVertical: 'top',
  },
  buttonContainer: {
    padding: 20,
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
  },
  nextButton: {
    backgroundColor: '#0EA5E9',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  nextButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: Theme.colors.text.primary,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 16,
  },
}); 