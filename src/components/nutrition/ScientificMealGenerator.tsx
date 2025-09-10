import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  SafeAreaView,
  ActivityIndicator,
  Alert,
  TextInput,
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Slider from '@react-native-community/slider';
import { HerculixColors, HerculixGradients } from '../../theme/colors';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../config/supabase';
import { USDA_FOOD_CACHE, MEAL_TEMPLATES } from '../../lib/nutrition/usdaCache';
import { searchFoods, getFoodDetails, calculateMacrosFromUSDA } from '../../lib/api/usda';

const OPENAI_API_KEY = process.env.EXPO_PUBLIC_OPENAI_API_KEY;

interface ScientificMealGeneratorProps {
  visible: boolean;
  onClose: () => void;
  onMealGenerated?: (meal: GeneratedMeal) => void;
}

interface GeneratedMeal {
  meal_name: string;
  meal_type: string;
  foods: FoodItem[];
  total_calories: number;
  total_protein: number;
  total_carbs: number;
  total_fat: number;
  prep_instructions: string;
  scientific_notes: string;
  customization_notes: string;
}

interface FoodItem {
  food_name: string;
  usda_id: string;
  portion: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  category: 'protein' | 'carbs' | 'fats' | 'vegetables' | 'supplements';
}

interface MealPreferences {
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'pre_workout' | 'post_workout';
  targetCalories: number;
  proteinRatio: number; // 0.2-0.4 (20-40% of calories)
  carbRatio: number; // 0.3-0.6 (30-60% of calories)
  fatRatio: number; // 0.2-0.4 (20-40% of calories)
  dietaryRestrictions: string[];
  preferredFoods: string[];
  avoidFoods: string[];
  cookingTime: 'quick' | 'medium' | 'elaborate';
  mealStyle: 'traditional' | 'modern' | 'fusion' | 'simple';
  useSupplements: boolean;
}

// Scientific nutrition guidelines for bodybuilding
const SCIENTIFIC_GUIDELINES = {
  protein_timing: {
    pre_workout: { min_g: 20, max_g: 40, timing: '2-3 hours before' },
    post_workout: { min_g: 20, max_g: 40, timing: 'within 30 minutes' },
    breakfast: { min_g: 25, max_g: 50, timing: 'within 1 hour of waking' },
    other: { min_g: 20, max_g: 40, timing: 'every 3-4 hours' }
  },
  carb_timing: {
    pre_workout: { min_g: 30, max_g: 60, timing: '1-2 hours before' },
    post_workout: { min_g: 40, max_g: 80, timing: 'within 30 minutes' },
    breakfast: { min_g: 30, max_g: 60, timing: 'within 1 hour of waking' },
    other: { min_g: 20, max_g: 50, timing: 'moderate throughout day' }
  },
  fat_timing: {
    pre_workout: { min_g: 5, max_g: 15, timing: 'avoid 2 hours before' },
    post_workout: { min_g: 5, max_g: 15, timing: 'minimal post-workout' },
    breakfast: { min_g: 10, max_g: 25, timing: 'moderate' },
    other: { min_g: 10, max_g: 30, timing: 'distributed' }
  }
};

// Categorize foods by their primary macronutrient
const FOOD_CATEGORIES = {
  protein: [
    'chicken_breast_cooked', 'turkey_breast_cooked', 'lean_beef_raw', 'salmon_raw',
    'tilapia_raw', 'cod_raw', 'tuna_canned', 'egg_whole_raw', 'egg_white_raw',
    'greek_yogurt', 'cottage_cheese', 'whey_protein_isolate', 'casein_protein'
  ],
  carbs: [
    'oats_raw', 'quinoa_cooked', 'brown_rice_cooked', 'rice_white_cooked',
    'sweet_potato_raw', 'potato_white_raw', 'ezekiel_bread', 'banana_raw',
    'rice_cakes', 'dates_dried', 'honey'
  ],
  fats: [
    'avocado_raw', 'almonds_raw', 'peanut_butter', 'olive_oil', 'coconut_oil',
    'chia_seeds', 'flaxseeds', 'walnuts_raw'
  ],
  vegetables: [
    'spinach_raw', 'broccoli_raw', 'kale_raw', 'bell_pepper_raw', 'tomato_raw',
    'cucumber_raw', 'carrot_raw', 'mushroom_raw'
  ]
};

