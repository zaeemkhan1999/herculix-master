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
import Slider from '@react-native-community/slider';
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
import { searchFallbackFoods, FallbackFood } from '../../lib/api/fallback-foods';

const OPENAI_API_KEY = process.env.EXPO_PUBLIC_OPENAI_API_KEY;

interface EnhancedFoodSearchModalProps {
  visible: boolean;
  onClose: () => void;
  onFoodLogged?: () => void;
  selectedMealType?: string;
}

interface AIFoodEstimate {
  food_name: string;
  estimated_weight_grams: number;
  confidence_level: number;
  description: string;
  macros: FoodMacros;
  serving_suggestions: {
    weight: number;
    description: string;
  }[];
}

const MEAL_TYPES = [
  { id: 'breakfast', label: 'Breakfast', icon: 'sunny', color: Theme.colors.accent.warning },
  { id: 'lunch', label: 'Lunch', icon: 'restaurant', color: Theme.colors.primary[500] },
  { id: 'dinner', label: 'Dinner', icon: 'moon', color: Theme.colors.accent.success },
  { id: 'snack', label: 'Snack', icon: 'fast-food', color: Theme.colors.accent.error },
  { id: 'pre_workout', label: 'Pre-Workout', icon: 'fitness', color: Theme.colors.accent.info },
  { id: 'post_workout', label: 'Post-Workout', icon: 'barbell', color: Theme.colors.accent.warning },
];

