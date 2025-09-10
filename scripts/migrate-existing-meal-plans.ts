// Migration script to convert existing meal plan JSON data to normalized tables
// Run this after applying the new database schema

import { createClient } from '@supabase/supabase-js';

// Configuration
const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const BATCH_SIZE = 100;

// Initialize Supabase client
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

interface MealPlanItem {
  id: string;
  meal_plan_id: string;
  ingredients: any[];
}

interface FoodIngredient {
  food_name?: string;
  usda_id?: string;
  fdc_id?: number;
  portion?: number;
  serving_size?: number;
  calories?: number;
  protein?: number;
  carbs?: number;
  fat?: number;
  fiber?: number;
  sugar?: number;
  sodium?: number;
}

async function migrateMealPlans() {
  console.log('🚀 Starting meal plan migration...');
  
  try {
    // Step 1: Get all meal plan items with ingredients
    console.log('📋 Fetching meal plan items...');
    const { data: mealItems, error: fetchError } = await supabase
      .from('meal_plan_items')
      .select('id, meal_plan_id, ingredients')
      .not('ingredients', 'is', null)
      .order('created_at');
    
    if (fetchError) {
      throw new Error(`Failed to fetch meal items: ${fetchError.message}`);
    }
    
    if (!mealItems || mealItems.length === 0) {
      console.log('✅ No meal items to migrate');
      return;
    }
    
    console.log(`📊 Found ${mealItems.length} meal items to migrate`);
    
    // Step 2: Process in batches
    let migratedCount = 0;
    let errorCount = 0;
    
    for (let i = 0; i < mealItems.length; i += BATCH_SIZE) {
      const batch = mealItems.slice(i, i + BATCH_SIZE);
      console.log(`\n🔄 Processing batch ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(mealItems.length / BATCH_SIZE)}`);
      
      const mealFoodsToInsert = [];
      
      for (const item of batch) {
        try {
          // Parse ingredients JSON
          const ingredients = Array.isArray(item.ingredients) ? item.ingredients : [];
          
          if (ingredients.length === 0) {
            console.log(`  ⚠️ Skipping item ${item.id} - no ingredients`);
            continue;
          }
          
          // Convert each ingredient to meal_plan_foods record
          ingredients.forEach((ingredient: FoodIngredient, index: number) => {
            // Try to determine FDC ID
            let fdcId: number | null = null;
            
            if (ingredient.fdc_id) {
              fdcId = ingredient.fdc_id;
            } else if (ingredient.usda_id) {
              // Try to parse USDA ID as number
              const parsed = parseInt(ingredient.usda_id);
              if (!isNaN(parsed)) {
                fdcId = parsed;
              }
            }
            
            // Calculate portion
            const portionGrams = ingredient.portion || ingredient.serving_size || 100;
            
            // Create meal food record
            const mealFood = {
              meal_item_id: item.id,
              usda_fdc_id: fdcId,
              custom_food_name: fdcId ? null : (ingredient.food_name || 'Unknown Food'),
              portion_grams: portionGrams,
              portion_unit: 'g',
              calories: ingredient.calories || 0,
              protein: ingredient.protein || 0,
              carbs: ingredient.carbs || 0,
              fat: ingredient.fat || 0,
              fiber: ingredient.fiber || 0,
              sugar: ingredient.sugar || 0,
              sodium: ingredient.sodium || 0,
              sort_order: index
            };
            
            mealFoodsToInsert.push(mealFood);
          });
          
          migratedCount++;
        } catch (error) {
          console.error(`  ❌ Error processing item ${item.id}:`, error);
          errorCount++;
        }
      }
      
      // Insert batch of meal foods
      if (mealFoodsToInsert.length > 0) {
        console.log(`  💾 Inserting ${mealFoodsToInsert.length} food items...`);
        
        const { error: insertError } = await supabase
          .from('meal_plan_foods')
          .insert(mealFoodsToInsert);
        
        if (insertError) {
          console.error('  ❌ Batch insert error:', insertError);
          errorCount += batch.length;
        } else {
          console.log(`  ✅ Batch inserted successfully`);
        }
      }
    }
    
    // Step 3: Summary
    console.log('\n📊 Migration Summary:');
    console.log(`  ✅ Successfully migrated: ${migratedCount} meal items`);
    console.log(`  ❌ Errors encountered: ${errorCount} meal items`);
    
    // Step 4: Optional - Clear ingredients JSON from meal_plan_items
    const shouldClearJson = process.argv.includes('--clear-json');
    if (shouldClearJson) {
      console.log('\n🧹 Clearing ingredients JSON from meal_plan_items...');
      
      const { error: updateError } = await supabase
        .from('meal_plan_items')
        .update({ ingredients: null })
        .not('ingredients', 'is', null);
      
      if (updateError) {
        console.error('❌ Failed to clear ingredients JSON:', updateError);
      } else {
        console.log('✅ Ingredients JSON cleared successfully');
      }
    } else {
      console.log('\n💡 To clear the ingredients JSON after migration, run with --clear-json flag');
    }
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

// Validation function to check migration success
async function validateMigration() {
  console.log('\n🔍 Validating migration...');
  
  // Check if meal_plan_foods has data
  const { count: foodCount, error: countError } = await supabase
    .from('meal_plan_foods')
    .select('*', { count: 'exact', head: true });
  
  if (countError) {
    console.error('❌ Failed to count meal_plan_foods:', countError);
    return;
  }
  
  console.log(`📊 Total meal_plan_foods records: ${foodCount}`);
  
  // Sample check - get a few records
  const { data: sampleFoods, error: sampleError } = await supabase
    .from('meal_plan_foods')
    .select('*')
    .limit(5);
  
  if (sampleError) {
    console.error('❌ Failed to fetch sample foods:', sampleError);
    return;
  }
  
  console.log('\n📋 Sample migrated records:');
  sampleFoods?.forEach((food, index) => {
    console.log(`  ${index + 1}. ${food.custom_food_name || `USDA #${food.usda_fdc_id}`} - ${food.portion_grams}g`);
  });
}

// Run migration
async function main() {
  console.log('🏃 Meal Plan Migration Script');
  console.log('=============================\n');
  
  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
    console.error('❌ Missing environment variables: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
    process.exit(1);
  }
  
  await migrateMealPlans();
  await validateMigration();
  
  console.log('\n✅ Migration completed!');
}

// Execute
main().catch(console.error);