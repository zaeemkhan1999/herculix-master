import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../../config/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Theme } from '../../theme';

const { width } = Dimensions.get('window');

interface CalendarWidgetProps {
  onDateSelect?: (date: string) => void;
  selectedDate?: string;
  showWorkouts?: boolean;
}

interface WorkoutSummary {
  date: string;
  count: number;
  completed: number;
  muscleGroups: string[];
  exerciseTypes: string[];
}

export default function CalendarWidget({ 
  onDateSelect, 
  selectedDate, 
  showWorkouts = true 
}: CalendarWidgetProps) {
  const { user } = useAuth();
  const [workoutSummaries, setWorkoutSummaries] = useState<{ [key: string]: WorkoutSummary }>({});
  const [loading, setLoading] = useState(false);

  const today = new Date();
  const selected = selectedDate || today.toISOString().split('T')[0];

  useEffect(() => {
    if (showWorkouts && user) {
      loadWorkoutSummaries();
    }
  }, [showWorkouts, user]);

  const loadWorkoutSummaries = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      // Get a wider date range for better context (2 weeks ago to 4 weeks in future)
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 14);
      const endDate = new Date();
      endDate.setDate(endDate.getDate() + 28);
      
      const startDateStr = startDate.toISOString().split('T')[0];
      const endDateStr = endDate.toISOString().split('T')[0];

      // Fetch both manual and generated workouts with minimal data
      const [manualWorkouts, generatedWorkouts] = await Promise.all([
        supabase
          .from('manual_plan')
          .select('scheduled_date, status, workout_structure_json')
          .eq('user_id', user.id)
          .gte('scheduled_date', startDateStr)
          .lte('scheduled_date', endDateStr)
          .order('scheduled_date', { ascending: true }),
        supabase
          .from('generated_workout')
          .select('scheduled_date, completion_status, workout_structure_json')
          .eq('user_id', user.id)
          .gte('scheduled_date', startDateStr)
          .lte('scheduled_date', endDateStr)
          .order('scheduled_date', { ascending: true })
      ]);

      if (manualWorkouts.error || generatedWorkouts.error) {
        console.error('Error fetching workouts:', manualWorkouts.error || generatedWorkouts.error);
        return;
      }

      const summaries: { [key: string]: WorkoutSummary } = {};

      // Process manual workouts
      if (manualWorkouts.data) {
        manualWorkouts.data.forEach(workout => {
          const date = workout.scheduled_date;
          if (!summaries[date]) {
            summaries[date] = { date, count: 0, completed: 0, muscleGroups: [], exerciseTypes: [] };
          }
          summaries[date].count++;
          if (workout.status === 'completed') {
            summaries[date].completed++;
          }
          
          // Extract basic exercise information
          const exercises = workout.workout_structure_json?.exercises || [];
          exercises.forEach((exercise: any) => {
            if (exercise.exercise_name && !summaries[date].exerciseTypes.includes(exercise.exercise_name)) {
              summaries[date].exerciseTypes.push(exercise.exercise_name);
            }
          });
        });
      }

      // Process generated workouts
      if (generatedWorkouts.data) {
        generatedWorkouts.data.forEach(workout => {
          const date = workout.scheduled_date;
          if (!summaries[date]) {
            summaries[date] = { date, count: 0, completed: 0, muscleGroups: [], exerciseTypes: [] };
          }
          summaries[date].count++;
          if (workout.completion_status === 'completed') {
            summaries[date].completed++;
          }
          
          // Extract basic exercise information
          const exercises = workout.workout_structure_json?.exercises || [];
          exercises.forEach((exercise: any) => {
            if (exercise.exercise_name && !summaries[date].exerciseTypes.includes(exercise.exercise_name)) {
              summaries[date].exerciseTypes.push(exercise.exercise_name);
            }
          });
        });
      }

      setWorkoutSummaries(summaries);
    } catch (error) {
      console.error('Error loading workout summaries:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateDateRange = () => {
    const dates = [];
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 3); // Start 3 days ago
    
    for (let i = 0; i < 14; i++) { // Show 2 weeks
      const date = new Date(startDate);
      date.setDate(startDate.getDate() + i);
      dates.push(date);
    }
    
    return dates;
  };

  const formatDateForDisplay = (date: Date) => {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return 'TODAY';
    } else if (date.toDateString() === tomorrow.toDateString()) {
      return 'TOMORROW';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'YESTERDAY';
    } else {
      return date.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
    }
  };

  const isToday = (date: Date) => {
    return date.toDateString() === today.toDateString();
  };

  const isSelected = (date: Date) => {
    return date.toISOString().split('T')[0] === selected;
  };

  const getWorkoutIndicator = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    const summary = workoutSummaries[dateStr];
    
    if (!summary || summary.count === 0) {
      return null;
    }

    if (summary.completed === summary.count) {
      return 'completed';
    } else if (summary.completed > 0) {
      return 'partial';
    } else {
      return 'scheduled';
    }
  };

  const handleDatePress = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    onDateSelect?.(dateStr);
  };

  const dates = generateDateRange();

  return (
    <View style={styles.container}>
      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="small" color={Theme.colors.primary[500]} />
        </View>
      )}
      
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        style={styles.scrollView}
      >
        {dates.map((date, index) => {
          const dateStr = date.toISOString().split('T')[0];
          const workoutIndicator = showWorkouts ? getWorkoutIndicator(date) : null;
          const isDateSelected = isSelected(date);
          const isDateToday = isToday(date);
          const summary = workoutSummaries[dateStr];

          return (
            <TouchableOpacity
              key={index}
              style={[
                styles.dateItem,
                isDateSelected && styles.selectedDateItem,
                isDateToday && !isDateSelected && styles.todayDateItem,
              ]}
              onPress={() => handleDatePress(date)}
            >
              {isDateSelected && (
                <LinearGradient
                  colors={HerculixGradients.primary as any}
                  style={styles.selectedGradient}
                />
              )}
              
              <Text style={[
                styles.dayText,
                isDateSelected && styles.selectedDayText,
                isDateToday && !isDateSelected && styles.todayDayText,
              ]}>
                {formatDateForDisplay(date)}
              </Text>
              
              <Text style={[
                styles.dateNumber,
                isDateSelected && styles.selectedDateNumber,
                isDateToday && !isDateSelected && styles.todayDateNumber,
              ]}>
                {date.getDate()}
              </Text>

              {/* Workout Indicators */}
              {workoutIndicator && (
                <View style={styles.workoutIndicators}>
                  <View style={[
                    styles.workoutDot,
                    workoutIndicator === 'completed' && styles.completedDot,
                    workoutIndicator === 'partial' && styles.partialDot,
                    workoutIndicator === 'scheduled' && styles.scheduledDot,
                  ]} />
                  {summary && summary.count > 1 && (
                    <Text style={styles.workoutCount}>{summary.count}</Text>
                  )}
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Workout Summary for Selected Date */}
      {showWorkouts && selected && workoutSummaries[selected] && (
        <View style={styles.summaryContainer}>
          <Text style={styles.summaryTitle}>
            {selected === today.toISOString().split('T')[0] ? 'Today\'s Schedule' : 'Workout Summary'}
          </Text>
          <View style={styles.summaryStats}>
            <View style={styles.summaryStatItem}>
              <Ionicons name="fitness" size={16} color={Theme.colors.primary[500]} />
              <Text style={styles.summaryStatText}>
                {workoutSummaries[selected].count} workout{workoutSummaries[selected].count !== 1 ? 's' : ''}
              </Text>
            </View>
            {workoutSummaries[selected].completed > 0 && (
              <View style={styles.summaryStatItem}>
                <Ionicons name="checkmark-circle" size={16} color={Theme.colors.accent.success} />
                <Text style={styles.summaryStatText}>
                  {workoutSummaries[selected].completed} completed
                </Text>
              </View>
            )}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: HerculixColors.opacity.white10,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: HerculixColors.opacity.ocean20,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 8,
    right: 8,
    zIndex: 1,
  },
  scrollView: {
    flexGrow: 0,
  },
  scrollContent: {
    paddingHorizontal: 4,
    gap: 8,
  },
  dateItem: {
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    minWidth: 64,
    position: 'relative',
    overflow: 'hidden',
  },
  selectedDateItem: {
    backgroundColor: 'transparent',
  },
  todayDateItem: {
    backgroundColor: HerculixColors.opacity.ocean20,
  },
  selectedGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 12,
  },
  dayText: {
    fontSize: 10,
    color: HerculixColors.secondary.silver,
    fontFamily: 'monospace',
    fontWeight: 'bold',
    marginBottom: 4,
  },
  selectedDayText: {
    color: HerculixColors.light.snow,
  },
  todayDayText: {
    color: Theme.colors.primary[500],
  },
  dateNumber: {
    fontSize: 18,
    color: HerculixColors.light.snow,
    fontFamily: 'monospace',
    fontWeight: 'bold',
  },
  selectedDateNumber: {
    color: HerculixColors.light.snow,
  },
  todayDateNumber: {
    color: Theme.colors.primary[500],
  },
  workoutIndicators: {
    position: 'absolute',
    bottom: 4,
    alignItems: 'center',
    flexDirection: 'row',
  },
  workoutDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 4,
  },
  completedDot: {
    backgroundColor: Theme.colors.accent.success,
  },
  partialDot: {
    backgroundColor: HerculixColors.accent.neon,
  },
  scheduledDot: {
    backgroundColor: Theme.colors.primary[500],
  },
  workoutCount: {
    fontSize: 8,
    color: HerculixColors.light.snow,
    fontFamily: 'monospace',
    marginLeft: 2,
  },
  summaryContainer: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: HerculixColors.opacity.ocean20,
  },
  summaryTitle: {
    fontSize: 14,
    color: HerculixColors.light.snow,
    fontFamily: 'monospace',
    fontWeight: 'bold',
    marginBottom: 8,
  },
  summaryStats: {
    flexDirection: 'row',
    gap: 16,
  },
  summaryStatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  summaryStatText: {
    fontSize: 12,
    color: HerculixColors.secondary.silver,
    fontFamily: 'monospace',
  },
}); 