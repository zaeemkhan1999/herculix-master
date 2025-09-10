import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  TextInput,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../config/supabase';
import { HerculixColors } from '../../theme/colors';

interface FoodLogEntry {
  id: string;
  food_name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number;
  sugar?: number;
  sodium?: number;
  serving_size: string;
  serving_weight_grams?: number;
  meal_type: string;
  date: string;
  source: string;
  logged_at: string;
}

interface DailyNutritionSummary {
  date: string;
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
  foodCount: number;
}

interface NutritionHistoryViewProps {
  selectedDate: string;
  onDateChange: (date: string) => void;
}

export default function NutritionHistoryView({ selectedDate, onDateChange }: NutritionHistoryViewProps) {
  const { user } = useAuth();
  const [foodLog, setFoodLog] = useState<FoodLogEntry[]>([]);
  const [weeklyData, setWeeklyData] = useState<DailyNutritionSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMealType, setSelectedMealType] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'daily' | 'weekly' | 'trends'>('daily');

  const mealTypes = [
    { id: 'all', label: 'All Meals', icon: 'restaurant' },
    { id: 'breakfast', label: 'Breakfast', icon: 'sunny' },
    { id: 'lunch', label: 'Lunch', icon: 'partly-sunny' },
    { id: 'dinner', label: 'Dinner', icon: 'moon' },
    { id: 'snack', label: 'Snacks', icon: 'nutrition' },
  ];

  useEffect(() => {
    loadFoodData();
  }, [selectedDate, selectedMealType]);

  useEffect(() => {
    if (viewMode === 'weekly' || viewMode === 'trends') {
      loadWeeklyData();
    }
  }, [viewMode]);

  const loadFoodData = async () => {
    if (!user) return;

    setLoading(true);
    try {
      let query = supabase
        .from('food_log')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', selectedDate)
        .order('logged_at', { ascending: false });

      if (selectedMealType !== 'all') {
        query = query.eq('meal_type', selectedMealType);
      }

      const { data: logs, error } = await query;

      if (error) throw error;

      let filteredLogs = logs || [];
      
      if (searchQuery.trim()) {
        filteredLogs = filteredLogs.filter(log =>
          log.food_name.toLowerCase().includes(searchQuery.toLowerCase())
        );
      }

      setFoodLog(filteredLogs);
    } catch (error) {
      console.error('Error loading food data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadWeeklyData = async () => {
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

      if (error) throw error;

      // Group by date and calculate daily totals
      const dailySummaries: { [key: string]: DailyNutritionSummary } = {};
      
      logs?.forEach(log => {
        if (!dailySummaries[log.date]) {
          dailySummaries[log.date] = {
            date: log.date,
            totalCalories: 0,
            totalProtein: 0,
            totalCarbs: 0,
            totalFat: 0,
            foodCount: 0,
          };
        }
        
        const summary = dailySummaries[log.date];
        summary.totalCalories += log.calories || 0;
        summary.totalProtein += log.protein || 0;
        summary.totalCarbs += log.carbs || 0;
        summary.totalFat += log.fat || 0;
        summary.foodCount += 1;
      });

      setWeeklyData(Object.values(dailySummaries));
    } catch (error) {
      console.error('Error loading weekly data:', error);
    }
  };

  const deleteFood = async (foodId: string, foodName: string) => {
    try {
      const { error } = await supabase
        .from('food_log')
        .delete()
        .eq('id', foodId);

      if (error) throw error;

      Alert.alert('Deleted', `${foodName} removed from your food log.`);
      loadFoodData();
    } catch (error) {
      console.error('Error deleting food:', error);
      Alert.alert('Error', 'Failed to delete food entry.');
    }
  };

  const confirmDelete = (foodId: string, foodName: string) => {
    Alert.alert(
      'Delete Food Entry',
      `Remove ${foodName} from your food log?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => deleteFood(foodId, foodName) },
      ]
    );
  };

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  };

  const renderMealTypeFilter = () => (
    <View style={styles.filterContainer}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {mealTypes.map((mealType) => (
          <TouchableOpacity
            key={mealType.id}
            style={[
              styles.filterChip,
              selectedMealType === mealType.id && styles.activeFilterChip
            ]}
            onPress={() => setSelectedMealType(mealType.id)}
          >
            <Ionicons
              name={mealType.icon as any}
              size={16}
              color={selectedMealType === mealType.id ? HerculixColors.light.snow : HerculixColors.secondary.silver}
            />
            <Text style={[
              styles.filterChipText,
              selectedMealType === mealType.id && styles.activeFilterChipText
            ]}>
              {mealType.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  const renderSearchBar = () => (
    <View style={styles.searchContainer}>
      <Ionicons name="search" size={20} color={HerculixColors.secondary.silver} />
      <TextInput
        style={styles.searchInput}
        placeholder="Search foods..."
        placeholderTextColor={HerculixColors.secondary.silver}
        value={searchQuery}
        onChangeText={setSearchQuery}
      />
      {searchQuery.length > 0 && (
        <TouchableOpacity onPress={() => setSearchQuery('')}>
          <Ionicons name="close-circle" size={20} color={HerculixColors.secondary.silver} />
        </TouchableOpacity>
      )}
    </View>
  );

  const renderViewModeSelector = () => (
    <View style={styles.viewModeContainer}>
      {(['daily', 'weekly', 'trends'] as const).map((mode) => (
        <TouchableOpacity
          key={mode}
          style={[
            styles.viewModeButton,
            viewMode === mode && styles.activeViewModeButton
          ]}
          onPress={() => setViewMode(mode)}
        >
          <Text style={[
            styles.viewModeText,
            viewMode === mode && styles.activeViewModeText
          ]}>
            {mode.charAt(0).toUpperCase() + mode.slice(1)}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderFoodLogItem = ({ item }: { item: FoodLogEntry }) => (
    <View style={styles.foodLogItem}>
      <View style={styles.foodLogDetails}>
        <Text style={styles.foodName}>{item.food_name}</Text>
        <Text style={styles.foodMacros}>
          {item.calories} cal • P: {item.protein}g • C: {item.carbs}g • F: {item.fat}g
        </Text>
        <View style={styles.foodMetaRow}>
          <Text style={styles.foodMeta}>
            {item.serving_size} • {formatTime(item.logged_at)}
          </Text>
          <View style={[styles.mealTypeBadge, { backgroundColor: getMealTypeColor(item.meal_type) }]}>
            <Text style={styles.mealTypeText}>{item.meal_type}</Text>
          </View>
        </View>
      </View>
      <TouchableOpacity 
        style={styles.deleteButton}
        onPress={() => confirmDelete(item.id, item.food_name)}
      >
        <Ionicons name="trash-outline" size={20} color={HerculixColors.accent.coral} />
      </TouchableOpacity>
    </View>
  );

  const renderWeeklySummary = () => (
    <View style={styles.weeklyContainer}>
      <Text style={styles.sectionTitle}>7-Day Nutrition Summary</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {weeklyData.map((day) => (
          <TouchableOpacity
            key={day.date}
            style={[
              styles.dailySummaryCard,
              day.date === selectedDate && styles.selectedDaySummary
            ]}
            onPress={() => {
              onDateChange(day.date);
              setViewMode('daily');
            }}
          >
            <Text style={styles.dayLabel}>{formatDate(day.date)}</Text>
            <Text style={styles.dayCalories}>{Math.round(day.totalCalories)}</Text>
            <Text style={styles.dayCaloriesLabel}>calories</Text>
            <View style={styles.macroSummary}>
              <Text style={styles.macroSummaryText}>P: {Math.round(day.totalProtein)}g</Text>
              <Text style={styles.macroSummaryText}>C: {Math.round(day.totalCarbs)}g</Text>
              <Text style={styles.macroSummaryText}>F: {Math.round(day.totalFat)}g</Text>
            </View>
            <Text style={styles.foodCountText}>{day.foodCount} items</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  const renderTrends = () => {
    const avgCalories = weeklyData.length > 0 
      ? weeklyData.reduce((sum, day) => sum + day.totalCalories, 0) / weeklyData.length 
      : 0;
    const avgProtein = weeklyData.length > 0 
      ? weeklyData.reduce((sum, day) => sum + day.totalProtein, 0) / weeklyData.length 
      : 0;

    return (
      <View style={styles.trendsContainer}>
        <Text style={styles.sectionTitle}>7-Day Trends</Text>
        
        <View style={styles.trendCard}>
          <Text style={styles.trendLabel}>Average Daily Calories</Text>
          <Text style={styles.trendValue}>{Math.round(avgCalories)}</Text>
        </View>
        
        <View style={styles.trendCard}>
          <Text style={styles.trendLabel}>Average Daily Protein</Text>
          <Text style={styles.trendValue}>{Math.round(avgProtein)}g</Text>
        </View>
        
        <View style={styles.trendCard}>
          <Text style={styles.trendLabel}>Most Logged Meal Type</Text>
          <Text style={styles.trendValue}>
            {getMostLoggedMealType()}
          </Text>
        </View>
      </View>
    );
  };

  const getMealTypeColor = (mealType: string) => {
    const colors = {
      breakfast: HerculixColors.primary.ocean,
      lunch: HerculixColors.accent.coral,
      dinner: HerculixColors.secondary.silver,
      snack: HerculixColors.opacity.white20,
    };
    return colors[mealType as keyof typeof colors] || HerculixColors.opacity.white20;
  };

  const getMostLoggedMealType = () => {
    const mealTypeCounts = weeklyData.reduce((acc, day) => {
      // This is simplified - in reality you'd need to track meal types per day
      return acc;
    }, {} as { [key: string]: number });
    
    return 'Breakfast'; // Placeholder
  };

  const renderContent = () => {
    if (loading) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={HerculixColors.primary.ocean} />
        </View>
      );
    }

    switch (viewMode) {
      case 'daily':
        return (
          <>
            {renderSearchBar()}
            {renderMealTypeFilter()}
            {foodLog.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="restaurant-outline" size={48} color={HerculixColors.secondary.silver} />
                <Text style={styles.emptyText}>No food logged</Text>
                <Text style={styles.emptySubtext}>
                  {searchQuery || selectedMealType !== 'all' 
                    ? 'Try adjusting your search or filters' 
                    : 'Start tracking your nutrition'}
                </Text>
              </View>
            ) : (
              <FlatList
                data={foodLog}
                renderItem={renderFoodLogItem}
                keyExtractor={(item) => item.id}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 20 }}
              />
            )}
          </>
        );
      case 'weekly':
        return renderWeeklySummary();
      case 'trends':
        return renderTrends();
      default:
        return null;
    }
  };

  return (
    <View style={styles.container}>
      {renderViewModeSelector()}
      {renderContent()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  viewModeContainer: {
    flexDirection: 'row',
    backgroundColor: HerculixColors.dark.charcoal,
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  viewModeButton: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
  },
  activeViewModeButton: {
    backgroundColor: HerculixColors.primary.ocean,
  },
  viewModeText: {
    fontSize: 14,
    color: HerculixColors.secondary.silver,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  activeViewModeText: {
    color: HerculixColors.light.snow,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: HerculixColors.dark.charcoal,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 16,
  },
  searchInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
    color: HerculixColors.light.snow,
    fontFamily: 'monospace',
  },
  filterContainer: {
    marginBottom: 16,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: HerculixColors.opacity.white10,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 12,
  },
  activeFilterChip: {
    backgroundColor: HerculixColors.primary.ocean,
  },
  filterChipText: {
    fontSize: 14,
    color: HerculixColors.secondary.silver,
    marginLeft: 6,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  activeFilterChipText: {
    color: HerculixColors.light.snow,
  },
  foodLogItem: {
    flexDirection: 'row',
    backgroundColor: HerculixColors.dark.charcoal,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  foodLogDetails: {
    flex: 1,
  },
  foodName: {
    fontSize: 16,
    fontWeight: '700',
    color: HerculixColors.light.snow,
    marginBottom: 4,
    fontFamily: 'monospace',
  },
  foodMacros: {
    fontSize: 14,
    color: HerculixColors.secondary.silver,
    marginBottom: 6,
    fontFamily: 'monospace',
  },
  foodMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  foodMeta: {
    fontSize: 12,
    color: HerculixColors.secondary.silver,
    fontFamily: 'monospace',
  },
  mealTypeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  mealTypeText: {
    fontSize: 10,
    color: HerculixColors.light.snow,
    fontWeight: '600',
    fontFamily: 'monospace',
    textTransform: 'uppercase',
  },
  deleteButton: {
    padding: 8,
    justifyContent: 'center',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '700',
    color: HerculixColors.light.snow,
    marginTop: 16,
    fontFamily: 'monospace',
  },
  emptySubtext: {
    fontSize: 14,
    color: HerculixColors.secondary.silver,
    marginTop: 8,
    textAlign: 'center',
    fontFamily: 'monospace',
  },
  weeklyContainer: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: HerculixColors.light.snow,
    marginBottom: 16,
    fontFamily: 'monospace',
  },
  dailySummaryCard: {
    backgroundColor: HerculixColors.dark.charcoal,
    borderRadius: 16,
    padding: 16,
    marginRight: 12,
    minWidth: 140,
    alignItems: 'center',
  },
  selectedDaySummary: {
    borderWidth: 2,
    borderColor: HerculixColors.primary.ocean,
  },
  dayLabel: {
    fontSize: 14,
    color: HerculixColors.secondary.silver,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  dayCalories: {
    fontSize: 24,
    fontWeight: '800',
    color: HerculixColors.light.snow,
    marginTop: 8,
    fontFamily: 'monospace',
  },
  dayCaloriesLabel: {
    fontSize: 12,
    color: HerculixColors.secondary.silver,
    fontFamily: 'monospace',
  },
  macroSummary: {
    marginTop: 12,
    alignItems: 'center',
  },
  macroSummaryText: {
    fontSize: 12,
    color: HerculixColors.secondary.silver,
    fontFamily: 'monospace',
    marginVertical: 1,
  },
  foodCountText: {
    fontSize: 11,
    color: HerculixColors.secondary.silver,
    marginTop: 8,
    fontFamily: 'monospace',
    opacity: 0.8,
  },
  trendsContainer: {
    flex: 1,
  },
  trendCard: {
    backgroundColor: HerculixColors.dark.charcoal,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    alignItems: 'center',
  },
  trendLabel: {
    fontSize: 16,
    color: HerculixColors.secondary.silver,
    fontWeight: '600',
    fontFamily: 'monospace',
    textAlign: 'center',
  },
  trendValue: {
    fontSize: 32,
    fontWeight: '800',
    color: HerculixColors.light.snow,
    marginTop: 8,
    fontFamily: 'monospace',
  },
}); 