// USDA food database utilities

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';
import { USDAFood } from '../types.ts';

/**
 * Search USDA foods by query
 */
export async function searchUSDAFoods(
  supabaseClient: ReturnType<typeof createClient>,
  query: string,
  limit: number = 10
): Promise<USDAFood[]> {
  // Use full text search on description
  const { data, error } = await supabaseClient
    .from('usda_foods')
    .select('*')
    .textSearch('description', query, {
      type: 'websearch',
      config: 'english'
    })
    .limit(limit);
  
  if (error) {
    console.error('Failed to search USDA foods:', error);
    return [];
  }
  
  return data as USDAFood[];
}

/**
 * Get foods by category
 */
export async function getFoodsByCategory(
  supabaseClient: ReturnType<typeof createClient>,
  categories: string[],
  limit: number = 50
): Promise<USDAFood[]> {
  const { data, error } = await supabaseClient
    .from('usda_foods')
    .select('*')
    .in('food_category', categories)
    .limit(limit);
  
  if (error) {
    console.error('Failed to get foods by category:', error);
    return [];
  }
  
  return data as USDAFood[];
}

/**
 * Get food by FDC ID
 */
export async function getFoodByFdcId(
  supabaseClient: ReturnType<typeof createClient>,
  fdcId: number
): Promise<USDAFood | null> {
  const { data, error } = await supabaseClient
    .from('usda_foods')
    .select('*')
    .eq('fdc_id', fdcId)
    .single();
  
  if (error) {
    console.error(`Failed to get food ${fdcId}:`, error);
    return null;
  }
  
  return data as USDAFood;
}

/**
 * Get multiple foods by FDC IDs (batch fetch)
 */
export async function getFoodsByFdcIds(
  supabaseClient: ReturnType<typeof createClient>,
  fdcIds: number[]
): Promise<Map<number, USDAFood>> {
  if (fdcIds.length === 0) {
    return new Map();
  }
  
  const { data, error } = await supabaseClient
    .from('usda_foods')
    .select('*')
    .in('fdc_id', fdcIds);
  
  if (error) {
    console.error('Failed to get foods by IDs:', error);
    return new Map();
  }
  
  const foodMap = new Map<number, USDAFood>();
  (data || []).forEach(food => {
    foodMap.set(food.fdc_id, food as USDAFood);
  });
  
  return foodMap;
}

/**
 * Find similar foods (for substitutions)
 */
export async function findSimilarFoods(
  supabaseClient: ReturnType<typeof createClient>,
  food: USDAFood,
  limit: number = 5
): Promise<USDAFood[]> {
  // Find foods in same category with similar macro profile
  const { data, error } = await supabaseClient
    .from('usda_foods')
    .select('*')
    .eq('food_category', food.food_category)
    .neq('fdc_id', food.fdc_id)
    .gte('protein', food.protein * 0.7)
    .lte('protein', food.protein * 1.3)
    .gte('calories', food.calories * 0.8)
    .lte('calories', food.calories * 1.2)
    .limit(limit);
  
  if (error) {
    console.error('Failed to find similar foods:', error);
    return [];
  }
  
  return data as USDAFood[];
}

/**
 * Get high-protein foods for meal building
 */
export async function getHighProteinFoods(
  supabaseClient: ReturnType<typeof createClient>,
  minProteinPer100g: number = 15,
  categories?: string[]
): Promise<USDAFood[]> {
  let query = supabaseClient
    .from('usda_foods')
    .select('*')
    .gte('protein', minProteinPer100g)
    .order('protein', { ascending: false })
    .limit(20);
  
  if (categories && categories.length > 0) {
    query = query.in('food_category', categories);
  }
  
  const { data, error } = await query;
  
  if (error) {
    console.error('Failed to get high protein foods:', error);
    return [];
  }
  
  return data as USDAFood[];
}

/**
 * Validate if foods meet dietary restrictions
 */
export function filterByDietaryRestrictions(
  foods: USDAFood[],
  restrictions: string[]
): USDAFood[] {
  if (restrictions.length === 0) {
    return foods;
  }
  
  return foods.filter(food => {
    const foodNameLower = food.food_name.toLowerCase();
    const descriptionLower = food.description.toLowerCase();
    
    for (const restriction of restrictions) {
      const restrictionLower = restriction.toLowerCase();
      
      switch (restrictionLower) {
        case 'vegetarian':
          if (['Beef', 'Poultry', 'Pork', 'Seafood'].includes(food.food_category)) {
            return false;
          }
          break;
          
        case 'vegan':
          if (['Beef', 'Poultry', 'Pork', 'Seafood', 'Dairy', 'Eggs'].includes(food.food_category)) {
            return false;
          }
          break;
          
        case 'gluten_free':
          if (foodNameLower.includes('wheat') || foodNameLower.includes('bread') || 
              foodNameLower.includes('pasta') || descriptionLower.includes('wheat')) {
            return false;
          }
          break;
          
        case 'dairy_free':
          if (food.food_category === 'Dairy' || foodNameLower.includes('milk') || 
              foodNameLower.includes('cheese') || foodNameLower.includes('yogurt')) {
            return false;
          }
          break;
          
        case 'nut_free':
          if (food.food_category === 'Nuts' || foodNameLower.includes('nut') || 
              foodNameLower.includes('almond') || foodNameLower.includes('walnut')) {
            return false;
          }
          break;
      }
    }
    
    return true;
  });
}

/**
 * Cache frequently used foods in memory (for performance)
 */
const foodCache = new Map<number, USDAFood>();
const CACHE_TTL = 3600000; // 1 hour
const cacheTimestamps = new Map<number, number>();

export async function getCachedFood(
  supabaseClient: ReturnType<typeof createClient>,
  fdcId: number
): Promise<USDAFood | null> {
  const now = Date.now();
  const cachedTimestamp = cacheTimestamps.get(fdcId);
  
  // Check if cached and not expired
  if (foodCache.has(fdcId) && cachedTimestamp && (now - cachedTimestamp) < CACHE_TTL) {
    return foodCache.get(fdcId)!;
  }
  
  // Fetch from database
  const food = await getFoodByFdcId(supabaseClient, fdcId);
  if (food) {
    foodCache.set(fdcId, food);
    cacheTimestamps.set(fdcId, now);
  }
  
  return food;
}

/**
 * Bulk cache foods
 */
export async function bulkCacheFoods(
  supabaseClient: ReturnType<typeof createClient>,
  fdcIds: number[]
): Promise<void> {
  const uncachedIds = fdcIds.filter(id => !foodCache.has(id));
  if (uncachedIds.length === 0) return;
  
  const foods = await getFoodsByFdcIds(supabaseClient, uncachedIds);
  const now = Date.now();
  
  foods.forEach((food, fdcId) => {
    foodCache.set(fdcId, food);
    cacheTimestamps.set(fdcId, now);
  });
}