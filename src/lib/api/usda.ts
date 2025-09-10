import Constants from 'expo-constants';

// Prefer EXPO_PUBLIC_ env var, then app.json extra, then Updates manifest
const resolveUsdaApiKey = (): string | undefined => {
  const fromEnv = process.env.EXPO_PUBLIC_USDA_API_KEY;
  const fromExpoConfig = (Constants as any)?.expoConfig?.extra?.USDA_API_KEY;
  const fromManifest = (Constants as any)?.manifest?.extra?.USDA_API_KEY || (Constants as any)?.manifest2?.extra?.USDA_API_KEY;
  return fromEnv || fromExpoConfig || fromManifest;
};

const USDA_API_KEY = resolveUsdaApiKey();
const USDA_BASE_URL = 'https://api.nal.usda.gov/fdc/v1';

if (!USDA_API_KEY) {
  // Do not spam logs, but provide a helpful warning in dev
  console.warn('[USDA] API key not found. Set EXPO_PUBLIC_USDA_API_KEY or add { "USDA_API_KEY": "..." } under expo.extra in app.json.');
}

export interface USDAFood {
  fdcId: number;
  description: string;
  brandOwner?: string;
  brandName?: string;
  ingredients?: string;
  servingSize?: number;
  servingSizeUnit?: string;
  foodNutrients: USDANutrient[];
  foodCategory?: {
    description: string;
  };
}

export interface USDANutrient {
  nutrient: {
    id: number;
    number: string;
    name: string;
    rank?: number;
  };
  amount: number;
  unitName: string;
}

export interface FoodMacros {
  calories: number;
  protein: number; // grams
  carbs: number; // grams
  fat: number; // grams
}

export interface FoodSearchResult {
  fdcId: number;
  description: string;
  brandOwner?: string;
  brandName?: string;
  dataType: string;
  score: number;
}

/**
 * Search for foods in the USDA database with retry logic
 */
export async function searchFoods(query: string, pageSize: number = 25, retryCount: number = 0): Promise<FoodSearchResult[]> {
  const maxRetries = 3;
  const retryDelay = 1000 * (retryCount + 1); // Exponential backoff

  try {
    if (!USDA_API_KEY) {
      // Gracefully degrade to allow UI fallbacks (e.g., local foods)
      console.warn('[USDA] searchFoods called without API key. Returning empty results.');
      return [];
    }

    const cleanQuery = encodeURIComponent(query.trim());
    if (!cleanQuery) {
      throw new Error('Invalid search query');
    }

    const url = `${USDA_BASE_URL}/foods/search?api_key=${USDA_API_KEY}&query=${cleanQuery}&pageSize=${pageSize}&sortBy=dataType.keyword&dataType=Foundation,SR%20Legacy,Survey%20(FNDDS),Branded`;
    
    console.log(`🔍 Searching USDA API for: "${query}" (attempt ${retryCount + 1})`);
    console.log(`🔗 URL: ${url}`);
    
    // Create abort controller for timeout (React Native compatible)
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000); // 15 second timeout
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'User-Agent': 'HerculixApp/1.0',
      },
      signal: controller.signal
    });
    
    clearTimeout(timeoutId);
    
    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      console.error(`USDA API returned ${response.status}: ${errorText}`);
      
      // Check for widespread USDA outage indicators
      const isOutage = errorText.includes('all shards failed') || 
                      errorText.includes('Internal Server Error') ||
                      response.status === 502 || response.status === 503;
      
      // For known outages, skip retries and return empty results to allow fallback
      if (isOutage) {
        console.log(`🚫 USDA API outage detected (${response.status}). Skipping retries and allowing fallback.`);
        return [];
      }
      
      // Only retry on temporary server errors or rate limiting
      if ((response.status >= 500 || response.status === 429) && retryCount < maxRetries) {
        console.log(`🔄 Retrying USDA API search in ${retryDelay}ms...`);
        await new Promise(resolve => setTimeout(resolve, retryDelay));
        return searchFoods(query, pageSize, retryCount + 1);
      }
      
      throw new Error(`USDA API error: ${response.status} ${response.statusText}`);
    }
    
    const data = await response.json();
    console.log(`✅ USDA API returned ${data.foods?.length || 0} results for "${query}"`);
    
    if (!data.foods || data.foods.length === 0) {
      return [];
    }
    
    // Remove duplicates based on description and brand
    const seen = new Set<string>();
    const uniqueFoods = data.foods?.filter((food: any) => {
      const key = `${food.description.toLowerCase()}_${food.brandOwner?.toLowerCase() || ''}`;
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    }) || [];
    
    return uniqueFoods.map((food: any) => ({
      fdcId: food.fdcId,
      description: food.description,
      brandOwner: food.brandOwner,
      brandName: food.brandName,
      dataType: food.dataType,
      score: food.score || 0
    }));
  } catch (error: any) {
    console.error(`❌ USDA API search failed for "${query}":`, error?.message || String(error));
    
    // Only retry on network/timeout errors, not on API errors
    if (error.name === 'AbortError' || error.message.includes('Network request failed')) {
      if (retryCount < maxRetries) {
        console.log(`🔄 Retrying USDA API search due to network error in ${retryDelay}ms...`);
        await new Promise(resolve => setTimeout(resolve, retryDelay));
        return searchFoods(query, pageSize, retryCount + 1);
      }
    }
    
    // Return empty array for temporary outages instead of crashing
    if (error.message?.includes('temporarily unavailable')) {
      console.log(`⏳ USDA service outage detected, returning empty results for "${query}"`);
      return [];
    }
    
    throw error; // Re-throw other errors to be handled by the UI
  }
}



