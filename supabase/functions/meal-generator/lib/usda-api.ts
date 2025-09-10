// USDA FoodData Central API integration
// API Documentation: https://fdc.nal.usda.gov/api-guide.html

import { USDAFood } from '../types.ts';

const USDA_API_KEY = Deno.env.get('USDA_API_KEY') || 'DEMO_KEY';
const USDA_API_BASE = 'https://api.nal.usda.gov/fdc/v1';

export interface USDASearchResult {
  totalHits: number;
  currentPage: number;
  totalPages: number;
  foods: USDAFoodItem[];
}

export interface USDAFoodItem {
  fdcId: number;
  description: string;
  dataType: string;
  brandName?: string;
  brandOwner?: string;
  ingredients?: string;
  servingSize?: number;
  servingSizeUnit?: string;
  foodNutrients: USDANutrient[];
  score?: number;
}

export interface USDANutrient {
  nutrientId: number;
  nutrientName: string;
  nutrientNumber: string;
  unitName: string;
  value: number;
  derivationCode?: string;
}

// Nutrient IDs we care about
const NUTRIENT_IDS = {
  ENERGY: 1008,      // Calories (kcal)
  PROTEIN: 1003,     // Protein (g)
  CARBS: 1005,       // Carbohydrate (g)
  FAT: 1004,         // Total fat (g)
  FIBER: 1079,       // Fiber (g)
  SUGAR: 2000,       // Total sugars (g)
  SODIUM: 1093,      // Sodium (mg)
  SATURATED_FAT: 1258, // Saturated fat (g)
  CHOLESTEROL: 1253,   // Cholesterol (mg)
  CALCIUM: 1087,       // Calcium (mg)
  IRON: 1089,          // Iron (mg)
  POTASSIUM: 1092,     // Potassium (mg)
  VITAMIN_D: 1114,     // Vitamin D (IU)
  VITAMIN_C: 1162      // Vitamin C (mg)
};

/**
 * Search USDA foods database
 */
