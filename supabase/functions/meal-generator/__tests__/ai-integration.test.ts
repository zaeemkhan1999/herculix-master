// Tests for AI-powered meal generation

import { assertEquals, assertExists } from 'https://deno.land/std@0.168.0/testing/asserts.ts';

// Mock the fetch function for testing
const originalFetch = globalThis.fetch;

Deno.test('USDA API - search foods', async () => {
  // Mock USDA API response
  globalThis.fetch = async (url: string | URL | Request) => {
    if (url.toString().includes('api.nal.usda.gov')) {
      return new Response(JSON.stringify({
        totalHits: 2,
        currentPage: 1,
        totalPages: 1,
        foods: [
          {
            fdcId: 170567,
            description: 'Chicken, broilers or fryers, breast, meat only, cooked, roasted',
            dataType: 'Foundation',
            foodNutrients: [
              { nutrientId: 1008, nutrientName: 'Energy', value: 165, unitName: 'kcal' },
              { nutrientId: 1003, nutrientName: 'Protein', value: 31, unitName: 'g' },
              { nutrientId: 1005, nutrientName: 'Carbohydrate', value: 0, unitName: 'g' },
              { nutrientId: 1004, nutrientName: 'Total lipid (fat)', value: 3.6, unitName: 'g' }
            ]
          }
        ]
      }), { status: 200 });
    }
    return new Response('Not found', { status: 404 });
  };

  // Import after mocking
  const { searchUSDAFoods } = await import('../lib/usda-api.ts');
  
  const result = await searchUSDAFoods('chicken breast');
  
  assertEquals(result.totalHits, 2);
  assertEquals(result.foods.length, 1);
  assertEquals(result.foods[0].fdcId, 170567);
  
  // Restore original fetch
  globalThis.fetch = originalFetch;
});

Deno.test('OpenAI GPT - meal generation prompt', async () => {
  // Mock OpenAI API response
  globalThis.fetch = async (url: string | URL | Request) => {
    if (url.toString().includes('api.openai.com')) {
      return new Response(JSON.stringify({
        choices: [{
          message: {
            content: JSON.stringify({
              meal_name: 'Protein-Packed Breakfast Bowl',
              foods: [
                { name: 'egg whites', portion_grams: 200, search_query: 'egg white raw' },
                { name: 'oatmeal', portion_grams: 80, search_query: 'oats rolled regular' },
                { name: 'blueberries', portion_grams: 100 },
                { name: 'almond butter', portion_grams: 20 }
              ],
              prep_instructions: 'Cook oats with water. Scramble egg whites. Top with berries and almond butter.',
              timing_notes: 'Perfect morning meal to kickstart metabolism.'
            })
          }
        }]
      }), { status: 200 });
    }
    return originalFetch(url);
  };

  // Set mock environment variable
  Deno.env.set('OPENAI_API_KEY', 'test-key');
  
  // Test would continue with actual function calls
  // For now, just verify the mock works
  const response = await fetch('https://api.openai.com/v1/chat/completions');
  const data = await response.json();
  
  assertExists(data.choices);
  assertEquals(data.choices[0].message.content.includes('Protein-Packed'), true);
  
  // Cleanup
  globalThis.fetch = originalFetch;
  Deno.env.delete('OPENAI_API_KEY');
});