/**
 * Get detailed food information by FDC ID with retry logic
 */
export async function getFoodDetails(fdcId: number, retryCount: number = 0): Promise<USDAFood> {
  const maxRetries = 3;
  const retryDelay = 1000 * (retryCount + 1); // Exponential backoff

  try {
    if (!USDA_API_KEY) {
      throw new Error('[USDA] API key not available');
    }

    // Request common nutrients (Protein 1003, Fat 1004, Carbs 1005, Energy 1008, Sugars 2000, Fiber 1079, Sodium 1093)
    const url = `${USDA_BASE_URL}/food/${fdcId}?api_key=${USDA_API_KEY}`;
    
    console.log(`📋 Getting USDA food details for ID: ${fdcId} (attempt ${retryCount + 1})`);
    
    // Create abort controller for timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000); // 15 second timeout
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'User-Agent': 'HerculixApp/1.0',
      },
      signal: controller.signal
    });
    
    clearTimeout(timeoutId);
    
    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      console.error(`USDA API returned ${response.status}: ${errorText}`);
      
      // Retry on server errors (5xx) or rate limiting (429)
      if ((response.status >= 500 || response.status === 429) && retryCount < maxRetries) {
        console.log(`🔄 Retrying USDA food details in ${retryDelay}ms...`);
        await new Promise(resolve => setTimeout(resolve, retryDelay));
        return getFoodDetails(fdcId, retryCount + 1);
      }
      
      throw new Error(`USDA API error: ${response.status} ${response.statusText}`);
    }
    
    const data = await response.json();
    console.log(`✅ USDA API returned food details for ID: ${fdcId}`);
    console.log(`📋 Food details:`, {
      description: data.description,
      nutrientsCount: data.foodNutrients?.length || 0,
      nutrients: data.foodNutrients?.slice(0, 5).map(n => ({ id: n.nutrient?.id, name: n.nutrient?.name, amount: n.amount })) || []
    });
    
    return data;
  } catch (error: any) {
    console.error(`❌ USDA API food details failed for ID ${fdcId}:`, error?.message || String(error));
    
    // Only retry on network/timeout errors, not on API errors
    if (error.name === 'AbortError' || error.message.includes('Network request failed')) {
      if (retryCount < maxRetries) {
        console.log(`🔄 Retrying USDA food details due to network error in ${retryDelay}ms...`);
        await new Promise(resolve => setTimeout(resolve, retryDelay));
        return getFoodDetails(fdcId, retryCount + 1);
      }
    }
    
    throw error;
  }
}

/**
 * Calculate macros from USDA food nutrients
 */
