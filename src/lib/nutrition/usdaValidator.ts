import { searchFoods, getFoodDetails, calculateMacrosFromUSDA } from '../api/usda';

// Scientific nutrition validation constants
export const NUTRITION_VALIDATION_RULES = {
  // Acceptable ranges for common foods (per 100g)
  protein_ranges: {
    lean_meats: { min: 20, max: 35, unit: 'g' },
    fish: { min: 18, max: 30, unit: 'g' },
    eggs: { min: 10, max: 15, unit: 'g' },
    dairy: { min: 8, max: 25, unit: 'g' },
    legumes: { min: 6, max: 25, unit: 'g' },
    grains: { min: 2, max: 15, unit: 'g' },
    vegetables: { min: 0.5, max: 5, unit: 'g' },
    fruits: { min: 0.2, max: 2, unit: 'g' }
  },
  
  carb_ranges: {
    grains: { min: 20, max: 80, unit: 'g' },
    fruits: { min: 10, max: 25, unit: 'g' },
    vegetables: { min: 2, max: 20, unit: 'g' },
    legumes: { min: 15, max: 60, unit: 'g' },
    dairy: { min: 0, max: 15, unit: 'g' },
    meats: { min: 0, max: 2, unit: 'g' }
  },
  
  fat_ranges: {
    lean_meats: { min: 1, max: 15, unit: 'g' },
    fatty_meats: { min: 10, max: 35, unit: 'g' },
    fish: { min: 0.5, max: 20, unit: 'g' },
    nuts_seeds: { min: 40, max: 70, unit: 'g' },
    oils: { min: 80, max: 100, unit: 'g' },
    dairy: { min: 0, max: 25, unit: 'g' }
  },
  
  calorie_ranges: {
    lean_meats: { min: 100, max: 200, unit: 'kcal' },
    fatty_meats: { min: 200, max: 400, unit: 'kcal' },
    fish: { min: 80, max: 250, unit: 'kcal' },
    grains: { min: 300, max: 400, unit: 'kcal' },
    vegetables: { min: 15, max: 100, unit: 'kcal' },
    fruits: { min: 40, max: 100, unit: 'kcal' },
    nuts_seeds: { min: 500, max: 700, unit: 'kcal' },
    oils: { min: 800, max: 900, unit: 'kcal' }
  }
};

// Food categorization for validation
export const FOOD_CATEGORIES = {
  lean_meats: ['chicken', 'turkey', 'lean beef', 'pork tenderloin', 'bison'],
  fatty_meats: ['beef', 'pork', 'lamb', 'duck'],
  fish: ['salmon', 'tuna', 'cod', 'tilapia', 'mackerel', 'sardines'],
  grains: ['rice', 'oats', 'quinoa', 'bread', 'pasta', 'cereal'],
  vegetables: ['broccoli', 'spinach', 'kale', 'carrots', 'peppers', 'tomatoes'],
  fruits: ['banana', 'apple', 'orange', 'berries', 'grapes'],
  nuts_seeds: ['almonds', 'walnuts', 'peanuts', 'chia', 'flax'],
  oils: ['olive oil', 'coconut oil', 'avocado oil'],
  dairy: ['milk', 'yogurt', 'cheese', 'cottage cheese'],
  legumes: ['beans', 'lentils', 'chickpeas', 'peas']
};

export interface ValidatedFoodData {
  food_name: string;
  usda_id: string;
  per_100g: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
  validation_status: 'validated' | 'estimated' | 'fallback';
  confidence_score: number; // 0-1
  validation_notes: string[];
  category: string;
}

export interface ValidationResult {
  isValid: boolean;
  confidence: number;
  issues: string[];
  suggestions: string[];
  correctedData?: ValidatedFoodData;
}

/**
 * Categorize a food item based on its name and description
 */
