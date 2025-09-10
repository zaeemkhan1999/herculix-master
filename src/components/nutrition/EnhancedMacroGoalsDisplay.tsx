import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../config/supabase';
import { HerculixColors } from '../../theme/colors';

interface MacroGoals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number;
  sodium?: number;
}

interface DailyNutrition {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number;
  sodium?: number;
}

interface EnhancedMacroGoalsDisplayProps {
  selectedDate: string;
  onGoalsUpdated?: () => void;
}

export default function EnhancedMacroGoalsDisplay({ 
  selectedDate, 
  onGoalsUpdated 
}: EnhancedMacroGoalsDisplayProps) {
  const { user } = useAuth();
  const [macroGoals, setMacroGoals] = useState<MacroGoals>({
    calories: 2000,
    protein: 150,
    carbs: 250,
    fat: 67,
  });
  const [dailyNutrition, setDailyNutrition] = useState<DailyNutrition>({
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
  });
  const [weeklyProgress, setWeeklyProgress] = useState<DailyNutrition[]>([]);
  const [loading, setLoading] = useState(false);
  const [showWeeklyView, setShowWeeklyView] = useState(false);

  useEffect(() => {
    loadMacroGoals();
    loadDailyNutrition();
    loadWeeklyProgress();
  }, [selectedDate]);

  const loadMacroGoals = async () => {
    if (!user) return;

    try {
      const { data: goals, error } = await supabase
        .from('nutrition_goals')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle(); // Handle users without nutrition goals

      if (goals) {
        setMacroGoals({
          calories: goals.calories_goal,
          protein: goals.protein_goal,
          carbs: goals.carbs_goal,
          fat: goals.fat_goal,
          fiber: goals.fiber_goal,
          sodium: goals.sodium_goal,
        });
      }
    } catch (error) {
      console.error('Error loading macro goals:', error);
    }
  };

  const loadDailyNutrition = async () => {
    if (!user) return;

    setLoading(true);
    try {
      const { data: logs, error } = await supabase
        .from('food_log')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', selectedDate);

      if (logs) {
        const totals = logs.reduce((acc, log) => ({
          calories: acc.calories + (log.calories || 0),
          protein: acc.protein + (log.protein || 0),
          carbs: acc.carbs + (log.carbs || 0),
          fat: acc.fat + (log.fat || 0),
          fiber: acc.fiber + (log.fiber || 0),
          sodium: acc.sodium + (log.sodium || 0),
        }), {
          calories: 0,
          protein: 0,
          carbs: 0,
          fat: 0,
          fiber: 0,
          sodium: 0,
        });

        setDailyNutrition(totals);
      }
    } catch (error) {
      console.error('Error loading daily nutrition:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadWeeklyProgress = async () => {
    if (!user) return;

    try {
      // Get the last 7 days including selected date
      const endDate = new Date(selectedDate);
      const startDate = new Date(endDate);
      startDate.setDate(startDate.getDate() - 6);

      const { data: logs, error } = await supabase
        .from('food_log')
        .select('*')
        .eq('user_id', user.id)
        .gte('date', startDate.toISOString().split('T')[0])
        .lte('date', endDate.toISOString().split('T')[0])
        .order('date', { ascending: true });

      if (logs) {
        // Group by date and calculate daily totals
        const dailyTotals: { [key: string]: DailyNutrition } = {};
        
        logs.forEach(log => {
          if (!dailyTotals[log.date]) {
            dailyTotals[log.date] = {
              calories: 0,
              protein: 0,
              carbs: 0,
              fat: 0,
              fiber: 0,
              sodium: 0,
            };
          }
          
          const day = dailyTotals[log.date];
          day.calories += log.calories || 0;
          day.protein += log.protein || 0;
          day.carbs += log.carbs || 0;
          day.fat += log.fat || 0;
          day.fiber += log.fiber || 0;
          day.sodium += log.sodium || 0;
        });

        setWeeklyProgress(Object.values(dailyTotals));
      }
    } catch (error) {
      console.error('Error loading weekly progress:', error);
    }
  };

  const getProgressPercentage = (current: number, goal: number) => {
    if (goal === 0) return 0;
    return Math.min((current / goal) * 100, 100);
  };

  const getProgressColor = (percentage: number) => {
    if (percentage >= 90) return HerculixColors.primary.ocean;
    if (percentage >= 70) return HerculixColors.accent.coral;
    if (percentage >= 50) return '#FFB800'; // Yellow
    return HerculixColors.secondary.silver;
  };

  const formatNumber = (num: number, decimals: number = 0) => {
    return Number(num).toFixed(decimals);
  };

  const renderMacroCard = (
    title: string,
    current: number,
    goal: number,
    unit: string,
    icon: string,
    color: string
  ) => {
    const percentage = getProgressPercentage(current, goal);
    const progressColor = getProgressColor(percentage);
    const remaining = Math.max(goal - current, 0);

    return (
      <View style={styles.macroCard}>
        <View style={styles.macroHeader}>
          <View style={styles.macroTitleRow}>
            <Ionicons name={icon as any} size={20} color={color} />
            <Text style={styles.macroTitle}>{title}</Text>
          </View>
          <Text style={[styles.macroPercentage, { color: progressColor }]}>
            {formatNumber(percentage)}%
          </Text>
        </View>

        <View style={styles.macroProgress}>
          <View style={styles.progressBar}>
            <View 
              style={[
                styles.progressFill, 
                { 
                  width: `${percentage}%`,
                  backgroundColor: progressColor 
                }
              ]} 
            />
          </View>
        </View>

        <View style={styles.macroValues}>
          <Text style={[styles.macroValue, { color: progressColor }]}>
            {formatNumber(current, title === 'Calories' ? 0 : 1)}{unit}
          </Text>
          <Text style={styles.macroGoal}>
            / {formatNumber(goal, title === 'Calories' ? 0 : 1)}{unit}
          </Text>
        </View>

        {remaining > 0 && (
          <Text style={styles.remainingText}>
            {formatNumber(remaining, title === 'Calories' ? 0 : 1)}{unit} remaining
          </Text>
        )}
      </View>
    );
  };

  const renderWeeklyTrend = () => {
    const avgCalories = weeklyProgress.length > 0 
      ? weeklyProgress.reduce((sum, day) => sum + day.calories, 0) / weeklyProgress.length 
      : 0;
    
    const goalAchievedDays = weeklyProgress.filter(day => 
      getProgressPercentage(day.calories, macroGoals.calories) >= 90
    ).length;

    return (
      <View style={styles.weeklyTrendContainer}>
        <Text style={styles.sectionTitle}>7-Day Overview</Text>
        
        <View style={styles.trendStats}>
          <View style={styles.trendStatCard}>
            <Text style={styles.trendStatValue}>{Math.round(avgCalories)}</Text>
            <Text style={styles.trendStatLabel}>Avg Calories</Text>
          </View>
          
          <View style={styles.trendStatCard}>
            <Text style={styles.trendStatValue}>{goalAchievedDays}/7</Text>
            <Text style={styles.trendStatLabel}>Goals Met</Text>
          </View>
          
          <View style={styles.trendStatCard}>
            <Text style={styles.trendStatValue}>
              {Math.round((goalAchievedDays / 7) * 100)}%
            </Text>
            <Text style={styles.trendStatLabel}>Success Rate</Text>
          </View>
        </View>

        <View style={styles.weeklyBars}>
          {weeklyProgress.map((day, index) => {
            const caloriePercentage = getProgressPercentage(day.calories, macroGoals.calories);
            const proteinPercentage = getProgressPercentage(day.protein, macroGoals.protein);
            
            return (
              <View key={index} style={styles.dayBar}>
                <View style={styles.barContainer}>
                  <View 
                    style={[
                      styles.calorieBar, 
                      { 
                        height: `${Math.min(caloriePercentage, 100)}%`,
                        backgroundColor: getProgressColor(caloriePercentage)
                      }
                    ]} 
                  />
                  <View 
                    style={[
                      styles.proteinBar, 
                      { 
                        height: `${Math.min(proteinPercentage, 100)}%`,
                        backgroundColor: HerculixColors.primary.ocean
                      }
                    ]} 
                  />
                </View>
                <Text style={styles.dayLabel}>
                  {['S', 'M', 'T', 'W', 'T', 'F', 'S'][index]}
                </Text>
              </View>
            );
          })}
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={HerculixColors.primary.ocean} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* View Toggle */}
      <View style={styles.viewToggle}>
        <TouchableOpacity
          style={[styles.toggleButton, !showWeeklyView && styles.activeToggle]}
          onPress={() => setShowWeeklyView(false)}
        >
          <Text style={[styles.toggleText, !showWeeklyView && styles.activeToggleText]}>
            Today
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.toggleButton, showWeeklyView && styles.activeToggle]}
          onPress={() => setShowWeeklyView(true)}
        >
          <Text style={[styles.toggleText, showWeeklyView && styles.activeToggleText]}>
            Weekly
          </Text>
        </TouchableOpacity>
      </View>

      {showWeeklyView ? (
        renderWeeklyTrend()
      ) : (
        <>
          {/* Calorie Progress */}
          <View style={styles.calorieSection}>
            {renderMacroCard(
              'Calories',
              dailyNutrition.calories,
              macroGoals.calories,
              '',
              'flame',
              HerculixColors.accent.coral
            )}
          </View>

          {/* Macro Breakdown */}
          <View style={styles.macroGrid}>
            {renderMacroCard(
              'Protein',
              dailyNutrition.protein,
              macroGoals.protein,
              'g',
              'fitness',
              HerculixColors.primary.ocean
            )}
            {renderMacroCard(
              'Carbs',
              dailyNutrition.carbs,
              macroGoals.carbs,
              'g',
              'leaf',
              '#FFB800'
            )}
            {renderMacroCard(
              'Fat',
              dailyNutrition.fat,
              macroGoals.fat,
              'g',
              'water',
              HerculixColors.secondary.silver
            )}
            {macroGoals.fiber && renderMacroCard(
              'Fiber',
              dailyNutrition.fiber || 0,
              macroGoals.fiber,
              'g',
              'leaf-outline',
              '#4CAF50'
            )}
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  viewToggle: {
    flexDirection: 'row',
    backgroundColor: HerculixColors.dark.charcoal,
    borderRadius: 12,
    padding: 4,
    marginBottom: 20,
  },
  toggleButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 8,
  },
  activeToggle: {
    backgroundColor: HerculixColors.primary.ocean,
  },
  toggleText: {
    fontSize: 16,
    fontWeight: '600',
    color: HerculixColors.secondary.silver,
    fontFamily: 'monospace',
  },
  activeToggleText: {
    color: HerculixColors.light.snow,
  },
  calorieSection: {
    marginBottom: 20,
  },
  macroGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  macroCard: {
    width: '48%',
    backgroundColor: HerculixColors.dark.charcoal,
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    shadowColor: HerculixColors.primary.ocean,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 6,
    borderWidth: 1,
    borderColor: HerculixColors.opacity.white05,
  },
  macroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  macroTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  macroTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: HerculixColors.light.snow,
    marginLeft: 8,
    fontFamily: 'monospace',
  },
  macroPercentage: {
    fontSize: 14,
    fontWeight: '800',
    fontFamily: 'monospace',
  },
  macroProgress: {
    marginBottom: 12,
  },
  progressBar: {
    height: 6,
    backgroundColor: HerculixColors.opacity.white15,
    borderRadius: 8,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 8,
    shadowColor: 'rgba(0, 0, 0, 0.2)',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 1,
    shadowRadius: 2,
  },
  macroValues: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 4,
  },
  macroValue: {
    fontSize: 20,
    fontWeight: '800',
    fontFamily: 'monospace',
    letterSpacing: 0.5,
  },
  macroGoal: {
    fontSize: 16,
    color: HerculixColors.secondary.silver,
    fontFamily: 'monospace',
    marginLeft: 4,
  },
  remainingText: {
    fontSize: 12,
    color: HerculixColors.secondary.silver,
    fontFamily: 'monospace',
    opacity: 0.8,
  },
  weeklyTrendContainer: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: HerculixColors.light.snow,
    marginBottom: 20,
    fontFamily: 'monospace',
    letterSpacing: 0.5,
  },
  trendStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  trendStatCard: {
    backgroundColor: HerculixColors.dark.charcoal,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    flex: 1,
    marginHorizontal: 4,
  },
  trendStatValue: {
    fontSize: 24,
    fontWeight: '800',
    color: HerculixColors.light.snow,
    fontFamily: 'monospace',
  },
  trendStatLabel: {
    fontSize: 12,
    color: HerculixColors.secondary.silver,
    marginTop: 4,
    fontFamily: 'monospace',
    textAlign: 'center',
  },
  weeklyBars: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 120,
    backgroundColor: HerculixColors.dark.charcoal,
    borderRadius: 16,
    padding: 16,
  },
  dayBar: {
    alignItems: 'center',
    flex: 1,
  },
  barContainer: {
    height: 80,
    width: 20,
    backgroundColor: HerculixColors.opacity.white10,
    borderRadius: 10,
    marginBottom: 8,
    position: 'relative',
    justifyContent: 'flex-end',
  },
  calorieBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    width: '60%',
    borderRadius: 6,
  },
  proteinBar: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: '35%',
    borderRadius: 6,
  },
  dayLabel: {
    fontSize: 12,
    color: HerculixColors.secondary.silver,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
}); 