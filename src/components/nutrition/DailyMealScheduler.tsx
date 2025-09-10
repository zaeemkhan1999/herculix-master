import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { supabase } from '../../config/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { HerculixColors } from '../../theme/colors';
import MealDetailModal from './MealDetailModal';

interface ScheduledMeal {
  id: string;
  meal_name: string;
  meal_type: string;
  scheduled_time: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  is_completed: boolean;
  logged_as_food_log_id?: string;
}

interface DailyMealSchedulerProps {
  selectedDate: string;
  onMealLogged?: () => void;
  onAddMeal?: (mealType: string, time: string) => void;
}

const MEAL_TYPE_COLORS = {
  breakfast: HerculixColors.accent.amber,
  lunch: HerculixColors.primary.ocean,
  dinner: HerculixColors.accent.emerald,
  snack: HerculixColors.accent.coral,
  pre_workout: HerculixColors.accent.neon,
  post_workout: HerculixColors.accent.sunset,
};

const MEAL_TYPE_ICONS = {
  breakfast: 'sunny' as const,
  lunch: 'restaurant' as const,
  dinner: 'moon' as const,
  snack: 'fast-food' as const,
  pre_workout: 'fitness' as const,
  post_workout: 'barbell' as const,
};

export default function DailyMealScheduler({ 
  selectedDate, 
  onMealLogged, 
  onAddMeal 
}: DailyMealSchedulerProps) {
  const { user } = useAuth();
  const [scheduledMeals, setScheduledMeals] = useState<ScheduledMeal[]>([]);
  const [loading, setLoading] = useState(true);
  const [loggingMealId, setLoggingMealId] = useState<string | null>(null);
  const [selectedMeal, setSelectedMeal] = useState<ScheduledMeal | null>(null);
  const [showMealDetail, setShowMealDetail] = useState(false);

  useEffect(() => {
    loadScheduledMeals();
  }, [selectedDate]);

  const loadScheduledMeals = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('scheduled_meals')
        .select('*')
        .eq('user_id', user.id)
        .eq('scheduled_date', selectedDate)
        .order('scheduled_time');

      if (error) throw error;
      setScheduledMeals(data || []);
    } catch (error) {
      console.error('Error loading scheduled meals:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleMealPress = (meal: ScheduledMeal) => {
    setSelectedMeal(meal);
    setShowMealDetail(true);
  };

  const handleMealLogged = () => {
    loadScheduledMeals();
    onMealLogged?.();
  };

  const formatTime = (timeString: string): string => {
    const time = new Date(`2000-01-01T${timeString}`);
    return time.toLocaleTimeString('en-US', { 
      hour: 'numeric', 
      minute: '2-digit',
      hour12: true 
    });
  };

  const getCurrentTime = (): string => {
    const now = new Date();
    return `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
  };

  const isTimeSlotPassed = (timeString: string): boolean => {
    if (selectedDate !== new Date().toISOString().split('T')[0]) {
      return false; // Not today, so time hasn't passed
    }
    const currentTime = getCurrentTime();
    return timeString < currentTime;
  };

  const getDefaultTimeSlots = () => {
    return [
      { time: '07:00:00', type: 'breakfast', name: 'Breakfast' },
      { time: '10:00:00', type: 'snack', name: 'Morning Snack' },
      { time: '12:30:00', type: 'lunch', name: 'Lunch' },
      { time: '15:30:00', type: 'snack', name: 'Afternoon Snack' },
      { time: '18:30:00', type: 'dinner', name: 'Dinner' },
      { time: '20:00:00', type: 'post_workout', name: 'Post-Workout' },
    ];
  };

  const renderMealSlot = (meal?: ScheduledMeal, timeSlot?: { time: string; type: string; name: string }) => {
    const time = meal?.scheduled_time || timeSlot?.time || '';
    const mealType = meal?.meal_type || timeSlot?.type || 'snack';
    const mealName = meal?.meal_name || `Add ${mealType}`;
    const isCompleted = meal?.is_completed || false;
    const hasPassed = new Date(`${selectedDate}T${time}`) < new Date();

    return (
      <TouchableOpacity
        key={meal?.id || timeSlot?.time}
        style={[
          styles.mealSlot,
          isCompleted && styles.completedMealSlot,
          hasPassed && !isCompleted && styles.missedMealSlot
        ]}
        onPress={() => {
          if (meal) {
            handleMealPress(meal);
          } else if (timeSlot && onAddMeal) {
            onAddMeal(timeSlot.type, timeSlot.time);
          }
        }}
        disabled={loggingMealId === meal?.id}
      >
        <LinearGradient
          colors={isCompleted 
            ? [HerculixColors.accent.emerald, HerculixColors.accent.mint]
            : [MEAL_TYPE_COLORS[mealType as keyof typeof MEAL_TYPE_COLORS], HerculixColors.opacity.white20]
          }
          style={styles.mealSlotGradient}
        >
          <View style={styles.mealSlotHeader}>
            <View style={styles.mealTimeContainer}>
              <Ionicons 
                name={MEAL_TYPE_ICONS[mealType as keyof typeof MEAL_TYPE_ICONS]} 
                size={20} 
                color={HerculixColors.light.snow} 
              />
              <Text style={styles.mealTime}>{formatTime(time)}</Text>
            </View>
            {loggingMealId === meal?.id ? (
              <ActivityIndicator size="small" color={HerculixColors.light.snow} />
            ) : (
              <Ionicons 
                name={isCompleted ? 'checkmark-circle' : meal ? 'information-circle' : 'add-circle-outline'} 
                size={24} 
                color={HerculixColors.light.snow} 
              />
            )}
          </View>

          <Text style={styles.mealName}>{mealName}</Text>
          
          {meal && (
            <View style={styles.mealMacros}>
              <Text style={styles.macroText}>{meal.calories} cal</Text>
              <Text style={styles.macroText}>P:{meal.protein}g C:{meal.carbs}g F:{meal.fat}g</Text>
            </View>
          )}

          {!meal && timeSlot && (
            <Text style={styles.emptySlotText}>Tap to add meal</Text>
          )}

          {hasPassed && !isCompleted && meal && (
            <View style={styles.missedIndicator}>
              <Ionicons name="time" size={12} color={HerculixColors.accent.amber} />
              <Text style={styles.missedText}>Missed</Text>
            </View>
          )}
        </LinearGradient>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator color={HerculixColors.primary.ocean} />
        <Text style={styles.loadingText}>Loading meal schedule...</Text>
      </View>
    );
  }

  // Merge scheduled meals with default time slots
  const defaultSlots = getDefaultTimeSlots();
  const allSlots = defaultSlots.map(slot => {
    const scheduledMeal = scheduledMeals.find(meal => 
      Math.abs(new Date(`2000-01-01T${meal.scheduled_time}`).getTime() - 
               new Date(`2000-01-01T${slot.time}`).getTime()) < 30 * 60 * 1000 // Within 30 minutes
    );
    return { slot, meal: scheduledMeal };
  });

  // Add any scheduled meals that don't fit default slots
  scheduledMeals.forEach(meal => {
    const isInDefaultSlot = allSlots.some(({ meal: slotMeal }) => slotMeal?.id === meal.id);
    if (!isInDefaultSlot) {
      allSlots.push({ slot: undefined, meal });
    }
  });

  // Sort by time
  allSlots.sort((a, b) => {
    const timeA = a.meal?.scheduled_time || a.slot?.time || '';
    const timeB = b.meal?.scheduled_time || b.slot?.time || '';
    return timeA.localeCompare(timeB);
  });

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Today's Meal Schedule</Text>
        <Text style={styles.dateText}>
          {new Date(selectedDate).toLocaleDateString('en-US', { 
            weekday: 'long',
            month: 'short',
            day: 'numeric'
          })}
        </Text>
      </View>

      <ScrollView style={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        {allSlots.map(({ slot, meal }, index) => (
          <View key={index}>
            {renderMealSlot(meal, slot)}
          </View>
        ))}
        
        {scheduledMeals.length === 0 && (
          <View style={styles.emptyState}>
            <Ionicons name="calendar-outline" size={48} color={HerculixColors.secondary.silver} />
            <Text style={styles.emptyText}>No meals scheduled</Text>
            <Text style={styles.emptySubtext}>Create a meal plan to get started</Text>
          </View>
        )}
      </ScrollView>

      {selectedMeal && (
        <MealDetailModal
          visible={showMealDetail}
          onClose={() => {
            setShowMealDetail(false);
            setSelectedMeal(null);
          }}
          meal={selectedMeal}
          onMealLogged={handleMealLogged}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
    fontFamily: 'monospace',
  },
  dateText: {
    fontSize: 14,
    color: HerculixColors.secondary.silver,
    fontFamily: 'monospace',
    marginTop: 4,
  },
  scrollContainer: {
    flex: 1,
  },
  mealSlot: {
    marginBottom: 12,
    borderRadius: 16,
    overflow: 'hidden',
  },
  completedMealSlot: {
    opacity: 0.8,
  },
  missedMealSlot: {
    borderWidth: 1,
    borderColor: HerculixColors.accent.amber,
  },
  mealSlotGradient: {
    padding: 16,
    minHeight: 80,
  },
  mealSlotHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  mealTimeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  mealTime: {
    fontSize: 16,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
    fontFamily: 'monospace',
    marginLeft: 8,
  },
  mealName: {
    fontSize: 16,
    fontWeight: '600',
    color: HerculixColors.light.snow,
    fontFamily: 'monospace',
    marginBottom: 4,
  },
  mealMacros: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  macroText: {
    fontSize: 12,
    color: HerculixColors.light.snow,
    fontFamily: 'monospace',
    opacity: 0.9,
  },
  emptySlotText: {
    fontSize: 14,
    color: HerculixColors.light.snow,
    fontFamily: 'monospace',
    opacity: 0.7,
    fontStyle: 'italic',
  },
  missedIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  missedText: {
    fontSize: 10,
    color: HerculixColors.accent.amber,
    fontFamily: 'monospace',
    marginLeft: 4,
    fontWeight: '600',
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 14,
    color: HerculixColors.secondary.silver,
    fontFamily: 'monospace',
    marginTop: 8,
  },
  emptyState: {
    backgroundColor: HerculixColors.opacity.white10,
    borderRadius: 16,
    padding: 40,
    alignItems: 'center',
    marginTop: 20,
    borderWidth: 1,
    borderColor: HerculixColors.opacity.ocean20,
  },
  emptyText: {
    fontSize: 16,
    color: HerculixColors.light.snow,
    marginTop: 16,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  emptySubtext: {
    fontSize: 12,
    color: HerculixColors.secondary.silver,
    marginTop: 4,
    textAlign: 'center',
    fontFamily: 'monospace',
  },
}); 