export function categorizeFood(foodName: string, description?: string): string {
  const searchText = `${foodName} ${description || ''}`.toLowerCase();
  
  for (const [category, keywords] of Object.entries(FOOD_CATEGORIES)) {
    if (keywords.some(keyword => searchText.includes(keyword))) {
      return category;
    }
  }
  
  // Default categorization based on common patterns
  if (searchText.includes('chicken') || searchText.includes('turkey')) return 'lean_meats';
  if (searchText.includes('beef') || searchText.includes('pork')) return 'fatty_meats';
  if (searchText.includes('fish') || searchText.includes('salmon') || searchText.includes('tuna')) return 'fish';
  if (searchText.includes('rice') || searchText.includes('oats') || searchText.includes('bread')) return 'grains';
  if (searchText.includes('broccoli') || searchText.includes('spinach') || searchText.includes('carrot')) return 'vegetables';
  if (searchText.includes('banana') || searchText.includes('apple') || searchText.includes('berry')) return 'fruits';
  if (searchText.includes('almond') || searchText.includes('walnut') || searchText.includes('seed')) return 'nuts_seeds';
  if (searchText.includes('oil')) return 'oils';
  if (searchText.includes('milk') || searchText.includes('yogurt') || searchText.includes('cheese')) return 'dairy';
  if (searchText.includes('bean') || searchText.includes('lentil') || searchText.includes('pea')) return 'legumes';
  
  return 'unknown';
}

/**
 * Validate nutrition data against scientific ranges
 */
export function validateNutritionData(
  foodName: string,
  nutritionData: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  },
  category?: string
): ValidationResult {
  const detectedCategory = category || categorizeFood(foodName);
  const issues: string[] = [];
  const suggestions: string[] = [];
  let confidence = 1.0;
  
  // Validate protein content
  const proteinRange = NUTRITION_VALIDATION_RULES.protein_ranges[detectedCategory as keyof typeof NUTRITION_VALIDATION_RULES.protein_ranges];
  if (proteinRange) {
    if (nutritionData.protein < proteinRange.min || nutritionData.protein > proteinRange.max) {
      issues.push(`Protein content (${nutritionData.protein}g) outside expected range for ${detectedCategory} (${proteinRange.min}-${proteinRange.max}g)`);
      confidence -= 0.2;
    }
  }
  
  // Validate carb content
  const carbRange = NUTRITION_VALIDATION_RULES.carb_ranges[detectedCategory as keyof typeof NUTRITION_VALIDATION_RULES.carb_ranges];
  if (carbRange) {
    if (nutritionData.carbs < carbRange.min || nutritionData.carbs > carbRange.max) {
      issues.push(`Carb content (${nutritionData.carbs}g) outside expected range for ${detectedCategory} (${carbRange.min}-${carbRange.max}g)`);
      confidence -= 0.2;
    }
  }
  
  // Validate fat content
  const fatRange = NUTRITION_VALIDATION_RULES.fat_ranges[detectedCategory as keyof typeof NUTRITION_VALIDATION_RULES.fat_ranges];
  if (fatRange) {
    if (nutritionData.fat < fatRange.min || nutritionData.fat > fatRange.max) {
      issues.push(`Fat content (${nutritionData.fat}g) outside expected range for ${detectedCategory} (${fatRange.min}-${fatRange.max}g)`);
      confidence -= 0.2;
    }
  }
  
  // Validate calorie content
  const calorieRange = NUTRITION_VALIDATION_RULES.calorie_ranges[detectedCategory as keyof typeof NUTRITION_VALIDATION_RULES.calorie_ranges];
  if (calorieRange) {
    if (nutritionData.calories < calorieRange.min || nutritionData.calories > calorieRange.max) {
      issues.push(`Calorie content (${nutritionData.calories} kcal) outside expected range for ${detectedCategory} (${calorieRange.min}-${calorieRange.max} kcal)`);
      confidence -= 0.3;
    }
  }
  
  // Validate macro consistency (protein + carbs + fat should be reasonable)
  const totalMacros = nutritionData.protein * 4 + nutritionData.carbs * 4 + nutritionData.fat * 9;
  const calorieDiff = Math.abs(totalMacros - nutritionData.calories);
  const calorieDiffPercent = (calorieDiff / nutritionData.calories) * 100;
  
  if (calorieDiffPercent > 15) {
    issues.push(`Calorie calculation mismatch: calculated ${Math.round(totalMacros)} kcal vs reported ${nutritionData.calories} kcal (${calorieDiffPercent.toFixed(1)}% difference)`);
    confidence -= 0.3;
  }
  
  // Generate suggestions for corrections
  if (issues.length > 0) {
    suggestions.push(`Consider verifying data with USDA database for ${foodName}`);
    suggestions.push(`Check if food is properly categorized as ${detectedCategory}`);
    if (calorieDiffPercent > 15) {
      suggestions.push(`Recalculate calories based on macro composition`);
    }
  }
  
  return {
    isValid: confidence > 0.5,
    confidence: Math.max(0, confidence),
    issues,
    suggestions
  };
}