export async function searchUSDAFoods(
  query: string,
  pageSize: number = 25,
  pageNumber: number = 1,
  dataType?: 'Branded' | 'Foundation' | 'SR Legacy' | 'Survey (FNDDS)'
): Promise<USDASearchResult> {
  try {
    const params = new URLSearchParams({
      query,
      pageSize: pageSize.toString(),
      pageNumber: pageNumber.toString(),
      api_key: USDA_API_KEY
    });

    if (dataType) {
      params.append('dataType', dataType);
    }

    const response = await fetch(`${USDA_API_BASE}/foods/search?${params}`, {
      headers: {
        'Accept': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error(`USDA API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data as USDASearchResult;

  } catch (error) {
    console.error('USDA API search error:', error);
    throw error;
  }
}

/**
 * Get detailed food data by FDC ID
 */
export async function getUSDAFoodDetails(fdcId: number): Promise<USDAFoodItem> {
  try {
    const params = new URLSearchParams({
      api_key: USDA_API_KEY
    });

    const response = await fetch(`${USDA_API_BASE}/food/${fdcId}?${params}`, {
      headers: {
        'Accept': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error(`USDA API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data as USDAFoodItem;

  } catch (error) {
    console.error('USDA API food details error:', error);
    throw error;
  }
}

/**
 * Convert USDA API food item to our internal format
 */
export function convertUSDAToInternalFormat(usdaFood: USDAFoodItem): USDAFood {
  // Extract nutrients
  const nutrients = new Map<number, number>();
  usdaFood.foodNutrients.forEach(nutrient => {
    nutrients.set(nutrient.nutrientId, nutrient.value);
  });

  // Get per 100g values
  const calories = nutrients.get(NUTRIENT_IDS.ENERGY) || 0;
  const protein = nutrients.get(NUTRIENT_IDS.PROTEIN) || 0;
  const carbs = nutrients.get(NUTRIENT_IDS.CARBS) || 0;
  const fat = nutrients.get(NUTRIENT_IDS.FAT) || 0;
  const fiber = nutrients.get(NUTRIENT_IDS.FIBER) || 0;
  const sugar = nutrients.get(NUTRIENT_IDS.SUGAR) || 0;
  const sodium = nutrients.get(NUTRIENT_IDS.SODIUM) || 0;

  // Determine food category based on macros
  const foodCategory = determineFoodCategory(protein, carbs, fat, usdaFood.description);

  return {
    fdc_id: usdaFood.fdcId,
    food_name: cleanFoodName(usdaFood.description),
    description: usdaFood.description,
    calories: Math.round(calories),
    protein: Math.round(protein * 10) / 10,
    carbs: Math.round(carbs * 10) / 10,
    fat: Math.round(fat * 10) / 10,
    fiber: Math.round(fiber * 10) / 10,
    sugar: Math.round(sugar * 10) / 10,
    sodium: Math.round(sodium),
    food_category: foodCategory,
    data: {
      brand_name: usdaFood.brandName,
      brand_owner: usdaFood.brandOwner,
      ingredients: usdaFood.ingredients,
      serving_size: usdaFood.servingSize,
      serving_unit: usdaFood.servingSizeUnit,
      nutrients: Object.fromEntries(nutrients),
      data_type: usdaFood.dataType
    }
  };
}

/**
 * Search for foods matching specific macro criteria
 */
export async function searchFoodsByMacros(
  minProtein?: number,
  maxCarbs?: number,
  maxFat?: number,
  category?: string
): Promise<USDAFood[]> {
  try {
    // Build search query based on category
    let searchQuery = category || 'food';
    
    // Search USDA database
    const searchResult = await searchUSDAFoods(searchQuery, 50);
    
    // Convert and filter results
    const foods = searchResult.foods
      .map(convertUSDAToInternalFormat)
      .filter(food => {
        if (minProtein && food.protein < minProtein) return false;
        if (maxCarbs && food.carbs > maxCarbs) return false;
        if (maxFat && food.fat > maxFat) return false;
        return true;
      });

    return foods;

  } catch (error) {
    console.error('Error searching foods by macros:', error);
    return [];
  }
}

/**
 * Get high-protein foods from USDA
 */
export async function getHighProteinFoodsFromUSDA(
  minProteinPer100g: number = 15,
  categories?: string[]
): Promise<USDAFood[]> {
  const allFoods: USDAFood[] = [];
  
  // Search terms for high-protein foods
  const searchTerms = categories || [
    'chicken breast',
    'turkey',
    'lean beef',
    'fish',
    'eggs',
    'greek yogurt',
    'cottage cheese',
    'tofu',
    'lentils',
    'beans'
  ];

  for (const term of searchTerms) {
    try {
      const result = await searchUSDAFoods(term, 10);
      const foods = result.foods
        .map(convertUSDAToInternalFormat)
        .filter(food => food.protein >= minProteinPer100g);
      
      allFoods.push(...foods);
    } catch (error) {
      console.error(`Error searching for ${term}:`, error);
    }
  }

  // Remove duplicates by FDC ID
  const uniqueFoods = Array.from(
    new Map(allFoods.map(food => [food.fdc_id, food])).values()
  );

  return uniqueFoods;
}

/**
 * Clean up food names from USDA
 */
function cleanFoodName(description: string): string {
  // Remove common USDA descriptors
  let cleaned = description
    .replace(/,\s*(raw|cooked|boiled|baked|grilled|roasted|steamed)/gi, '')
    .replace(/,\s*(with salt|without salt|salted|unsalted)/gi, '')
    .replace(/,\s*(enriched|fortified|whole|refined)/gi, '')
    .replace(/,\s*NFS$/i, '') // "Not Further Specified"
    .replace(/,\s*NS$/i, '')  // "Not Specified"
    .trim();
  
  // Capitalize first letter
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

/**
 * Determine food category based on macros and description
 */
function determineFoodCategory(
  protein: number,
  carbs: number,
  fat: number,
  description: string
): string {
  const desc = description.toLowerCase();
  
  // Check description for category hints
  if (desc.includes('chicken') || desc.includes('turkey')) return 'Poultry';
  if (desc.includes('beef') || desc.includes('steak')) return 'Beef';
  if (desc.includes('pork') || desc.includes('bacon')) return 'Pork';
  if (desc.includes('fish') || desc.includes('salmon') || desc.includes('tuna')) return 'Seafood';
  if (desc.includes('egg')) return 'Eggs';
  if (desc.includes('milk') || desc.includes('cheese') || desc.includes('yogurt')) return 'Dairy';
  if (desc.includes('bread') || desc.includes('rice') || desc.includes('pasta') || desc.includes('oat')) return 'Grains';
  if (desc.includes('apple') || desc.includes('banana') || desc.includes('berry') || desc.includes('orange')) return 'Fruits';
  if (desc.includes('broccoli') || desc.includes('spinach') || desc.includes('carrot') || desc.includes('lettuce')) return 'Vegetables';
  if (desc.includes('almond') || desc.includes('walnut') || desc.includes('cashew')) return 'Nuts';
  if (desc.includes('bean') || desc.includes('lentil') || desc.includes('chickpea')) return 'Legumes';
  if (desc.includes('oil') || desc.includes('butter')) return 'Oils';
  
  // Determine by macro profile
  if (protein > 20 && carbs < 5) return 'Protein';
  if (carbs > 70) return 'Grains';
  if (fat > 90) return 'Oils';
  if (protein > 10 && carbs < 10 && fat < 10) return 'Lean Protein';
  
  return 'Other';
}

/**
 * Cache USDA foods in local database for performance
 */
export async function cacheUSDAFood(
  supabaseClient: any,
  usdaFood: USDAFood
): Promise<void> {
  try {
    const { error } = await supabaseClient
      .from('usda_foods')
      .upsert({
        ...usdaFood,
        is_verified: true,
        updated_at: new Date().toISOString()
      })
      .eq('fdc_id', usdaFood.fdc_id);
    
    if (error) {
      console.error('Error caching USDA food:', error);
    }
  } catch (error) {
    console.error('Error caching food:', error);
  }
}