export default function ScientificMealGenerator({ 
  visible, 
  onClose, 
  onMealGenerated 
}: ScientificMealGeneratorProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState<'preferences' | 'generating' | 'result'>('preferences');
  const [preferences, setPreferences] = useState<MealPreferences>({
    mealType: 'lunch',
    targetCalories: 600,
    proteinRatio: 0.3,
    carbRatio: 0.45,
    fatRatio: 0.25,
    dietaryRestrictions: [],
    preferredFoods: [],
    avoidFoods: [],
    cookingTime: 'medium',
    mealStyle: 'traditional',
    useSupplements: true
  });
  const [generatedMeal, setGeneratedMeal] = useState<GeneratedMeal | null>(null);

  useEffect(() => {
    if (visible) {
      setCurrentStep('preferences');
      setGeneratedMeal(null);
    }
  }, [visible]);

  const calculateMacros = (foodKey: string, portionInGrams: number) => {
    const food = USDA_FOOD_CACHE[foodKey as keyof typeof USDA_FOOD_CACHE];
    if (!food) return { calories: 0, protein: 0, carbs: 0, fat: 0 };
    
    const multiplier = portionInGrams / 100;
    return {
      calories: Math.round(food.per_100g.calories * multiplier),
      protein: Math.round(food.per_100g.protein * multiplier * 10) / 10,
      carbs: Math.round(food.per_100g.carbs * multiplier * 10) / 10,
      fat: Math.round(food.per_100g.fat * multiplier * 10) / 10
    };
  };

  const generateScientificMeal = async () => {
    setLoading(true);
    setCurrentStep('generating');

    try {
      // Step 1: Calculate target macros based on scientific guidelines
      const targetProtein = Math.round(preferences.targetCalories * preferences.proteinRatio / 4);
      const targetCarbs = Math.round(preferences.targetCalories * preferences.carbRatio / 4);
      const targetFat = Math.round(preferences.targetCalories * preferences.fatRatio / 9);

      // Step 2: Select foods based on scientific principles
      const selectedFoods = await selectFoodsScientifically(
        targetProtein,
        targetCarbs,
        targetFat,
        preferences
      );

      // Step 3: Generate meal using AI for customization
      const meal = await generateAICustomizedMeal(selectedFoods, preferences);

      setGeneratedMeal(meal);
      setCurrentStep('result');
    } catch (error) {
      console.error('Error generating meal:', error);
      Alert.alert('Error', 'Failed to generate meal. Please try again.');
      setCurrentStep('preferences');
    } finally {
      setLoading(false);
    }
  };

  const selectFoodsScientifically = async (
    targetProtein: number,
    targetCarbs: number,
    targetFat: number,
    prefs: MealPreferences
  ): Promise<FoodItem[]> => {
    const selectedFoods: FoodItem[] = [];
    let remainingProtein = targetProtein;
    let remainingCarbs = targetCarbs;
    let remainingFat = targetFat;

    // Step 1: Select protein sources (prioritize based on meal timing)
    const proteinFoods = FOOD_CATEGORIES.protein.filter(food => 
      !prefs.avoidFoods.some(avoid => food.includes(avoid.toLowerCase()))
    );

    // Prioritize protein sources based on meal type
    const proteinPriorities = getProteinPriorities(prefs.mealType);
    const sortedProteins = proteinPriorities.map(priority => 
      proteinFoods.find(food => food.includes(priority))
    ).filter(Boolean);

    for (const proteinKey of sortedProteins) {
      if (remainingProtein <= 0) break;
      
      const food = USDA_FOOD_CACHE[proteinKey as keyof typeof USDA_FOOD_CACHE];
      if (!food) continue;

      const maxPortion = Math.min(200, (remainingProtein * 100) / food.per_100g.protein);
      const portion = Math.max(50, Math.min(maxPortion, 150)); // 50-150g range
      
      const macros = calculateMacros(proteinKey, portion);
      if (macros.protein > 0) {
        selectedFoods.push({
          food_name: food.food_name,
          usda_id: food.usda_id,
          portion: Math.round(portion),
          ...macros,
          category: 'protein'
        });
        remainingProtein -= macros.protein;
        remainingCarbs -= macros.carbs;
        remainingFat -= macros.fat;
      }
    }

    // Step 2: Select carb sources (consider meal timing)
    const carbFoods = FOOD_CATEGORIES.carbs.filter(food => 
      !prefs.avoidFoods.some(avoid => food.includes(avoid.toLowerCase()))
    );

    const carbPriorities = getCarbPriorities(prefs.mealType);
    const sortedCarbs = carbPriorities.map(priority => 
      carbFoods.find(food => food.includes(priority))
    ).filter(Boolean);

    for (const carbKey of sortedCarbs) {
      if (remainingCarbs <= 0) break;
      
      const food = USDA_FOOD_CACHE[carbKey as keyof typeof USDA_FOOD_CACHE];
      if (!food) continue;

      const maxPortion = Math.min(200, (remainingCarbs * 100) / food.per_100g.carbs);
      const portion = Math.max(30, Math.min(maxPortion, 150));
      
      const macros = calculateMacros(carbKey, portion);
      if (macros.carbs > 0) {
        selectedFoods.push({
          food_name: food.food_name,
          usda_id: food.usda_id,
          portion: Math.round(portion),
          ...macros,
          category: 'carbs'
        });
        remainingProtein -= macros.protein;
        remainingCarbs -= macros.carbs;
        remainingFat -= macros.fat;
      }
    }

    // Step 3: Add healthy fats (avoid around workouts)
    if (!prefs.mealType.includes('workout') && remainingFat > 0) {
      const fatFoods = FOOD_CATEGORIES.fats.filter(food => 
        !prefs.avoidFoods.some(avoid => food.includes(avoid.toLowerCase()))
      );

      for (const fatKey of fatFoods.slice(0, 2)) {
        if (remainingFat <= 0) break;
        
        const food = USDA_FOOD_CACHE[fatKey as keyof typeof USDA_FOOD_CACHE];
        if (!food) continue;

        const maxPortion = Math.min(50, (remainingFat * 100) / food.per_100g.fat);
        const portion = Math.max(10, Math.min(maxPortion, 30));
        
        const macros = calculateMacros(fatKey, portion);
        if (macros.fat > 0) {
          selectedFoods.push({
            food_name: food.food_name,
            usda_id: food.usda_id,
            portion: Math.round(portion),
            ...macros,
            category: 'fats'
          });
          remainingProtein -= macros.protein;
          remainingCarbs -= macros.carbs;
          remainingFat -= macros.fat;
        }
      }
    }

    // Step 4: Add vegetables for micronutrients
    const vegFoods = FOOD_CATEGORIES.vegetables.filter(food => 
      !prefs.avoidFoods.some(avoid => food.includes(avoid.toLowerCase()))
    );

    for (const vegKey of vegFoods.slice(0, 2)) {
      const food = USDA_FOOD_CACHE[vegKey as keyof typeof USDA_FOOD_CACHE];
      if (!food) continue;

      const portion = 50; // Standard vegetable portion
      const macros = calculateMacros(vegKey, portion);
      
      selectedFoods.push({
        food_name: food.food_name,
        usda_id: food.usda_id,
        portion: Math.round(portion),
        ...macros,
        category: 'vegetables'
      });
    }

    return selectedFoods;
  };

  const getProteinPriorities = (mealType: string): string[] => {
    switch (mealType) {
      case 'post_workout':
        return ['whey_protein_isolate', 'egg_white_raw', 'chicken_breast_cooked'];
      case 'pre_workout':
        return ['chicken_breast_cooked', 'egg_whole_raw', 'greek_yogurt'];
      case 'breakfast':
        return ['egg_whole_raw', 'greek_yogurt', 'cottage_cheese'];
      default:
        return ['chicken_breast_cooked', 'salmon_raw', 'lean_beef_raw'];
    }
  };

  const getCarbPriorities = (mealType: string): string[] => {
    switch (mealType) {
      case 'post_workout':
        return ['banana_raw', 'rice_white_cooked', 'honey'];
      case 'pre_workout':
        return ['oats_raw', 'banana_raw', 'rice_white_cooked'];
      case 'breakfast':
        return ['oats_raw', 'ezekiel_bread', 'banana_raw'];
      default:
        return ['brown_rice_cooked', 'quinoa_cooked', 'sweet_potato_raw'];
    }
  };

  const generateAICustomizedMeal = async (
    selectedFoods: FoodItem[],
    prefs: MealPreferences
  ): Promise<GeneratedMeal> => {
    if (!OPENAI_API_KEY) {
      // Fallback to template-based generation
      return generateTemplateMeal(selectedFoods, prefs);
    }

    try {
      const totalCalories = selectedFoods.reduce((sum, food) => sum + food.calories, 0);
      const totalProtein = selectedFoods.reduce((sum, food) => sum + food.protein, 0);
      const totalCarbs = selectedFoods.reduce((sum, food) => sum + food.carbs, 0);
      const totalFat = selectedFoods.reduce((sum, food) => sum + food.fat, 0);

      const systemPrompt = `You are an expert sports nutritionist specializing in bodybuilding and fitness nutrition. Create a meal based on the provided foods and preferences, ensuring scientific accuracy and practical preparation.`;

      const userPrompt = `Create a ${prefs.mealType} meal with the following requirements:

Selected Foods:
${selectedFoods.map(food => `- ${food.food_name}: ${food.portion}g (${food.calories} cal, ${food.protein}g protein, ${food.carbs}g carbs, ${food.fat}g fat)`).join('\n')}

Preferences:
- Meal Type: ${prefs.mealType}
- Target Calories: ${prefs.targetCalories}
- Cooking Time: ${prefs.cookingTime}
- Meal Style: ${prefs.mealStyle}
- Dietary Restrictions: ${prefs.dietaryRestrictions.join(', ') || 'None'}
- Preferred Foods: ${prefs.preferredFoods.join(', ') || 'None'}
- Avoid Foods: ${prefs.avoidFoods.join(', ') || 'None'}

Requirements:
1. Create a meal name that reflects the combination
2. Provide clear, step-by-step preparation instructions
3. Include scientific notes about why this meal is optimal for ${prefs.mealType}
4. Add customization notes for variations
5. Ensure all macros are accurate based on the provided foods

Return the response in this exact JSON format:
{
  "meal_name": "string",
  "prep_instructions": "string",
  "scientific_notes": "string", 
  "customization_notes": "string"
}`;

      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
          temperature: 0.7,
          max_tokens: 800,
        }),
      });

      if (!response.ok) throw new Error('Failed to get AI response');

      const data = await response.json();
      
      const rawContent = data.choices[0].message.content;
      console.log(`📝 OpenAI Raw Content:`, rawContent);
      
      // Clean the content - OpenAI sometimes wraps JSON in markdown code blocks
      let cleanedContent = rawContent.trim();
      
      // Remove markdown code block markers if present
      if (cleanedContent.startsWith('```json')) {
        cleanedContent = cleanedContent.replace(/^```json\s*/, '').replace(/\s*```$/, '');
      } else if (cleanedContent.startsWith('```')) {
        cleanedContent = cleanedContent.replace(/^```\s*/, '').replace(/\s*```$/, '');
      }
      
      // Extract JSON object if there's extra text around it
      const jsonMatch = cleanedContent.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        cleanedContent = jsonMatch[0];
      }
      
      console.log(`🧹 Cleaned content for parsing:`, cleanedContent.substring(0, 200) + '...');
      
      const aiResponse = JSON.parse(cleanedContent);

      return {
        meal_name: aiResponse.meal_name,
        meal_type: prefs.mealType,
        foods: selectedFoods,
        total_calories: totalCalories,
        total_protein: Math.round(totalProtein * 10) / 10,
        total_carbs: Math.round(totalCarbs * 10) / 10,
        total_fat: Math.round(totalFat * 10) / 10,
        prep_instructions: aiResponse.prep_instructions,
        scientific_notes: aiResponse.scientific_notes,
        customization_notes: aiResponse.customization_notes
      };
    } catch (error) {
      console.error('AI generation failed, using template:', error);
      return generateTemplateMeal(selectedFoods, prefs);
    }
  };

  const generateTemplateMeal = (selectedFoods: FoodItem[], prefs: MealPreferences): GeneratedMeal => {
    const totalCalories = selectedFoods.reduce((sum, food) => sum + food.calories, 0);
    const totalProtein = selectedFoods.reduce((sum, food) => sum + food.protein, 0);
    const totalCarbs = selectedFoods.reduce((sum, food) => sum + food.carbs, 0);
    const totalFat = selectedFoods.reduce((sum, food) => sum + food.fat, 0);

    const mealName = `${prefs.mealType.charAt(0).toUpperCase() + prefs.mealType.slice(1)} Power Bowl`;
    
    const prepInstructions = `1. Prepare all ingredients according to portion sizes\n2. Cook proteins thoroughly\n3. Combine ingredients in a bowl\n4. Season to taste and serve`;

    const scientificNotes = `This meal provides optimal ${prefs.mealType} nutrition with ${totalProtein}g protein for muscle support, ${totalCarbs}g carbs for energy, and ${totalFat}g healthy fats. The timing and macro distribution follow evidence-based bodybuilding nutrition principles.`;

    const customizationNotes = `You can substitute similar foods within the same category while maintaining the macro ratios. Adjust portions based on your specific calorie needs.`;

    return {
      meal_name: mealName,
      meal_type: prefs.mealType,
      foods: selectedFoods,
      total_calories: totalCalories,
      total_protein: Math.round(totalProtein * 10) / 10,
      total_carbs: Math.round(totalCarbs * 10) / 10,
      total_fat: Math.round(totalFat * 10) / 10,
      prep_instructions: prepInstructions,
      scientific_notes: scientificNotes,
      customization_notes: customizationNotes
    };
  };

  const renderPreferencesStep = () => (
    <ScrollView style={styles.pageContainer} showsVerticalScrollIndicator={false}>
      <Text style={styles.pageTitle}>Scientific Meal Generator</Text>
      <Text style={styles.subtitle}>Create evidence-based meals tailored to your preferences</Text>

      {/* Meal Type Selection */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Meal Type</Text>
        <View style={styles.mealTypeGrid}>
          {['breakfast', 'lunch', 'dinner', 'snack', 'pre_workout', 'post_workout'].map((type) => (
            <TouchableOpacity
              key={type}
              style={[
                styles.mealTypeCard,
                preferences.mealType === type && styles.selectedMealTypeCard
              ]}
              onPress={() => setPreferences(prev => ({ ...prev, mealType: type as any }))}
            >
              <Text style={[
                styles.mealTypeLabel,
                preferences.mealType === type && styles.selectedText
              ]}>
                {type.replace('_', ' ').toUpperCase()}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Calorie Target */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Target Calories: {preferences.targetCalories}</Text>
        <Slider
          style={styles.slider}
          minimumValue={300}
          maximumValue={1000}
          step={50}
          value={preferences.targetCalories}
          onValueChange={(value) => setPreferences(prev => ({ ...prev, targetCalories: value }))}
          minimumTrackTintColor={HerculixColors.primary.ocean}
          maximumTrackTintColor={HerculixColors.secondary.silver}
        />
        <View style={styles.sliderLabels}>
          <Text style={styles.sliderLabel}>300 cal</Text>
          <Text style={styles.sliderLabel}>1000 cal</Text>
        </View>
      </View>

      {/* Macro Ratios */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Macro Distribution</Text>
        <View style={styles.macroDisplay}>
          <View style={styles.macroItem}>
            <Text style={styles.macroValue}>{Math.round(preferences.proteinRatio * 100)}%</Text>
            <Text style={styles.macroLabel}>Protein</Text>
          </View>
          <View style={styles.macroItem}>
            <Text style={styles.macroValue}>{Math.round(preferences.carbRatio * 100)}%</Text>
            <Text style={styles.macroLabel}>Carbs</Text>
          </View>
          <View style={styles.macroItem}>
            <Text style={styles.macroValue}>{Math.round(preferences.fatRatio * 100)}%</Text>
            <Text style={styles.macroLabel}>Fat</Text>
          </View>
        </View>
      </View>

      {/* Cooking Preferences */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Cooking Preferences</Text>
        <View style={styles.preferenceRow}>
          <Text style={styles.preferenceLabel}>Cooking Time</Text>
          <View style={styles.preferenceOptions}>
            {['quick', 'medium', 'elaborate'].map((time) => (
              <TouchableOpacity
                key={time}
                style={[
                  styles.preferenceOption,
                  preferences.cookingTime === time && styles.selectedPreferenceOption
                ]}
                onPress={() => setPreferences(prev => ({ ...prev, cookingTime: time as any }))}
              >
                <Text style={[
                  styles.preferenceOptionText,
                  preferences.cookingTime === time && styles.selectedText
                ]}>
                  {time.charAt(0).toUpperCase() + time.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.preferenceRow}>
          <Text style={styles.preferenceLabel}>Meal Style</Text>
          <View style={styles.preferenceOptions}>
            {['traditional', 'modern', 'fusion', 'simple'].map((style) => (
              <TouchableOpacity
                key={style}
                style={[
                  styles.preferenceOption,
                  preferences.mealStyle === style && styles.selectedPreferenceOption
                ]}
                onPress={() => setPreferences(prev => ({ ...prev, mealStyle: style as any }))}
              >
                <Text style={[
                  styles.preferenceOptionText,
                  preferences.mealStyle === style && styles.selectedText
                ]}>
                  {style.charAt(0).toUpperCase() + style.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>

      {/* Generate Button */}
      <TouchableOpacity
        style={styles.generateButton}
        onPress={generateScientificMeal}
      >
        <LinearGradient
          colors={[HerculixColors.primary.ocean, HerculixColors.accent.mint]}
          style={styles.generateButtonGradient}
        >
          <Text style={styles.generateButtonText}>Generate Scientific Meal</Text>
          <Ionicons name="flask" size={20} color={HerculixColors.light.snow} />
        </LinearGradient>
      </TouchableOpacity>
    </ScrollView>
  );

  const renderGeneratingStep = () => (
    <View style={styles.centerContainer}>
      <ActivityIndicator size="large" color={HerculixColors.primary.ocean} />
      <Text style={styles.loadingText}>Generating your scientific meal...</Text>
      <Text style={styles.loadingSubtext}>Analyzing USDA data and applying evidence-based nutrition principles</Text>
    </View>
  );

  const renderResultStep = () => {
    if (!generatedMeal) return null;

    return (
      <ScrollView style={styles.pageContainer} showsVerticalScrollIndicator={false}>
        <View style={styles.resultHeader}>
          <TouchableOpacity onPress={() => setCurrentStep('preferences')} style={styles.backButton}>
            <Ionicons name="chevron-back" size={24} color={HerculixColors.light.snow} />
          </TouchableOpacity>
          <Text style={styles.pageTitle}>Your Scientific Meal</Text>
        </View>

        {/* Meal Overview */}
        <View style={styles.mealCard}>
          <Text style={styles.mealName}>{generatedMeal.meal_name}</Text>
          <Text style={styles.mealType}>{generatedMeal.meal_type.toUpperCase()}</Text>
          
          <View style={styles.macroGrid}>
            <View style={styles.macroItem}>
              <Text style={styles.macroValue}>{generatedMeal.total_calories}</Text>
              <Text style={styles.macroLabel}>Calories</Text>
            </View>
            <View style={styles.macroItem}>
              <Text style={styles.macroValue}>{generatedMeal.total_protein}g</Text>
              <Text style={styles.macroLabel}>Protein</Text>
            </View>
            <View style={styles.macroItem}>
              <Text style={styles.macroValue}>{generatedMeal.total_carbs}g</Text>
              <Text style={styles.macroLabel}>Carbs</Text>
            </View>
            <View style={styles.macroItem}>
              <Text style={styles.macroValue}>{generatedMeal.total_fat}g</Text>
              <Text style={styles.macroLabel}>Fat</Text>
            </View>
          </View>
        </View>

        {/* Ingredients */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ingredients (USDA Verified)</Text>
          {generatedMeal.foods.map((food, index) => (
            <View key={index} style={styles.ingredientItem}>
              <View style={styles.ingredientInfo}>
                <Text style={styles.ingredientName}>{food.food_name}</Text>
                <Text style={styles.ingredientPortion}>{food.portion}g</Text>
              </View>
              <View style={styles.ingredientMacros}>
                <Text style={styles.ingredientMacro}>{food.calories} cal</Text>
                <Text style={styles.ingredientMacro}>{food.protein}g protein</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Preparation Instructions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Preparation Instructions</Text>
          <Text style={styles.instructionText}>{generatedMeal.prep_instructions}</Text>
        </View>

        {/* Scientific Notes */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Scientific Evidence</Text>
          <Text style={styles.scientificText}>{generatedMeal.scientific_notes}</Text>
        </View>

        {/* Customization Notes */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Customization Options</Text>
          <Text style={styles.customizationText}>{generatedMeal.customization_notes}</Text>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => {
              onMealGenerated?.(generatedMeal);
              onClose();
            }}
          >
            <LinearGradient
              colors={[HerculixColors.accent.emerald, HerculixColors.accent.mint]}
              style={styles.actionButtonGradient}
            >
              <Text style={styles.actionButtonText}>Add to My Plan</Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={() => setCurrentStep('preferences')}
          >
            <Text style={styles.secondaryButtonText}>Generate Another</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <LinearGradient colors={HerculixGradients.dark as any} style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={HerculixColors.light.snow} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Scientific Meal Generator</Text>
            <View style={styles.headerSpacer} />
          </View>

          {/* Content */}
          {currentStep === 'preferences' && renderPreferencesStep()}
          {currentStep === 'generating' && renderGeneratingStep()}
          {currentStep === 'result' && renderResultStep()}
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
    color: HerculixColors.light.snow,
    fontFamily: 'monospace',
  },
  headerSpacer: {
    width: 40,
  },
  pageContainer: {
    flex: 1,
    paddingHorizontal: 20,
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
    marginTop: 20,
    marginBottom: 8,
    fontFamily: 'monospace',
  },
  subtitle: {
    fontSize: 14,
    color: HerculixColors.secondary.silver,
    marginBottom: 24,
    fontFamily: 'monospace',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
    marginBottom: 16,
    fontFamily: 'monospace',
  },
  mealTypeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  mealTypeCard: {
    backgroundColor: HerculixColors.opacity.white10,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    minWidth: 100,
    alignItems: 'center',
  },
  selectedMealTypeCard: {
    backgroundColor: HerculixColors.primary.ocean,
  },
  mealTypeLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: HerculixColors.secondary.silver,
    fontFamily: 'monospace',
  },
  selectedText: {
    color: HerculixColors.light.snow,
  },
  slider: {
    width: '100%',
    height: 40,
  },
  sliderLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  sliderLabel: {
    fontSize: 12,
    color: HerculixColors.secondary.silver,
    fontFamily: 'monospace',
  },
  macroDisplay: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: HerculixColors.opacity.white10,
    borderRadius: 12,
    padding: 16,
  },
  macroItem: {
    alignItems: 'center',
  },
  macroValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: HerculixColors.primary.ocean,
    fontFamily: 'monospace',
  },
  macroLabel: {
    fontSize: 12,
    color: HerculixColors.secondary.silver,
    marginTop: 4,
    fontFamily: 'monospace',
  },
  preferenceRow: {
    marginBottom: 16,
  },
  preferenceLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: HerculixColors.light.snow,
    marginBottom: 8,
    fontFamily: 'monospace',
  },
  preferenceOptions: {
    flexDirection: 'row',
    gap: 8,
  },
  preferenceOption: {
    backgroundColor: HerculixColors.opacity.white10,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  selectedPreferenceOption: {
    backgroundColor: HerculixColors.primary.ocean,
  },
  preferenceOptionText: {
    fontSize: 12,
    color: HerculixColors.secondary.silver,
    fontFamily: 'monospace',
  },
  generateButton: {
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: 20,
    marginBottom: 24,
  },
  generateButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
  },
  generateButtonText: {
    color: HerculixColors.light.snow,
    fontSize: 16,
    fontWeight: '600',
    marginRight: 8,
    fontFamily: 'monospace',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  loadingText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
    marginTop: 20,
    textAlign: 'center',
    fontFamily: 'monospace',
  },
  loadingSubtext: {
    fontSize: 14,
    color: HerculixColors.secondary.silver,
    marginTop: 8,
    textAlign: 'center',
    fontFamily: 'monospace',
  },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 24,
  },
  backButton: {
    marginRight: 12,
  },
  mealCard: {
    backgroundColor: HerculixColors.opacity.white10,
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
  },
  mealName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
    marginBottom: 4,
    fontFamily: 'monospace',
  },
  mealType: {
    fontSize: 12,
    color: HerculixColors.primary.ocean,
    marginBottom: 16,
    fontFamily: 'monospace',
  },
  macroGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  ingredientItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: HerculixColors.opacity.white10,
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  ingredientInfo: {
    flex: 1,
  },
  ingredientName: {
    fontSize: 14,
    fontWeight: '600',
    color: HerculixColors.light.snow,
    fontFamily: 'monospace',
  },
  ingredientPortion: {
    fontSize: 12,
    color: HerculixColors.secondary.silver,
    marginTop: 2,
    fontFamily: 'monospace',
  },
  ingredientMacros: {
    alignItems: 'flex-end',
  },
  ingredientMacro: {
    fontSize: 12,
    color: HerculixColors.secondary.silver,
    fontFamily: 'monospace',
  },
  instructionText: {
    fontSize: 14,
    color: HerculixColors.light.snow,
    lineHeight: 20,
    fontFamily: 'monospace',
  },
  scientificText: {
    fontSize: 14,
    color: HerculixColors.accent.emerald,
    lineHeight: 20,
    fontFamily: 'monospace',
  },
  customizationText: {
    fontSize: 14,
    color: HerculixColors.accent.amber,
    lineHeight: 20,
    fontFamily: 'monospace',
  },
  actionButtons: {
    gap: 12,
    marginBottom: 24,
  },
  actionButton: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  actionButtonGradient: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  actionButtonText: {
    color: HerculixColors.light.snow,
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  secondaryButton: {
    alignItems: 'center',
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: HerculixColors.primary.ocean,
    borderRadius: 12,
  },
  secondaryButtonText: {
    color: HerculixColors.primary.ocean,
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
});