export default function EnhancedFoodSearchModal({ 
  visible, 
  onClose, 
  onFoodLogged,
  selectedMealType = 'snack'
}: EnhancedFoodSearchModalProps) {
  const { user } = useAuth();
  const [searchMode, setSearchMode] = useState<'search' | 'describe'>('describe');
  const [searchQuery, setSearchQuery] = useState('');
  const [description, setDescription] = useState('');
  const [searchResults, setSearchResults] = useState<FoodSearchResult[]>([]);
  const [fallbackResults, setFallbackResults] = useState<FallbackFood[]>([]);
  const [selectedFood, setSelectedFood] = useState<USDAFood | null>(null);
  const [aiEstimate, setAiEstimate] = useState<AIFoodEstimate | null>(null);
  const [servingWeight, setServingWeight] = useState(100);
  const [mealType, setMealType] = useState(selectedMealType);
  const [macros, setMacros] = useState<FoodMacros | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isLogging, setIsLogging] = useState(false);
  const [isEstimating, setIsEstimating] = useState(false);
  const [error, setError] = useState('');

  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (searchMode === 'search' && searchQuery.length > 2) {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
      searchTimeoutRef.current = setTimeout(() => {
        handleSearch();
      }, 500);
    } else {
      setSearchResults([]);
    }

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [searchQuery, searchMode]);

  useEffect(() => {
    console.log('🔄 useEffect triggered:', { 
      hasSelectedFood: !!selectedFood, 
      hasAiEstimate: !!aiEstimate, 
      servingWeight 
    });
    if (selectedFood || aiEstimate) {
      calculateMacros();
    }
  }, [selectedFood, aiEstimate, servingWeight]);

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    setError('');
    setSearchResults([]);
    setFallbackResults([]);
    
    try {
      console.log(`🔍 Searching USDA database for: "${searchQuery}"`);
      const results = await searchFoods(searchQuery);
      
      if (results.length === 0) {
        // Try fallback database if USDA has no results
        const fallback = searchFallbackFoods(searchQuery);
        if (fallback.length > 0) {
          setFallbackResults(fallback);
          console.log(`📚 Found ${fallback.length} results in fallback database`);
        } else {
          setError('No foods found in database. Try different search terms or use manual entry below.');
        }
        return;
      }
      
      // Enhanced sorting: prioritize by relevance and data quality
      const sortedResults = results
        .filter(result => result.score > 50) // Filter low-relevance results
        .sort((a, b) => {
          // Prioritize Foundation and SR Legacy data over Branded
          const typeScore = (type: string) => {
            if (type === 'Foundation') return 3;
            if (type === 'SR Legacy') return 2;
            if (type === 'Survey (FNDDS)') return 1;
            return 0;
          };
          
          const aTypeScore = typeScore(a.dataType);
          const bTypeScore = typeScore(b.dataType);
          
          if (aTypeScore !== bTypeScore) {
            return bTypeScore - aTypeScore;
          }
          
          return (b.score || 0) - (a.score || 0);
        })
        .slice(0, 15); // Show top 15 results
        
      setSearchResults(sortedResults);
      console.log(`✅ Found ${sortedResults.length} USDA results for: "${searchQuery}"`);
      
    } catch (error: any) {
      console.error('❌ USDA search error:', error);
      
      // Try fallback database when USDA fails
      const fallback = searchFallbackFoods(searchQuery);
      if (fallback.length > 0) {
        setFallbackResults(fallback);
        setError('🏗️ USDA database is temporarily unavailable. Showing common foods from offline database.');
        console.log(`📚 USDA failed, showing ${fallback.length} fallback results`);
      } else {
        let errorMessage = 'USDA database search failed.';
        
        if (error.message.includes('temporarily unavailable')) {
          errorMessage = '🏗️ USDA database is experiencing an outage. Manual food entry is available below.';
        } else if (error.message.includes('API key')) {
          errorMessage = 'USDA API configuration error. Please contact support.';
        } else if (error.message.includes('500') || error.message.includes('503') || error.message.includes('502')) {
          errorMessage = 'USDA database is temporarily unavailable. Please try again in a few minutes.';
        } else if (error.message.includes('Network request failed') || error.name === 'AbortError') {
          errorMessage = 'Network connection issue. Please check your internet and try again.';
        } else if (error.message.includes('429')) {
          errorMessage = 'Too many requests. Please wait a moment and try again.';
        }
        
        setError(errorMessage);
      }
      
      setSearchResults([]);
      
    } finally {
      setIsSearching(false);
    }
  };

  const handleFoodSelect = async (food: FoodSearchResult) => {
    console.log('🍎 Food selected:', food.description);
    setIsSearching(true);
    try {
      const foodDetails = await getFoodDetails(food.fdcId);
      console.log('📋 Food details retrieved:', foodDetails.description);
      setSelectedFood(foodDetails);
      setAiEstimate(null);
      setSearchQuery(food.description);
      setSearchResults([]);
    } catch (error) {
      console.error('Error getting food details:', error);
      Alert.alert('Error', 'Failed to get food details. Please try again.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleDescriptionEstimate = async () => {
    if (!description.trim()) return;

    setIsEstimating(true);
    try {
      // Use OpenAI to estimate macros from description
      console.log(`🤖 Estimating macros with OpenAI for: "${description}"`);
      const estimatedMacros = await estimateMacrosFromDescription(description);
      
      // Create a simple estimate object for the UI
      const simpleEstimate: AIFoodEstimate = {
        food_name: description,
        estimated_weight_grams: 100,
        confidence_level: 70,
        description: "AI estimated based on typical serving size",
        macros: estimatedMacros,
        serving_suggestions: [
          { weight: 100, description: "Typical serving" }
        ]
      };
      
      console.log('🤖 Setting AI estimate:', simpleEstimate);
      setAiEstimate(simpleEstimate);
      setSelectedFood(null);
      setServingWeight(100);
      console.log(`✅ OpenAI estimation complete:`, estimatedMacros);
    } catch (error) {
      console.error('Error estimating macros:', error);
      Alert.alert('Error', 'Failed to estimate nutrition. Please try again.');
    } finally {
      setIsEstimating(false);
    }
  };



  const calculateMacros = () => {
    console.log('🔄 Calculating macros...', { selectedFood: !!selectedFood, aiEstimate: !!aiEstimate, servingWeight });
    
    if (selectedFood) {
      const calculatedMacros = calculateMacrosFromUSDA(selectedFood, servingWeight);
      console.log('📊 USDA macros calculated:', calculatedMacros);
      setMacros(calculatedMacros);
    } else if (aiEstimate) {
      // Scale AI estimate based on weight adjustment
      const scaleFactor = servingWeight / aiEstimate.estimated_weight_grams;
      const scaledMacros: FoodMacros = {
        calories: Math.round(aiEstimate.macros.calories * scaleFactor),
        protein: Math.round(aiEstimate.macros.protein * scaleFactor * 10) / 10,
        carbs: Math.round(aiEstimate.macros.carbs * scaleFactor * 10) / 10,
        fat: Math.round(aiEstimate.macros.fat * scaleFactor * 10) / 10,
      };
      console.log('🤖 AI macros scaled:', scaledMacros);
      setMacros(scaledMacros);
    } else {
      console.log('⚠️ No food selected or AI estimate available');
      setMacros(null);
    }
  };

  const handleWeightChange = async (newWeight: number) => {
    setServingWeight(newWeight);
    
    // If using AI estimate and weight changed significantly, re-estimate
    if (aiEstimate && Math.abs(newWeight - aiEstimate.estimated_weight_grams) > 20) {
      try {
        setIsEstimating(true);
        const adjustedDescription = `${description} (${newWeight}g portion)`;
        const estimatedMacros = await estimateMacrosFromDescription(adjustedDescription);
        
        // Scale the macros based on the new weight
        const scaleFactor = newWeight / aiEstimate.estimated_weight_grams;
        const scaledMacros = {
          calories: Math.round(estimatedMacros.calories * scaleFactor),
          protein: Math.round(estimatedMacros.protein * scaleFactor * 10) / 10,
          carbs: Math.round(estimatedMacros.carbs * scaleFactor * 10) / 10,
          fat: Math.round(estimatedMacros.fat * scaleFactor * 10) / 10,
        };
        
        setAiEstimate({
          ...aiEstimate,
          estimated_weight_grams: newWeight,
          macros: scaledMacros
        });
      } catch (error) {
        console.error('Error re-estimating with new weight:', error);
        // Fall back to simple scaling
        calculateMacros();
      } finally {
        setIsEstimating(false);
      }
    }
  };

  const logFood = async () => {
    console.log('🍽️ Attempting to log food...', { 
      hasMacros: !!macros, 
      hasUser: !!user, 
      macros: macros,
      selectedFood: selectedFood?.description,
      aiEstimate: aiEstimate?.food_name,
      searchQuery,
      description
    });
    
    if (!macros || !user) {
      console.log('❌ Cannot log food: missing macros or user');
      return;
    }

    setIsLogging(true);
    try {
      const foodName = aiEstimate?.food_name || selectedFood?.description || searchQuery || description;
      
      const foodLogData = {
        user_id: user.id,
        food_name: foodName,
        calories: macros.calories,
        protein: macros.protein,
        carbs: macros.carbs,
        fat: macros.fat,
        serving_size: `${servingWeight}g`,
        serving_weight_grams: servingWeight,
        meal_type: mealType,
        date: new Date().toISOString().split('T')[0],
        source: aiEstimate ? 'nutrition_coach' : 'usda',
      };
      
      console.log('💾 Inserting food log data:', foodLogData);
      
      const { error } = await supabase
        .from('food_log')
        .insert(foodLogData);

      if (error) {
        console.error('❌ Database insert error:', error);
        throw error;
      }
      
      console.log('✅ Food logged successfully to database');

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
    setDescription('');
    setSearchResults([]);
    setSelectedFood(null);
    setAiEstimate(null);
    setServingWeight(100);
    setMacros(null);
  };

  const renderSearchResults = () => (
    <FlatList
      data={searchResults}
      keyExtractor={(item) => item.fdcId.toString()}
      renderItem={({ item }) => (
        <TouchableOpacity 
          style={styles.foodItem}
          onPress={() => handleFoodSelect(item)}
        >
          <View style={styles.foodItemHeader}>
            <Text style={styles.foodName} numberOfLines={2}>
              {item.description}
            </Text>
            <View style={[styles.dataTypeBadge, { backgroundColor: getDataTypeColor(item.dataType) }]}>
              <Text style={styles.dataTypeText}>{getDataTypeAbbrev(item.dataType)}</Text>
            </View>
          </View>
          {item.brandOwner && (
            <Text style={styles.brandName}>{item.brandOwner}</Text>
          )}
          <View style={styles.foodItemFooter}>
            <Text style={styles.scoreText}>Relevance: {Math.round(item.score || 0)}%</Text>
          </View>
        </TouchableOpacity>
      )}
      style={styles.resultsList}
      showsVerticalScrollIndicator={true}
      scrollEnabled={true}
      nestedScrollEnabled={true}
      contentContainerStyle={{ paddingBottom: 20 }}
    />
  );

  const renderFallbackResults = () => (
    <View>
      <Text style={styles.fallbackTitle}>📚 Common Foods (Offline Database)</Text>
      <FlatList
        data={fallbackResults}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity 
            style={styles.foodItem}
            onPress={() => handleFallbackFoodSelect(item)}
          >
            <View style={styles.foodItemHeader}>
              <Text style={styles.foodName} numberOfLines={2}>
                {item.name}
              </Text>
              <View style={[styles.dataTypeBadge, { backgroundColor: Theme.colors.accent.success }]}>
                <Text style={styles.dataTypeText}>{item.category}</Text>
              </View>
            </View>
            <View style={styles.foodItemFooter}>
              <Text style={styles.macroPreview}>
                {item.calories} cal • {item.protein}g protein • {item.carbs}g carbs • {item.fat}g fat (per 100g)
              </Text>
            </View>
          </TouchableOpacity>
        )}
        style={styles.resultsList}
        showsVerticalScrollIndicator={true}
        scrollEnabled={true}
        nestedScrollEnabled={true}
        contentContainerStyle={{ paddingBottom: 20 }}
      />
    </View>
  );

  const handleFallbackFoodSelect = (food: FallbackFood) => {
    // Convert fallback food to USDA-like format for consistency
    const fallbackAsUSDA: USDAFood = {
      fdcId: parseInt(food.id.replace(/\D/g, '') || '999999'), // Convert to number
      description: food.name,
      foodNutrients: [
        { nutrient: { id: 208, number: '208', name: 'Energy' }, amount: food.calories, unitName: 'kcal' },
        { nutrient: { id: 203, number: '203', name: 'Protein' }, amount: food.protein, unitName: 'g' },
        { nutrient: { id: 205, number: '205', name: 'Carbohydrate' }, amount: food.carbs, unitName: 'g' },
        { nutrient: { id: 204, number: '204', name: 'Total lipid (fat)' }, amount: food.fat, unitName: 'g' },
      ]
    };
    
    setSelectedFood(fallbackAsUSDA);
    setAiEstimate(null);
    setSearchQuery(food.name);
    setSearchResults([]);
    setFallbackResults([]);
  };

  const getDataTypeColor = (dataType: string) => {
    switch (dataType) {
      case 'Foundation': return Theme.colors.accent.success;
      case 'SR Legacy': return Theme.colors.primary[500];
      case 'Survey (FNDDS)': return Theme.colors.accent.warning;
      default: return Theme.colors.text.secondary;
    }
  };

  const getDataTypeAbbrev = (dataType: string) => {
    switch (dataType) {
      case 'Foundation': return 'FDN';
      case 'SR Legacy': return 'SR';
      case 'Survey (FNDDS)': return 'SRV';
      case 'Branded': return 'BRD';
      default: return 'OTH';
    }
  };

  const renderMealTypeSelector = () => (
    <View style={styles.mealTypeContainer}>
      <Text style={styles.sectionTitle}>Meal Type</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.mealTypeScroll}>
        {MEAL_TYPES.map((meal) => (
          <TouchableOpacity
            key={meal.id}
            style={[
              styles.mealTypeChip,
              mealType === meal.id && styles.selectedMealType
            ]}
            onPress={() => setMealType(meal.id)}
          >
            <Ionicons 
              name={meal.icon as any} 
              size={16} 
              color={mealType === meal.id ? Theme.colors.text.primary : meal.color} 
            />
            <Text style={[
              styles.mealTypeText,
              mealType === meal.id && styles.selectedMealTypeText
            ]}>
              {meal.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  const renderServingAdjuster = () => (
    <View style={styles.section}>
      <View style={styles.servingHeader}>
        <Text style={styles.sectionTitle}>Serving Size: {servingWeight}g</Text>
        {aiEstimate && (
          <View style={styles.confidenceBadge}>
            <Text style={styles.confidenceText}>
              {aiEstimate.confidence_level}% confident
            </Text>
          </View>
        )}
      </View>
      
      <Slider
        style={styles.weightSlider}
        minimumValue={10}
        maximumValue={500}
        step={5}
        value={servingWeight}
        onValueChange={setServingWeight}
        onSlidingComplete={handleWeightChange}
        minimumTrackTintColor={Theme.colors.primary[500]}
        maximumTrackTintColor={Theme.colors.text.secondary}
        thumbTintColor={Theme.colors.primary[500]}
      />
      
      <View style={styles.sliderLabels}>
        <Text style={styles.sliderLabel}>10g</Text>
        <Text style={styles.sliderLabel}>500g</Text>
      </View>

      {aiEstimate?.serving_suggestions && (
        <View style={styles.suggestionsContainer}>
          <Text style={styles.suggestionsTitle}>Common Servings:</Text>
          <View style={styles.suggestions}>
            {aiEstimate.serving_suggestions.map((suggestion, index) => (
              <TouchableOpacity
                key={index}
                style={styles.suggestionChip}
                onPress={() => setServingWeight(suggestion.weight)}
              >
                <Text style={styles.suggestionText}>
                  {suggestion.description} ({suggestion.weight}g)
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}
    </View>
  );

  const renderMacroDisplay = () => (
    <View style={styles.macroContainer}>
      <Text style={styles.sectionTitle}>Nutrition Facts</Text>
      {aiEstimate && (
        <Text style={styles.aiNote}>{aiEstimate.description}</Text>
      )}
      
      <View style={styles.macroGrid}>
        <View style={styles.macroCard}>
          <Text style={styles.macroValue}>{macros?.calories}</Text>
          <Text style={styles.macroLabel}>Calories</Text>
        </View>
        <View style={styles.macroCard}>
          <Text style={styles.macroValue}>{macros?.protein}g</Text>
          <Text style={styles.macroLabel}>Protein</Text>
        </View>
        <View style={styles.macroCard}>
          <Text style={styles.macroValue}>{macros?.carbs}g</Text>
          <Text style={styles.macroLabel}>Carbs</Text>
        </View>
        <View style={styles.macroCard}>
          <Text style={styles.macroValue}>{macros?.fat}g</Text>
          <Text style={styles.macroLabel}>Fat</Text>
        </View>
      </View>
      

    </View>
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
            <Text style={styles.headerTitle}>Enhanced Food Logger</Text>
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

          {/* Mode Selector */}
          <View style={styles.modeSelector}>
            <TouchableOpacity
              style={[styles.modeButton, searchMode === 'describe' && styles.activeModeButton]}
              onPress={() => setSearchMode('describe')}
            >
              <Ionicons 
                name="chatbubble" 
                size={16} 
                color={searchMode === 'describe' ? Theme.colors.text.primary : Theme.colors.text.secondary} 
              />
              <Text style={[
                styles.modeButtonText,
                searchMode === 'describe' && styles.activeModeButtonText
              ]}>
                Describe Food
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.modeButton, searchMode === 'search' && styles.activeModeButton]}
              onPress={() => setSearchMode('search')}
            >
              <Ionicons 
                name="search" 
                size={16} 
                color={searchMode === 'search' ? Theme.colors.text.primary : Theme.colors.text.secondary} 
              />
              <Text style={[
                styles.modeButtonText,
                searchMode === 'search' && styles.activeModeButtonText
              ]}>
                Search Database
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.content}>
            {/* Meal Type Selector */}
            {renderMealTypeSelector()}

            {/* Input Section */}
            {searchMode === 'describe' ? (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Describe Your Food</Text>
                <TextInput
                  style={styles.descriptionInput}
                  value={description}
                  onChangeText={setDescription}
                  placeholder="e.g., 'grilled chicken breast, medium size' or 'bowl of oatmeal with banana'"
                  placeholderTextColor={Theme.colors.text.secondary}
                  multiline
                  numberOfLines={3}
                />
                <TouchableOpacity 
                  style={[styles.estimateButton, (!description.trim() || isEstimating) && styles.estimateButtonDisabled]}
                  onPress={handleDescriptionEstimate}
                  disabled={!description.trim() || isEstimating}
                >
                  <LinearGradient
                    colors={[Theme.colors.accent.success, HerculixColors.accent.mint]}
                    style={styles.estimateButtonGradient}
                  >
                    {isEstimating ? (
                      <ActivityIndicator size="small" color={Theme.colors.text.primary} />
                    ) : (
                      <Ionicons name="calculator" size={16} color={Theme.colors.text.primary} />
                    )}
                    <Text style={styles.estimateButtonText}>
                      {isEstimating ? 'Analyzing...' : 'Analyze Food'}
                    </Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Search Food Database</Text>
                <View style={styles.searchContainer}>
                  <TextInput
                    style={styles.searchInput}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    placeholder="Search foods... (e.g., chicken breast, brown rice)"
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
                    <Text style={styles.loadingText}>Searching USDA database...</Text>
                  </View>
                )}

                {/* Error Display */}
                {error && !isSearching && (
                  <View style={styles.errorContainer}>
                    <Ionicons name="warning" size={24} color={Theme.colors.accent.error} />
                    <Text style={styles.errorText}>{error}</Text>
                  </View>
                )}

                {searchResults.length > 0 && renderSearchResults()}
                {fallbackResults.length > 0 && renderFallbackResults()}
              </View>
            )}

            {/* Serving Size Adjuster */}
            {(selectedFood || aiEstimate) && renderServingAdjuster()}

            {/* Macro Display */}
            {macros && renderMacroDisplay()}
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
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: HerculixColors.opacity.white10,
  },
  closeButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Theme.colors.text.primary,
    fontFamily: 'monospace',
  },
  logButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: Theme.colors.primary[500],
    borderRadius: 20,
  },
  logButtonDisabled: {
    opacity: 0.5,
  },
  logButtonText: {
    color: Theme.colors.text.primary,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  modeSelector: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginVertical: 16,
    backgroundColor: HerculixColors.opacity.white10,
    borderRadius: 12,
    padding: 4,
  },
  modeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
  },
  activeModeButton: {
    backgroundColor: Theme.colors.primary[500],
  },
  modeButtonText: {
    fontSize: 14,
    color: Theme.colors.text.secondary,
    marginLeft: 8,
    fontFamily: 'monospace',
  },
  activeModeButtonText: {
    color: Theme.colors.text.primary,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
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
  mealTypeContainer: {
    marginBottom: 24,
  },
  mealTypeScroll: {
    flexDirection: 'row',
  },
  mealTypeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: HerculixColors.opacity.white10,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
  },
  selectedMealType: {
    backgroundColor: Theme.colors.primary[500],
  },
  mealTypeText: {
    fontSize: 12,
    color: Theme.colors.text.secondary,
    marginLeft: 6,
    fontFamily: 'monospace',
  },
  selectedMealTypeText: {
    color: Theme.colors.text.primary,
    fontWeight: '600',
  },
  descriptionInput: {
    backgroundColor: HerculixColors.opacity.white10,
    borderRadius: 12,
    padding: 16,
    color: Theme.colors.text.primary,
    fontSize: 16,
    fontFamily: 'monospace',
    height: 100,
    textAlignVertical: 'top',
    marginBottom: 16,
  },
  estimateButton: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  estimateButtonDisabled: {
    opacity: 0.5,
  },
  estimateButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
  },
  estimateButtonText: {
    color: Theme.colors.text.primary,
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
    fontFamily: 'monospace',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: HerculixColors.opacity.white10,
    borderRadius: 12,
    marginBottom: 16,
  },
  searchInput: {
    flex: 1,
    padding: 16,
    color: Theme.colors.text.primary,
    fontSize: 16,
    fontFamily: 'monospace',
  },
  searchButton: {
    padding: 16,
  },
  loadingContainer: {
    padding: 20,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 14,
    color: Theme.colors.text.secondary,
    fontFamily: 'monospace',
    marginTop: 8,
  },
  errorContainer: {
            backgroundColor: HerculixColors.opacity.white10,
    borderRadius: 12,
    padding: 16,
    margin: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Theme.colors.accent.error,
  },
  errorText: {
    color: Theme.colors.text.primary,
    fontSize: 14,
    fontFamily: 'monospace',
    marginLeft: 12,
    flex: 1,
    lineHeight: 20,
  },
  resultsList: {
    maxHeight: 300,
  },
  foodItem: {
    backgroundColor: HerculixColors.opacity.white10,
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
  },
  foodItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  foodName: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: Theme.colors.text.primary,
    fontFamily: 'monospace',
    marginRight: 8,
  },
  dataTypeBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  dataTypeText: {
    fontSize: 10,
    color: Theme.colors.text.primary,
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },
  brandName: {
    fontSize: 12,
    color: Theme.colors.text.secondary,
    fontFamily: 'monospace',
    marginBottom: 4,
  },
  foodItemFooter: {
    alignItems: 'flex-end',
  },
  scoreText: {
    fontSize: 10,
    color: Theme.colors.text.secondary,
    fontFamily: 'monospace',
  },
  servingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  confidenceBadge: {
    backgroundColor: Theme.colors.accent.success,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  confidenceText: {
    fontSize: 10,
    color: Theme.colors.text.primary,
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },
  weightSlider: {
    width: '100%',
    height: 40,
  },
  sliderThumb: {
    backgroundColor: Theme.colors.primary[500],
    width: 20,
    height: 20,
  },
  sliderLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
    marginBottom: 16,
  },
  sliderLabel: {
    fontSize: 12,
    color: Theme.colors.text.secondary,
    fontFamily: 'monospace',
  },
  suggestionsContainer: {
    marginTop: 12,
  },
  suggestionsTitle: {
    fontSize: 14,
    color: Theme.colors.text.primary,
    fontFamily: 'monospace',
    marginBottom: 8,
  },
  suggestions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  suggestionChip: {
    backgroundColor: Theme.colors.primary[500],
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  suggestionText: {
    fontSize: 12,
    color: Theme.colors.text.primary,
    fontFamily: 'monospace',
  },
  macroContainer: {
    backgroundColor: HerculixColors.opacity.white10,
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
  },
  aiNote: {
    fontSize: 12,
    color: Theme.colors.text.secondary,
    fontFamily: 'monospace',
    marginBottom: 16,
    fontStyle: 'italic',
  },
  macroGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  macroCard: {
    alignItems: 'center',
    flex: 1,
  },
  macroValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Theme.colors.primary[500],
    fontFamily: 'monospace',
  },
  macroLabel: {
    fontSize: 12,
    color: Theme.colors.text.secondary,
    fontFamily: 'monospace',
    marginTop: 4,
  },
  detailedMacros: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: HerculixColors.opacity.white10,
  },
  detailedMacroText: {
    fontSize: 12,
    color: Theme.colors.text.secondary,
    fontFamily: 'monospace',
  },
  fallbackTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: Theme.colors.primary[500],
    marginBottom: 8,
    marginTop: 16,
    textAlign: 'center',
  },
  macroPreview: {
    fontSize: 11,
    color: Theme.colors.text.secondary,
    fontFamily: 'monospace',
  },
}); 