export function calculateMacrosFromUSDA(food: USDAFood, servingGrams: number = 100): FoodMacros {
  const nutrients = food.foodNutrients;
  
  console.log('🔍 calculateMacrosFromUSDA called with:', {
    foodName: food.description,
    servingGrams,
    nutrientsCount: nutrients.length,
    nutrients: nutrients.map(n => ({ id: n.nutrient.id, name: n.nutrient.name, amount: n.amount }))
  });
  
  // USDA nutrient IDs (from actual API response):
  // 1008 = Energy (kcal) - this is the correct ID
  // 1003 = Protein (g) - this is the correct ID  
  // 1005 = Carbohydrate (g) - this is the correct ID
  // 1004 = Total lipid (fat) (g) - this is the correct ID
  // 1079 = Fiber (g)
  // 2000 = Sugars (g)
  // 1093 = Sodium (mg)
  
  const getNutrientAmount = (nutrientId: number): number => {
    const nutrient = nutrients.find(n => n.nutrient.id === nutrientId);
    const amount = nutrient ? nutrient.amount : 0;
    console.log(`  Nutrient ${nutrientId}: ${amount}`);
    return amount;
  };
  
  // Calculate per serving (default 100g, but can be adjusted)
  const factor = servingGrams / 100;
  
  const calories = Math.round(getNutrientAmount(1008) * factor);
  const protein = Math.round(getNutrientAmount(1003) * factor * 10) / 10;
  const carbs = Math.round(getNutrientAmount(1005) * factor * 10) / 10;
  const fat = Math.round(getNutrientAmount(1004) * factor * 10) / 10;
  
  const result = { calories, protein, carbs, fat };
  console.log('📊 calculateMacrosFromUSDA result:', result);
  
  return result;
}

/**
 * Get food suggestions based on user input description (USDA API only)
 */
export async function getFoodSuggestions(description: string): Promise<FoodSearchResult[]> {
  // Clean and parse the description
  const cleanDesc = description.toLowerCase().trim();
  
  if (!cleanDesc) {
    throw new Error('Description cannot be empty');
  }
  
  // Extract key terms for better search
  const searchTerms = [
    cleanDesc,
    // Add variations for common food terms
    ...extractFoodKeywords(cleanDesc)
  ];
  
  const allResults: FoodSearchResult[] = [];
  let hasSuccessfulSearch = false;
  
  // Search with multiple terms to get comprehensive results
  for (const term of searchTerms.slice(0, 3)) { // Limit to 3 searches
    try {
      const results = await searchFoods(term, 10);
      allResults.push(...results);
      hasSuccessfulSearch = true;
    } catch (error) {
      console.warn(`Failed to search for term: ${term}`, error);
      // Continue with other search terms
    }
  }
  
  if (!hasSuccessfulSearch) {
    throw new Error('USDA API search failed for all search terms');
  }
  
  // Remove duplicates and sort by relevance
  const uniqueResults = allResults.filter((food, index, self) => 
    index === self.findIndex(f => f.fdcId === food.fdcId)
  );
  
  return uniqueResults
    .sort((a, b) => (b.score || 0) - (a.score || 0))
    .slice(0, 15); // Return top 15 results
}

/**
 * Extract keywords from food description for better search
 */