Deno.test('Food matching - USDA to internal format conversion', async () => {
  const { convertUSDAToInternalFormat } = await import('../lib/usda-api.ts');
  
  const usdaFood = {
    fdcId: 170567,
    description: 'Chicken, broilers or fryers, breast, meat only, cooked, roasted',
    dataType: 'Foundation',
    foodNutrients: [
      { nutrientId: 1008, nutrientName: 'Energy', value: 165, unitName: 'kcal', nutrientNumber: '208' },
      { nutrientId: 1003, nutrientName: 'Protein', value: 31, unitName: 'g', nutrientNumber: '203' },
      { nutrientId: 1005, nutrientName: 'Carbohydrate', value: 0, unitName: 'g', nutrientNumber: '205' },
      { nutrientId: 1004, nutrientName: 'Total lipid (fat)', value: 3.6, unitName: 'g', nutrientNumber: '204' },
      { nutrientId: 1079, nutrientName: 'Fiber', value: 0, unitName: 'g', nutrientNumber: '291' },
      { nutrientId: 1093, nutrientName: 'Sodium', value: 74, unitName: 'mg', nutrientNumber: '307' }
    ]
  };
  
  const result = convertUSDAToInternalFormat(usdaFood);
  
  assertEquals(result.fdc_id, 170567);
  assertEquals(result.food_name, 'Chicken');
  assertEquals(result.calories, 165);
  assertEquals(result.protein, 31);
  assertEquals(result.carbs, 0);
  assertEquals(result.fat, 3.6);
  assertEquals(result.sodium, 74);
  assertEquals(result.food_category, 'Poultry');
});

Deno.test('Macro calculations for AI-suggested portions', () => {
  const foods = [
    { name: 'Chicken Breast', calories: 165, protein: 31, carbs: 0, fat: 3.6 },
    { name: 'Brown Rice', calories: 112, protein: 2.6, carbs: 23.5, fat: 0.9 },
    { name: 'Broccoli', calories: 34, protein: 2.8, carbs: 6.6, fat: 0.4 }
  ];
  
  const portions = [150, 200, 150]; // grams
  
  const totals = foods.reduce((acc, food, i) => {
    const multiplier = portions[i] / 100;
    return {
      calories: acc.calories + (food.calories * multiplier),
      protein: acc.protein + (food.protein * multiplier),
      carbs: acc.carbs + (food.carbs * multiplier),
      fat: acc.fat + (food.fat * multiplier)
    };
  }, { calories: 0, protein: 0, carbs: 0, fat: 0 });
  
  // Expected: 247.5 + 224 + 51 = 522.5 calories
  assertEquals(Math.round(totals.calories), 523);
  assertEquals(Math.round(totals.protein), 55); // 46.5 + 5.2 + 4.2
  assertEquals(Math.round(totals.carbs), 57); // 0 + 47 + 9.9
  assertEquals(Math.round(totals.fat), 8); // 5.4 + 1.8 + 0.6
});

Deno.test('Dietary restriction filtering', async () => {
  const { filterByDietaryRestrictions } = await import('../lib/usda.ts');
  
  const foods = [
    { fdc_id: 1, food_name: 'Chicken Breast', description: 'Chicken meat', food_category: 'Poultry' },
    { fdc_id: 2, food_name: 'Tofu', description: 'Soybean curd', food_category: 'Soy' },
    { fdc_id: 3, food_name: 'Milk', description: 'Dairy milk', food_category: 'Dairy' },
    { fdc_id: 4, food_name: 'Almonds', description: 'Tree nuts', food_category: 'Nuts' }
  ] as any[];
  
  // Test vegetarian filter
  const vegetarianFoods = filterByDietaryRestrictions(foods, ['vegetarian']);
  assertEquals(vegetarianFoods.length, 3); // Excludes chicken
  assertEquals(vegetarianFoods.some(f => f.food_category === 'Poultry'), false);
  
  // Test vegan filter
  const veganFoods = filterByDietaryRestrictions(foods, ['vegan']);
  assertEquals(veganFoods.length, 2); // Only tofu and almonds
  assertEquals(veganFoods.every(f => f.fdc_id === 2 || f.fdc_id === 4), true);
  
  // Test nut-free filter
  const nutFreeFoods = filterByDietaryRestrictions(foods, ['nut_free']);
  assertEquals(nutFreeFoods.length, 3); // Excludes almonds
  assertEquals(nutFreeFoods.some(f => f.food_category === 'Nuts'), false);
});