/**
 * Get validated food data from USDA with fallback mechanisms
 */
export async function getValidatedFoodData(
  foodName: string,
  usdaId?: string
): Promise<ValidatedFoodData> {
  try {
    // Step 1: Try to get USDA data
    if (usdaId) {
      const usdaData = await getFoodDetails(parseInt(usdaId));
      const macros = calculateMacrosFromUSDA(usdaData, 100);
      
      const validation = validateNutritionData(foodName, macros);
      
      return {
        food_name: usdaData.description,
        usda_id: usdaId,
        per_100g: macros,
        validation_status: validation.isValid ? 'validated' : 'estimated',
        confidence_score: validation.confidence,
        validation_notes: validation.issues,
        category: categorizeFood(foodName, usdaData.description)
      };
    }
    
    // Step 2: Search USDA database
    const searchResults = await searchFoods(foodName, 5);
    if (searchResults.length > 0) {
      const bestMatch = searchResults[0];
      const usdaData = await getFoodDetails(bestMatch.fdcId);
      const macros = calculateMacrosFromUSDA(usdaData, 100);
      
      const validation = validateNutritionData(foodName, macros);
      
      return {
        food_name: usdaData.description,
        usda_id: bestMatch.fdcId.toString(),
        per_100g: macros,
        validation_status: validation.isValid ? 'validated' : 'estimated',
        confidence_score: validation.confidence,
        validation_notes: validation.issues,
        category: categorizeFood(foodName, usdaData.description)
      };
    }
    
    // Step 3: Use fallback data
    return getFallbackFoodData(foodName);
    
  } catch (error) {
    console.error('Error getting validated food data:', error);
    return getFallbackFoodData(foodName);
  }
}

/**
 * Generate fallback food data based on categorization and scientific averages
 */
export function getFallbackFoodData(foodName: string): ValidatedFoodData {
  const category = categorizeFood(foodName);
  
  // Scientific average values for each category
  const fallbackData: Record<string, { calories: number; protein: number; carbs: number; fat: number }> = {
    lean_meats: { calories: 150, protein: 25, carbs: 0, fat: 5 },
    fatty_meats: { calories: 250, protein: 20, carbs: 0, fat: 18 },
    fish: { calories: 120, protein: 22, carbs: 0, fat: 4 },
    grains: { calories: 350, protein: 8, carbs: 70, fat: 3 },
    vegetables: { calories: 25, protein: 2, carbs: 5, fat: 0.2 },
    fruits: { calories: 60, protein: 0.5, carbs: 15, fat: 0.2 },
    nuts_seeds: { calories: 600, protein: 15, carbs: 10, fat: 55 },
    oils: { calories: 884, protein: 0, carbs: 0, fat: 100 },
    dairy: { calories: 80, protein: 8, carbs: 5, fat: 3 },
    legumes: { calories: 120, protein: 8, carbs: 20, fat: 0.5 }
  };
  
  const data = fallbackData[category] || fallbackData.vegetables;
  
  return {
    food_name: foodName,
    usda_id: 'fallback',
    per_100g: data,
    validation_status: 'fallback',
    confidence_score: 0.3,
    validation_notes: [`Using fallback data for ${category} category`],
    category
  };
}

/**
 * Validate a complete meal's nutrition data
 */
