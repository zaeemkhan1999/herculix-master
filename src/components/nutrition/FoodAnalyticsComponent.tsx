import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../config/supabase';
import { HerculixColors } from '../../theme/colors';

interface FoodInsight {
  food_name: string;
  count: number;
  totalCalories: number;
  avgCalories: number;
  lastLogged: string;
}

interface NutritionTrend {
  date: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  mealCount: number;
}

interface FoodAnalyticsComponentProps {
  selectedDate: string;
  onInsightSelect?: (insight: string) => void;
}

export default function FoodAnalyticsComponent({ 
  selectedDate,
  onInsightSelect 
}: FoodAnalyticsComponentProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [topFoods, setTopFoods] = useState<FoodInsight[]>([]);
  const [weeklyTrends, setWeeklyTrends] = useState<NutritionTrend[]>([]);
  const [mealPatterns, setMealPatterns] = useState<{ [key: string]: number }>({});
  const [nutritionScore, setNutritionScore] = useState(0);
  const [recommendations, setRecommendations] = useState<string[]>([]);

  useEffect(() => {
    loadAnalytics();
  }, [selectedDate]);

  const loadAnalytics = async () => {
    if (!user) return;

    setLoading(true);
    try {
      await Promise.all([
        loadTopFoods(),
        loadWeeklyTrends(),
        loadMealPatterns(),
        generateRecommendations(),
      ]);
    } catch (error) {
      console.error('Error loading analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadTopFoods = async () => {
    try {
      // Get food logs from the last 30 days
      const endDate = new Date(selectedDate);
      const startDate = new Date(endDate);
      startDate.setDate(startDate.getDate() - 30);

      const { data: logs, error } = await supabase
        .from('food_log')
        .select('food_name, calories, logged_at')
        .eq('user_id', user!.id)
        .gte('date', startDate.toISOString().split('T')[0])
        .lte('date', endDate.toISOString().split('T')[0]);

      if (error) throw error;

      // Group by food name and calculate insights
      const foodGroups: { [key: string]: FoodInsight } = {};
      
      logs?.forEach(log => {
        const foodName = log.food_name;
        if (!foodGroups[foodName]) {
          foodGroups[foodName] = {
            food_name: foodName,
            count: 0,
            totalCalories: 0,
            avgCalories: 0,
            lastLogged: log.logged_at,
          };
        }
        
        foodGroups[foodName].count += 1;
        foodGroups[foodName].totalCalories += log.calories || 0;
        
        // Update last logged if this is more recent
        if (new Date(log.logged_at) > new Date(foodGroups[foodName].lastLogged)) {
          foodGroups[foodName].lastLogged = log.logged_at;
        }
      });

      // Calculate average calories and sort by frequency
      const insights = Object.values(foodGroups)
        .map(food => ({
          ...food,
          avgCalories: food.totalCalories / food.count,
        }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);

      setTopFoods(insights);
    } catch (error) {
      console.error('Error loading top foods:', error);
    }
  };

  const loadWeeklyTrends = async () => {
    try {
      // Get the last 7 days
      const endDate = new Date(selectedDate);
      const startDate = new Date(endDate);
      startDate.setDate(startDate.getDate() - 6);

      const { data: logs, error } = await supabase
        .from('food_log')
        .select('*')
        .eq('user_id', user!.id)
        .gte('date', startDate.toISOString().split('T')[0])
        .lte('date', endDate.toISOString().split('T')[0])
        .order('date', { ascending: true });

      if (error) throw error;

      // Group by date
      const dailyTotals: { [key: string]: NutritionTrend } = {};
      
      logs?.forEach(log => {
        if (!dailyTotals[log.date]) {
          dailyTotals[log.date] = {
            date: log.date,
            calories: 0,
            protein: 0,
            carbs: 0,
            fat: 0,
            mealCount: 0,
          };
        }
        
        const day = dailyTotals[log.date];
        day.calories += log.calories || 0;
        day.protein += log.protein || 0;
        day.carbs += log.carbs || 0;
        day.fat += log.fat || 0;
        day.mealCount += 1;
      });

      setWeeklyTrends(Object.values(dailyTotals));
    } catch (error) {
      console.error('Error loading weekly trends:', error);
    }
  };

  const loadMealPatterns = async () => {
    try {
      // Get meal type distribution for the last 14 days
      const endDate = new Date(selectedDate);
      const startDate = new Date(endDate);
      startDate.setDate(startDate.getDate() - 14);

      const { data: logs, error } = await supabase
        .from('food_log')
        .select('meal_type')
        .eq('user_id', user!.id)
        .gte('date', startDate.toISOString().split('T')[0])
        .lte('date', endDate.toISOString().split('T')[0]);

      if (error) throw error;

      const patterns: { [key: string]: number } = {};
      logs?.forEach(log => {
        patterns[log.meal_type] = (patterns[log.meal_type] || 0) + 1;
      });

      setMealPatterns(patterns);
    } catch (error) {
      console.error('Error loading meal patterns:', error);
    }
  };

  const generateRecommendations = async () => {
    try {
      // Get user's goals
      const { data: goals, error: goalsError } = await supabase
        .from('nutrition_goals')
        .select('*')
        .eq('user_id', user!.id)
        .maybeSingle(); // Handle users without nutrition goals

      if (goalsError) throw goalsError;
      
      // If user hasn't set goals yet, skip recommendations
      if (!goals) {
        console.log('No nutrition goals set for user, skipping recommendations');
        return;
      }

      // Get recent nutrition data
      const endDate = new Date(selectedDate);
      const startDate = new Date(endDate);
      startDate.setDate(startDate.getDate() - 7);

      const { data: logs, error: logsError } = await supabase
        .from('food_log')
        .select('*')
        .eq('user_id', user!.id)
        .gte('date', startDate.toISOString().split('T')[0])
        .lte('date', endDate.toISOString().split('T')[0]);

      if (logsError) throw logsError;

      // Analyze patterns and generate recommendations
      const recs: string[] = [];
      
      // Declare variables at function scope
      let avgDailyCalories = 0;
      let avgDailyProtein = 0;
      let mealTypeCounts: { [key: string]: number } = {};
      
      if (logs && logs.length > 0) {
        avgDailyCalories = logs.reduce((sum, log) => sum + (log.calories || 0), 0) / 7;
        avgDailyProtein = logs.reduce((sum, log) => sum + (log.protein || 0), 0) / 7;
        
        // Calorie recommendations
        if (avgDailyCalories < goals.calories_goal * 0.8) {
          recs.push('Consider adding more calorie-dense foods like nuts, avocado, or olive oil');
        } else if (avgDailyCalories > goals.calories_goal * 1.2) {
          recs.push('Try focusing on lower-calorie, nutrient-dense foods like vegetables and lean proteins');
        }
        
        // Protein recommendations
        if (avgDailyProtein < goals.protein_goal * 0.8) {
          recs.push('Increase protein intake with foods like chicken, fish, eggs, or protein powder');
        }
        
        // Meal timing recommendations
        mealTypeCounts = logs.reduce((acc, log) => {
          acc[log.meal_type] = (acc[log.meal_type] || 0) + 1;
          return acc;
        }, {} as { [key: string]: number });
        
        if ((mealTypeCounts.breakfast || 0) < 3) {
          recs.push('Try to eat breakfast more consistently for better energy throughout the day');
        }
        
        if ((mealTypeCounts.snack || 0) > 14) {
          recs.push('Consider consolidating snacks into larger, more balanced meals');
        }
      }
      
      // Add variety recommendations based on top foods
      if (topFoods.length > 0 && topFoods[0].count > 10) {
        recs.push(`You eat ${topFoods[0].food_name} frequently. Try adding variety with similar nutritious foods`);
      }
      
      setRecommendations(recs.slice(0, 3)); // Limit to 3 recommendations
      
      // Calculate nutrition score (simplified)
      let score = 80; // Base score
      if (logs && logs.length > 5) score += 10; // Consistency bonus
      if (avgDailyProtein >= goals.protein_goal * 0.9) score += 5; // Protein goal bonus
      if ((mealTypeCounts.breakfast || 0) >= 5) score += 5; // Breakfast consistency bonus
      
      setNutritionScore(Math.min(score, 100));
      
    } catch (error) {
      console.error('Error generating recommendations:', error);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  };

  const formatTimeSince = (dateString: string) => {
    const days = Math.floor((new Date().getTime() - new Date(dateString).getTime()) / (1000 * 60 * 60 * 24));
    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    return `${days} days ago`;
  };

  const renderNutritionScore = () => (
    <View style={styles.scoreCard}>
      <View style={styles.scoreHeader}>
        <Ionicons name="trophy" size={24} color={HerculixColors.primary.ocean} />
        <Text style={styles.scoreTitle}>Nutrition Score</Text>
      </View>
      <View style={styles.scoreDisplay}>
        <Text style={styles.scoreValue}>{nutritionScore}</Text>
        <Text style={styles.scoreMax}>/100</Text>
      </View>
      <View style={styles.scoreBar}>
        <View 
          style={[
            styles.scoreProgress, 
            { 
              width: `${nutritionScore}%`,
              backgroundColor: nutritionScore >= 80 
                ? HerculixColors.primary.ocean 
                : nutritionScore >= 60 
                ? '#FFB800' 
                : HerculixColors.accent.coral 
            }
          ]} 
        />
      </View>
      <Text style={styles.scoreDescription}>
        {nutritionScore >= 80 
          ? 'Excellent nutrition habits!' 
          : nutritionScore >= 60 
          ? 'Good progress, keep it up!' 
          : 'Room for improvement'}
      </Text>
    </View>
  );

  const renderTopFoods = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Most Logged Foods (30 days)</Text>
      {topFoods.slice(0, 5).map((food, index) => (
        <View key={food.food_name} style={styles.foodItem}>
          <View style={styles.foodRank}>
            <Text style={styles.rankNumber}>{index + 1}</Text>
          </View>
          <View style={styles.foodDetails}>
            <Text style={styles.foodName}>{food.food_name}</Text>
            <Text style={styles.foodStats}>
              {food.count} times • {Math.round(food.avgCalories)} avg cal
            </Text>
            <Text style={styles.foodLastLogged}>
              Last: {formatTimeSince(food.lastLogged)}
            </Text>
          </View>
          <View style={styles.foodCalories}>
            <Text style={styles.totalCalories}>
              {Math.round(food.totalCalories)}
            </Text>
            <Text style={styles.caloriesLabel}>cal total</Text>
          </View>
        </View>
      ))}
    </View>
  );

  const renderMealPatterns = () => {
    const total = Object.values(mealPatterns).reduce((sum, count) => sum + count, 0);
    
    return (
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Meal Patterns (14 days)</Text>
        <View style={styles.patternGrid}>
          {Object.entries(mealPatterns).map(([mealType, count]) => {
            const percentage = total > 0 ? (count / total) * 100 : 0;
            return (
              <View key={mealType} style={styles.patternCard}>
                <Ionicons 
                  name={getMealIcon(mealType)} 
                  size={20} 
                  color={HerculixColors.primary.ocean} 
                />
                <Text style={styles.patternType}>{mealType}</Text>
                <Text style={styles.patternCount}>{count}</Text>
                <Text style={styles.patternPercentage}>{Math.round(percentage)}%</Text>
              </View>
            );
          })}
        </View>
      </View>
    );
  };

  const renderRecommendations = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Recommendations</Text>
      {recommendations.length === 0 ? (
        <Text style={styles.noRecommendations}>
          Keep logging your food to get personalized recommendations!
        </Text>
      ) : (
        recommendations.map((rec, index) => (
          <View key={index} style={styles.recommendationCard}>
            <Ionicons name="bulb" size={16} color={HerculixColors.accent.coral} />
            <Text style={styles.recommendationText}>{rec}</Text>
          </View>
        ))
      )}
    </View>
  );

  const getMealIcon = (mealType: string): string => {
    const icons: { [key: string]: string } = {
      breakfast: 'sunny',
      lunch: 'partly-sunny',
      dinner: 'moon',
      snack: 'nutrition',
    };
    return icons[mealType] || 'restaurant';
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={HerculixColors.primary.ocean} />
        <Text style={styles.loadingText}>Analyzing your nutrition data...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {renderNutritionScore()}
      {renderTopFoods()}
      {renderMealPatterns()}
      {renderRecommendations()}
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
    paddingVertical: 60,
  },
  loadingText: {
    fontSize: 16,
    color: HerculixColors.secondary.silver,
    marginTop: 16,
    fontFamily: 'monospace',
  },
  scoreCard: {
    backgroundColor: HerculixColors.dark.charcoal,
    borderRadius: 20,
    padding: 24,
    marginBottom: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: HerculixColors.opacity.white05,
  },
  scoreHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  scoreTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: HerculixColors.light.snow,
    marginLeft: 8,
    fontFamily: 'monospace',
  },
  scoreDisplay: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 16,
  },
  scoreValue: {
    fontSize: 48,
    fontWeight: '800',
    color: HerculixColors.primary.ocean,
    fontFamily: 'monospace',
  },
  scoreMax: {
    fontSize: 24,
    color: HerculixColors.secondary.silver,
    fontFamily: 'monospace',
  },
  scoreBar: {
    width: '100%',
    height: 8,
    backgroundColor: HerculixColors.opacity.white15,
    borderRadius: 4,
    marginBottom: 12,
  },
  scoreProgress: {
    height: '100%',
    borderRadius: 4,
  },
  scoreDescription: {
    fontSize: 16,
    color: HerculixColors.secondary.silver,
    fontFamily: 'monospace',
    textAlign: 'center',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: HerculixColors.light.snow,
    marginBottom: 16,
    fontFamily: 'monospace',
    letterSpacing: 0.5,
  },
  foodItem: {
    flexDirection: 'row',
    backgroundColor: HerculixColors.dark.charcoal,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    alignItems: 'center',
  },
  foodRank: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: HerculixColors.primary.ocean,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  rankNumber: {
    fontSize: 16,
    fontWeight: '800',
    color: HerculixColors.light.snow,
    fontFamily: 'monospace',
  },
  foodDetails: {
    flex: 1,
  },
  foodName: {
    fontSize: 16,
    fontWeight: '700',
    color: HerculixColors.light.snow,
    marginBottom: 4,
    fontFamily: 'monospace',
  },
  foodStats: {
    fontSize: 14,
    color: HerculixColors.secondary.silver,
    marginBottom: 2,
    fontFamily: 'monospace',
  },
  foodLastLogged: {
    fontSize: 12,
    color: HerculixColors.secondary.silver,
    fontFamily: 'monospace',
    opacity: 0.8,
  },
  foodCalories: {
    alignItems: 'flex-end',
  },
  totalCalories: {
    fontSize: 18,
    fontWeight: '800',
    color: HerculixColors.accent.coral,
    fontFamily: 'monospace',
  },
  caloriesLabel: {
    fontSize: 12,
    color: HerculixColors.secondary.silver,
    fontFamily: 'monospace',
  },
  patternGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  patternCard: {
    width: '48%',
    backgroundColor: HerculixColors.dark.charcoal,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    alignItems: 'center',
  },
  patternType: {
    fontSize: 14,
    fontWeight: '600',
    color: HerculixColors.light.snow,
    marginTop: 8,
    textTransform: 'capitalize',
    fontFamily: 'monospace',
  },
  patternCount: {
    fontSize: 24,
    fontWeight: '800',
    color: HerculixColors.primary.ocean,
    marginTop: 4,
    fontFamily: 'monospace',
  },
  patternPercentage: {
    fontSize: 12,
    color: HerculixColors.secondary.silver,
    fontFamily: 'monospace',
  },
  recommendationCard: {
    flexDirection: 'row',
    backgroundColor: HerculixColors.dark.charcoal,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    alignItems: 'flex-start',
  },
  recommendationText: {
    fontSize: 14,
    color: HerculixColors.light.snow,
    marginLeft: 12,
    flex: 1,
    lineHeight: 20,
    fontFamily: 'monospace',
  },
  noRecommendations: {
    fontSize: 16,
    color: HerculixColors.secondary.silver,
    fontStyle: 'italic',
    textAlign: 'center',
    paddingVertical: 20,
    fontFamily: 'monospace',
  },
}); 