function extractFoodKeywords(description: string): string[] {
  const keywords: string[] = [];
  
  // Common food variations and synonyms
  const foodMappings: { [key: string]: string[] } = {
    'chicken': ['chicken breast', 'chicken thigh', 'poultry'],
    'beef': ['ground beef', 'steak', 'hamburger'],
    'rice': ['white rice', 'brown rice', 'jasmine rice'],
    'bread': ['white bread', 'whole wheat bread', 'sourdough'],
    'milk': ['whole milk', '2% milk', 'skim milk'],
    'cheese': ['cheddar cheese', 'mozzarella cheese'],
    'egg': ['chicken egg', 'eggs'],
    'potato': ['baked potato', 'sweet potato'],
    'apple': ['red apple', 'green apple', 'gala apple'],
    'banana': ['ripe banana'],
    'yogurt': ['greek yogurt', 'plain yogurt'],
    'salmon': ['atlantic salmon', 'cooked salmon'],
    'tuna': ['canned tuna', 'yellowfin tuna']
  };
  
  // Check for mapped terms
  for (const [key, variations] of Object.entries(foodMappings)) {
    if (description.includes(key)) {
      keywords.push(...variations);
    }
  }
  
  // Extract brand names (common patterns)
  const brandPatterns = [
    /\b([A-Z][a-z]+)\s+(brand|®|™)/gi,
    /\b(McDonald's|KFC|Subway|Starbucks|Chipotle|Taco Bell)\b/gi
  ];
  
  brandPatterns.forEach(pattern => {
    const matches = description.match(pattern);
    if (matches) {
      keywords.push(...matches);
    }
  });
  
  return keywords;
}

// OpenAI functionality moved to separate wrapper to avoid WebSocket issues

/**
 * Estimate macros from user description using OpenAI (when USDA search fails)
 */
export async function estimateMacrosFromDescription(description: string, portionSize: string = 'medium'): Promise<FoodMacros> {
  console.log(`🍎 Estimating macros for: "${description}" (${portionSize} portion)`);
  
  // This function should ONLY use OpenAI for estimation when USDA search fails
  // It should NOT search USDA - that's what the search function does
  return await estimateMacrosWithOpenAI(description);
}

/**
 * Estimate macros with OpenAI
 */
import { estimateMacrosWithOpenAI as estimateMacrosWithOpenAIWrapper } from './openai';

async function estimateMacrosWithOpenAI(description: string): Promise<FoodMacros> {
  try {
    console.log(`🤖 Estimating macros with OpenAI for: "${description}"`);
    
    const macros = await estimateMacrosWithOpenAIWrapper(description);
    
    console.log(`✅ OpenAI estimation complete:`, macros);

    return {
      calories: Math.round(macros.calories),
      protein: Math.round(macros.protein * 10) / 10,
      carbs: Math.round(macros.carbs * 10) / 10,
      fat: Math.round(macros.fat * 10) / 10,
    };
  } catch (error) {
    console.error('❌ Failed to estimate macros with OpenAI:', error);
    throw error;
  }
}

/**
 * Calculate serving size in grams based on description and portion size
 */
function calculateServingSize(description: string, portionSize: string): number {
  const desc = description.toLowerCase();
  
  // Base serving sizes (in grams) for different food types
  let baseServing = 100; // Default 100g
  
  // Adjust base serving based on food type
  if (desc.includes('apple') || desc.includes('orange') || desc.includes('pear')) {
    baseServing = 150; // Medium fruit ~150g
  } else if (desc.includes('banana')) {
    baseServing = 120; // Medium banana ~120g
  } else if (desc.includes('egg')) {
    baseServing = 50; // Large egg ~50g
  } else if (desc.includes('chicken breast') || desc.includes('salmon') || desc.includes('steak')) {
    baseServing = 150; // Typical protein serving ~150g
  } else if (desc.includes('rice') || desc.includes('pasta')) {
    baseServing = 75; // Dry weight ~75g
  } else if (desc.includes('bread')) {
    baseServing = 30; // One slice ~30g
  } else if (desc.includes('milk')) {
    baseServing = 240; // 1 cup ~240ml
  } else if (desc.includes('yogurt')) {
    baseServing = 170; // Small container ~170g
  } else if (desc.includes('cheese')) {
    baseServing = 28; // 1 oz ~28g
  } else if (desc.includes('nuts') || desc.includes('almonds')) {
    baseServing = 28; // Small handful ~28g
  }
  
  // Extract specific quantities from description
  const quantityMatch = desc.match(/(\d+(?:\.\d+)?)\s*(cups?|ounces?|oz|grams?|g|lbs?|pounds?|slices?|pieces?|tbsp|tablespoons?|tsp|teaspoons?)/);
  if (quantityMatch) {
    const quantity = parseFloat(quantityMatch[1]);
    const unit = quantityMatch[2].toLowerCase();
    
    switch (unit) {
      case 'cup':
      case 'cups':
        if (desc.includes('rice') || desc.includes('pasta')) {
          return quantity * 185; // Cooked rice/pasta
        } else if (desc.includes('milk')) {
          return quantity * 240;
        } else {
          return quantity * 240; // Default cup measurement
        }
      case 'ounce':
      case 'ounces':
      case 'oz':
        return quantity * 28.35;
      case 'gram':
      case 'grams':
      case 'g':
        return quantity;
      case 'lb':
      case 'lbs':
      case 'pound':
      case 'pounds':
        return quantity * 453.592;
      case 'slice':
      case 'slices':
        return quantity * 30; // Average slice weight
      case 'piece':
      case 'pieces':
        return quantity * baseServing;
      case 'tbsp':
      case 'tablespoon':
      case 'tablespoons':
        return quantity * 15;
      case 'tsp':
      case 'teaspoon':
      case 'teaspoons':
        return quantity * 5;
    }
  }
  
  // Portion size multipliers
  const portionMultipliers: { [key: string]: number } = {
    'small': 0.7,
    'medium': 1.0,
    'large': 1.3,
    'extra large': 1.6,
    'huge': 2.0
  };
  
  const multiplier = portionMultipliers[portionSize.toLowerCase()] || 1.0;
  return Math.round(baseServing * multiplier);
}

 