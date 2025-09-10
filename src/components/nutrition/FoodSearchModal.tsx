import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  SafeAreaView,
  ActivityIndicator,
  Alert,
  ScrollView,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Theme } from '../../theme';
import { HerculixGradients } from '../../theme/colors';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../config/supabase';
import { trackNutritionActivity } from '../../lib/progress/activityTracker';
import { 
  searchFoods, 
  getFoodDetails, 
  estimateMacrosFromDescription,
  calculateMacrosFromUSDA,
  FoodSearchResult, 
  FoodMacros,
  USDAFood
} from '../../lib/api/usda';

interface FoodSearchModalProps {
  visible: boolean;
  onClose: () => void;
  onFoodLogged?: () => void;
}

export default function FoodSearchModal({ visible, onClose, onFoodLogged }: FoodSearchModalProps) {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<FoodSearchResult[]>([]);
  const [selectedFood, setSelectedFood] = useState<USDAFood | null>(null);
  const [servingSize, setServingSize] = useState('100');
  const [mealType, setMealType] = useState<'breakfast' | 'lunch' | 'dinner' | 'snack'>('snack');
  const [isSearching, setIsSearching] = useState(false);
  const [isLogging, setIsLogging] = useState(false);
  const [macros, setMacros] = useState<FoodMacros | null>(null);
  const [description, setDescription] = useState('');
  const [useDescription, setUseDescription] = useState(false);

  const searchTimeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);

  useEffect(() => {
    if (searchQuery.length > 2) {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
      const timeoutId = setTimeout(() => {
        handleSearch();
      }, 500);
      searchTimeoutRef.current = timeoutId;
    } else {
      setSearchResults([]);
    }

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [searchQuery]);

  useEffect(() => {
    if (selectedFood && servingSize) {
      calculateMacros();
    }
  }, [selectedFood, servingSize]);

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    try {
      const results = await searchFoods(searchQuery);
      setSearchResults(results.slice(0, 10)); // Limit to 10 results
    } catch (error) {
      console.error('Search error:', error);
      Alert.alert('Error', 'Failed to search foods. Please try again.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleFoodSelect = async (food: FoodSearchResult) => {
    console.log('🍎 Food selected in regular modal:', food.description);
    setIsSearching(true);
    try {
      const foodDetails = await getFoodDetails(food.fdcId);
      console.log('📋 Food details retrieved in regular modal:', foodDetails.description);
      setSelectedFood(foodDetails);
      setSearchQuery(food.description);
      setSearchResults([]);
    } catch (error) {
      console.error('Error getting food details:', error);
      Alert.alert('Error', 'Failed to get food details. Please try again.');
    } finally {
      setIsSearching(false);
    }
  };

  const calculateMacros = () => {
    if (!selectedFood || !servingSize) return;

    const servingGrams = parseFloat(servingSize) || 100;
    const calculatedMacros = calculateMacrosFromUSDA(selectedFood, servingGrams);
    console.log('📊 Calculating macros for:', selectedFood.description, calculatedMacros);
    setMacros(calculatedMacros);
  };

  // Calculate macros when selected food or serving size changes
  useEffect(() => {
    console.log('🔄 Regular modal useEffect triggered:', { 
      hasSelectedFood: !!selectedFood, 
      servingSize 
    });
    if (selectedFood && servingSize) {
      calculateMacros();
    }
  }, [selectedFood, servingSize]);

  const handleDescriptionEstimate = async () => {
    if (!description.trim()) return;

    setIsSearching(true);
    try {
      // Use OpenAI to estimate macros from description
      console.log(`🤖 Estimating macros with OpenAI for: "${description}"`);
      const estimatedMacros = await estimateMacrosFromDescription(description);
      setMacros(estimatedMacros);
      setSearchQuery(description);
      setUseDescription(true);
      console.log(`✅ OpenAI estimation complete:`, estimatedMacros);
    } catch (error) {
      console.error('Error estimating macros:', error);
      Alert.alert('Error', 'Failed to estimate macros. Please try again.');
    } finally {
      setIsSearching(false);
    }
  };

  const logFood = async () => {
    console.log('🍽️ Regular modal attempting to log food...', { 
      hasMacros: !!macros, 
      hasUser: !!user, 
      macros: macros,
      selectedFood: selectedFood?.description,
      useDescription,
      description,
      searchQuery
    });
    
    if (!macros || !user) {
      console.log('❌ Cannot log food: missing macros or user');
      return;
    }

    setIsLogging(true);
    try {
      const foodName = useDescription ? description : (selectedFood?.description || searchQuery);
      
      const foodLogData = {
        user_id: user.id,
        food_name: foodName,
        calories: macros.calories,
        protein: macros.protein,
        carbs: macros.carbs,
        fat: macros.fat,
        serving_size: `${servingSize}g`,
        serving_weight_grams: parseFloat(servingSize),
        meal_type: mealType,
        date: new Date().toISOString().split('T')[0],
      };
      
      console.log('💾 Regular modal inserting food log data:', foodLogData);
      
      const { error } = await supabase
        .from('food_log')
        .insert(foodLogData);

      if (error) {
        console.error('❌ Regular modal database insert error:', error);
        throw error;
      }
      
      console.log('✅ Regular modal food logged successfully to database');

      // Track nutrition activity for progress streaks
      await trackNutritionActivity(user.id);

      Alert.alert(
        'Success!',
        'Food logged successfully!',
        [
          {
            text: 'Log Another',
            onPress: resetForm,
          },
          {
            text: 'Done',
            onPress: () => {
              onFoodLogged?.();
              onClose();
            },
          },
        ]
      );
    } catch (error) {
      console.error('Error logging food:', error);
      Alert.alert('Error', 'Failed to log food. Please try again.');
    } finally {
      setIsLogging(false);
    }
  };

  const resetForm = () => {
    setSearchQuery('');
    setSearchResults([]);
    setSelectedFood(null);
    setServingSize('100');
    setMacros(null);
    setDescription('');
    setUseDescription(false);
  };

  const renderFoodItem = ({ item }: { item: FoodSearchResult }) => (
    <TouchableOpacity 
      style={styles.foodItem}
      onPress={() => handleFoodSelect(item)}
    >
      <Text style={styles.foodName} numberOfLines={2}>
        {item.description}
      </Text>
      {item.brandName && (
        <Text style={styles.brandName}>{item.brandName}</Text>
      )}
    </TouchableOpacity>
  );

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <LinearGradient colors={HerculixGradients.dark as any} style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={Theme.colors.text.primary} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Log Food</Text>
            <TouchableOpacity 
              onPress={logFood} 
              style={[styles.logButton, !macros && styles.logButtonDisabled]}
              disabled={!macros || isLogging}
            >
              {isLogging ? (
                <ActivityIndicator size="small" color={Theme.colors.text.primary} />
              ) : (
                <Text style={styles.logButtonText}>Log</Text>
              )}
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Search Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Search Food Database</Text>
              <View style={styles.searchContainer}>
                <TextInput
                  style={styles.searchInput}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder="Search for food (e.g., chicken breast, banana...)"
                  placeholderTextColor={Theme.colors.text.secondary}
                />
                <TouchableOpacity style={styles.searchButton} onPress={handleSearch}>
                  <Ionicons name="search" size={20} color={Theme.colors.text.primary} />
                </TouchableOpacity>
              </View>

              {/* Search Results */}
              {isSearching && (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator color={Theme.colors.primary[500]} />
                  <Text style={styles.loadingText}>Searching...</Text>
                </View>
              )}

              {searchResults.length > 0 && (
                <FlatList
                  data={searchResults}
                  renderItem={renderFoodItem}
                  keyExtractor={(item) => item.fdcId.toString()}
                  style={styles.resultsList}
                  scrollEnabled={true}
                  showsVerticalScrollIndicator={true}
                  nestedScrollEnabled={true}
                  contentContainerStyle={{ paddingBottom: 20 }}
                />
              )}
            </View>

            {/* Description Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Or Describe Your Food</Text>
              <TextInput
                style={styles.descriptionInput}
                value={description}
                onChangeText={setDescription}
                placeholder="Describe what you ate (e.g., 2 slices whole wheat bread with peanut butter)"
                placeholderTextColor={Theme.colors.text.secondary}
                multiline
                numberOfLines={3}
              />
              <TouchableOpacity 
                style={styles.estimateButton}
                onPress={handleDescriptionEstimate}
                disabled={!description.trim() || isSearching}
              >
                <LinearGradient
                  colors={[Theme.colors.accent.success, Theme.colors.accent.successLight]}
                  style={styles.estimateButtonGradient}
                >
                  <Ionicons name="calculator" size={16} color={Theme.colors.text.primary} />
                  <Text style={styles.estimateButtonText}>Estimate Macros</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>

            {/* Serving Size */}
            {(selectedFood || useDescription) && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Serving Size</Text>
                <View style={styles.servingContainer}>
                  <TextInput
                    style={styles.servingInput}
                    value={servingSize}
                    onChangeText={setServingSize}
                    keyboardType="decimal-pad"
                    placeholder="100"
                    placeholderTextColor={Theme.colors.text.secondary}
                  />
                  <Text style={styles.servingUnit}>grams</Text>
                </View>
              </View>
            )}

            {/* Meal Type */}
            {macros && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Meal Type</Text>
                <View style={styles.mealTypeContainer}>
                  {['breakfast', 'lunch', 'dinner', 'snack'].map((type) => (
                    <TouchableOpacity
                      key={type}
                      style={[
                        styles.mealTypeButton,
                        mealType === type && styles.selectedMealType
                      ]}
                      onPress={() => setMealType(type as any)}
                    >
                      <Text style={[
                        styles.mealTypeText,
                        mealType === type && styles.selectedMealTypeText
                      ]}>
                        {type.charAt(0).toUpperCase() + type.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {/* Macro Preview */}
            {macros && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Nutrition Facts</Text>
                <View style={styles.macroCard}>
                  <View style={styles.macroRow}>
                    <Text style={styles.macroLabel}>Calories</Text>
                    <Text style={styles.macroValue}>{macros.calories}</Text>
                  </View>
                  <View style={styles.macroRow}>
                    <Text style={styles.macroLabel}>Protein</Text>
                    <Text style={styles.macroValue}>{macros.protein}g</Text>
                  </View>
                  <View style={styles.macroRow}>
                    <Text style={styles.macroLabel}>Carbs</Text>
                    <Text style={styles.macroValue}>{macros.carbs}g</Text>
                  </View>
                  <View style={styles.macroRow}>
                    <Text style={styles.macroLabel}>Fat</Text>
                    <Text style={styles.macroValue}>{macros.fat}g</Text>
                  </View>
                  {macros.fiber && macros.fiber > 0 && (
                    <View style={styles.macroRow}>
                      <Text style={styles.macroLabel}>Fiber</Text>
                      <Text style={styles.macroValue}>{macros.fiber}g</Text>
                    </View>
                  )}
                  {macros.sugar && macros.sugar > 0 && (
                    <View style={styles.macroRow}>
                      <Text style={styles.macroLabel}>Sugar</Text>
                      <Text style={styles.macroValue}>{macros.sugar}g</Text>
                    </View>
                  )}
                </View>
              </View>
            )}
          </ScrollView>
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
    borderBottomColor: 'rgba(0, 0, 0, 0.05)',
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
    color: Theme.colors.text.primary,
    fontFamily: 'monospace',
    letterSpacing: 1,
  },
  logButton: {
    backgroundColor: Theme.colors.primary[500],
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    minWidth: 60,
    alignItems: 'center',
  },
  logButtonDisabled: {
    backgroundColor: Theme.colors.background.secondary,
  },
  logButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: Theme.colors.text.primary,
    fontFamily: 'monospace',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Theme.colors.text.primary,
    marginBottom: 12,
    fontFamily: 'monospace',
  },
  searchContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  searchInput: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    color: Theme.colors.text.primary,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
  },
  searchButton: {
    backgroundColor: Theme.colors.primary[500],
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 44,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  loadingText: {
    fontSize: 14,
    color: Theme.colors.text.secondary,
    fontFamily: 'monospace',
  },
  resultsList: {
    maxHeight: 300,
    marginTop: 12,
  },
  foodItem: {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
  },
  foodName: {
    fontSize: 14,
    color: Theme.colors.text.primary,
    fontWeight: '600',
    marginBottom: 2,
  },
  brandName: {
    fontSize: 12,
    color: Theme.colors.text.secondary,
    fontFamily: 'monospace',
  },
  descriptionInput: {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    color: Theme.colors.text.primary,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
    textAlignVertical: 'top',
    minHeight: 80,
  },
  estimateButton: {
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: 12,
    alignSelf: 'flex-start',
  },
  estimateButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 6,
  },
  estimateButtonText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: Theme.colors.text.primary,
    fontFamily: 'monospace',
  },
  servingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  servingInput: {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    color: Theme.colors.text.primary,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
    width: 100,
    textAlign: 'center',
  },
  servingUnit: {
    fontSize: 16,
    color: Theme.colors.text.secondary,
    fontFamily: 'monospace',
  },
  mealTypeContainer: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  mealTypeButton: {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  selectedMealType: {
    backgroundColor: 'rgba(106, 90, 224, 0.2)',
    borderColor: Theme.colors.primary[500],
  },
  mealTypeText: {
    fontSize: 12,
    color: Theme.colors.text.secondary,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  selectedMealTypeText: {
    color: Theme.colors.text.primary,
  },
  macroCard: {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
  },
  macroRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  macroLabel: {
    fontSize: 14,
    color: Theme.colors.text.secondary,
    fontFamily: 'monospace',
  },
  macroValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: Theme.colors.text.primary,
    fontFamily: 'monospace',
  },
}); 