export function validateMealNutrition(
  mealFoods: Array<{
    food_name: string;
    portion: number;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  }>
): ValidationResult {
  const issues: string[] = [];
  const suggestions: string[] = [];
  let totalConfidence = 0;
  
  // Validate each food item
  for (const food of mealFoods) {
    const validation = validateNutritionData(food.food_name, {
      calories: (food.calories / food.portion) * 100,
      protein: (food.protein / food.portion) * 100,
      carbs: (food.carbs / food.portion) * 100,
      fat: (food.fat / food.portion) * 100
    });
    
    if (!validation.isValid) {
      issues.push(`${food.food_name}: ${validation.issues.join(', ')}`);
    }
    
    totalConfidence += validation.confidence;
  }
  
  const averageConfidence = totalConfidence / mealFoods.length;
  
  // Validate meal-level nutrition
  const totalCalories = mealFoods.reduce((sum, food) => sum + food.calories, 0);
  const totalProtein = mealFoods.reduce((sum, food) => sum + food.protein, 0);
  const totalCarbs = mealFoods.reduce((sum, food) => sum + food.carbs, 0);
  const totalFat = mealFoods.reduce((sum, food) => sum + food.fat, 0);
  
  // Check for reasonable meal proportions
  if (totalCalories < 100) {
    issues.push('Meal appears too low in calories for a complete meal');
    suggestions.push('Consider adding more food items or increasing portions');
  }
  
  if (totalCalories > 1500) {
    issues.push('Meal appears very high in calories');
    suggestions.push('Consider reducing portions or choosing lower-calorie alternatives');
  }
  
  if (totalProtein < 10) {
    issues.push('Meal is low in protein');
    suggestions.push('Consider adding protein-rich foods');
  }
  
  if (totalCarbs < 10) {
    issues.push('Meal is low in carbohydrates');
    suggestions.push('Consider adding complex carbohydrates');
  }
  
  return {
    isValid: averageConfidence > 0.6 && issues.length < 3,
    confidence: averageConfidence,
    issues,
    suggestions
  };
}

/**
 * Generate scientific nutrition recommendations for meal optimization
 */
export function generateNutritionRecommendations(
  mealType: string,
  currentMacros: { calories: number; protein: number; carbs: number; fat: number },
  userGoals: 'muscle_gain' | 'fat_loss' | 'maintenance' = 'maintenance'
): string[] {
  const recommendations: string[] = [];
  
  // Protein recommendations based on meal timing
  const proteinGuidelines = {
    breakfast: { min: 20, max: 40 },
    lunch: { min: 25, max: 45 },
    dinner: { min: 25, max: 45 },
    pre_workout: { min: 15, max: 30 },
    post_workout: { min: 20, max: 40 },
    snack: { min: 10, max: 25 }
  };
  
  const mealProtein = proteinGuidelines[mealType as keyof typeof proteinGuidelines] || proteinGuidelines.snack;
  
  if (currentMacros.protein < mealProtein.min) {
    recommendations.push(`Increase protein to ${mealProtein.min}-${mealProtein.max}g for optimal ${mealType} nutrition`);
  } else if (currentMacros.protein > mealProtein.max) {
    recommendations.push(`Consider reducing protein to ${mealProtein.min}-${mealProtein.max}g for better balance`);
  }
  
  // Carb timing recommendations
  if (mealType === 'post_workout' && currentMacros.carbs < 30) {
    recommendations.push('Post-workout meals should include 30-60g carbs for glycogen replenishment');
  }
  
  if (mealType === 'pre_workout' && currentMacros.carbs < 20) {
    recommendations.push('Pre-workout meals should include 20-40g carbs for energy');
  }
  
  // Goal-specific recommendations
  if (userGoals === 'muscle_gain' && currentMacros.calories < 400) {
    recommendations.push('For muscle gain, consider increasing meal calories to 400-600');
  }
  
  if (userGoals === 'fat_loss' && currentMacros.calories > 600) {
    recommendations.push('For fat loss, consider reducing meal calories to 300-500');
  }
  
  // Micronutrient suggestions
  if (currentMacros.calories > 0 && currentMacros.protein / currentMacros.calories * 100 < 15) {
    recommendations.push('Consider adding more protein-rich foods for better satiety');
  }
  
  if (currentMacros.fat < 5) {
    recommendations.push('Add healthy fats for essential fatty acids and vitamin absorption');
  }
  
  return recommendations;
}