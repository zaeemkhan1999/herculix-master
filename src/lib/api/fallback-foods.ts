// Fallback food database for when USDA API is unavailable
export interface FallbackFood {
  id: string;
  name: string;
  calories: number; // per 100g
  protein: number; // grams per 100g
  carbs: number; // grams per 100g
  fat: number; // grams per 100g
  category: string;
}

export const COMMON_FOODS: FallbackFood[] = [
  // Proteins
  { id: 'chicken-breast', name: 'Chicken Breast (skinless)', calories: 165, protein: 31, carbs: 0, fat: 3.6, category: 'Meat' },
  { id: 'ground-beef', name: 'Ground Beef (85% lean)', calories: 217, protein: 26, carbs: 0, fat: 11, category: 'Meat' },
  { id: 'salmon', name: 'Salmon (Atlantic)', calories: 208, protein: 25, carbs: 0, fat: 12, category: 'Fish' },
  { id: 'eggs', name: 'Eggs (whole)', calories: 155, protein: 13, carbs: 1.1, fat: 11, category: 'Protein' },
  { id: 'tuna', name: 'Tuna (canned in water)', calories: 128, protein: 28, carbs: 0, fat: 1.3, category: 'Fish' },
  
  // Carbohydrates
  { id: 'white-rice', name: 'White Rice (cooked)', calories: 130, protein: 2.7, carbs: 28, fat: 0.3, category: 'Grains' },
  { id: 'brown-rice', name: 'Brown Rice (cooked)', calories: 112, protein: 2.6, carbs: 23, fat: 0.9, category: 'Grains' },
  { id: 'oats', name: 'Oats (dry)', calories: 389, protein: 17, carbs: 66, fat: 6.9, category: 'Grains' },
  { id: 'quinoa', name: 'Quinoa (cooked)', calories: 120, protein: 4.4, carbs: 22, fat: 1.9, category: 'Grains' },
  { id: 'sweet-potato', name: 'Sweet Potato (baked)', calories: 90, protein: 2, carbs: 21, fat: 0.1, category: 'Vegetables' },
  { id: 'banana', name: 'Banana', calories: 89, protein: 1.1, carbs: 23, fat: 0.3, category: 'Fruits' },
  { id: 'apple', name: 'Apple', calories: 52, protein: 0.3, carbs: 14, fat: 0.2, category: 'Fruits' },
  
  // Fats
  { id: 'avocado', name: 'Avocado', calories: 160, protein: 2, carbs: 9, fat: 15, category: 'Fats' },
  { id: 'olive-oil', name: 'Olive Oil', calories: 884, protein: 0, carbs: 0, fat: 100, category: 'Fats' },
  { id: 'almonds', name: 'Almonds', calories: 579, protein: 21, carbs: 22, fat: 50, category: 'Nuts' },
  { id: 'peanut-butter', name: 'Peanut Butter', calories: 588, protein: 25, carbs: 20, fat: 50, category: 'Nuts' },
  
  // Dairy
  { id: 'milk-whole', name: 'Whole Milk', calories: 61, protein: 3.2, carbs: 4.8, fat: 3.3, category: 'Dairy' },
  { id: 'greek-yogurt', name: 'Greek Yogurt (plain)', calories: 59, protein: 10, carbs: 3.6, fat: 0.4, category: 'Dairy' },
  { id: 'cheese-cheddar', name: 'Cheddar Cheese', calories: 403, protein: 25, carbs: 1.3, fat: 33, category: 'Dairy' },
  
  // Vegetables
  { id: 'broccoli', name: 'Broccoli', calories: 34, protein: 2.8, carbs: 7, fat: 0.4, category: 'Vegetables' },
  { id: 'spinach', name: 'Spinach', calories: 23, protein: 2.9, carbs: 3.6, fat: 0.4, category: 'Vegetables' },
  { id: 'carrots', name: 'Carrots', calories: 41, protein: 0.9, carbs: 10, fat: 0.2, category: 'Vegetables' },
  
  // Common foods
  { id: 'bread-whole-wheat', name: 'Whole Wheat Bread', calories: 247, protein: 13, carbs: 41, fat: 4.2, category: 'Grains' },
  { id: 'pasta', name: 'Pasta (cooked)', calories: 131, protein: 5, carbs: 25, fat: 1.1, category: 'Grains' },
];

export function searchFallbackFoods(query: string): FallbackFood[] {
  const searchTerm = query.toLowerCase().trim();
  
  if (!searchTerm) return [];
  
  return COMMON_FOODS.filter(food => 
    food.name.toLowerCase().includes(searchTerm) ||
    food.category.toLowerCase().includes(searchTerm)
  ).slice(0, 10); // Return top 10 matches
}

export function getFallbackFoodById(id: string): FallbackFood | null {
  return COMMON_FOODS.find(food => food.id === id) || null;
} 