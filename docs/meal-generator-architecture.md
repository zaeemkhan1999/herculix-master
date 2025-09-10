# Meal Generator v2 Architecture

## Overview

The meal generator has been rebuilt as a serverless backend system using Supabase Edge Functions, replacing the previous client-side implementation. This provides better performance, scalability, and maintainability.

## Architecture Diagram

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│   Mobile App    │────▶│  Edge Function   │────▶│   PostgreSQL    │
│  (React Native) │     │ (meal-generator) │     │   Database      │
└─────────────────┘     └──────────────────┘     └─────────────────┘
         │                       │                         │
         │                       │                         ├── usda_foods
         │                       │                         ├── meal_templates
         │                       │                         ├── meal_plans
         │                       │                         ├── meal_plan_items
         │                       │                         └── meal_plan_foods
         │                       │
         └── API Request ────────┘
             (JSON Config)
```

## Key Components

### 1. Database Schema (PostgreSQL)

#### Core Tables:
- **usda_foods**: Cache for USDA FoodData Central foods
  - Dynamically populated from API calls
  - Full-text search enabled
  - Indexed for performance
  - Reduces API calls for common foods

- **meal_templates**: Optional meal templates
  - Fallback option if AI generation fails
  - Examples for meal structure
  - No longer primary generation method

- **meal_plans**: User's generated meal plans
  - Stores plan metadata and configuration
  - Tracks status (active, completed, etc.)

- **meal_plan_items**: Individual meals within plans
  - Day number, meal type, timing
  - Macro totals per meal

- **meal_plan_foods**: Normalized food items
  - Links to USDA foods or custom entries
  - Exact portions and calculated macros

### 2. Edge Function (Deno/TypeScript)

Located in `supabase/functions/meal-generator/`

#### Core Modules:
- **index.ts**: HTTP endpoint and orchestration
- **lib/macros.ts**: Macro calculations and optimization
- **lib/structure.ts**: Meal timing and structure generation
- **lib/templates.ts**: Template management and meal building
- **lib/usda.ts**: Food database queries and caching

#### Key Features:
- Input validation with Zod
- AI-powered meal generation with GPT-4
- Real-time USDA FoodData Central integration
- Intelligent portion optimization
- Dynamic food caching
- Dietary restriction filtering
- Workout-aware meal timing

### 3. Client Integration

Located in `src/lib/nutrition/mealPlanGeneratorClient.ts`

#### Functions:
- `generateMealPlan()`: Calls edge function
- `fetchMealPlan()`: Retrieves saved plans
- `scheduleMealsFromPlan()`: Schedules meals to calendar
- Helper functions for calorie/macro calculations

## Data Flow

1. **User Input** → Mobile app collects:
   - Body stats (weight, height, age)
   - Goals (muscle gain, fat loss)
   - Preferences (meals/day, restrictions)
   - Training schedule

2. **API Request** → App sends config to edge function:
   ```typescript
   {
     durationDays: 7,
     mealsPerDay: 6,
     targetCalories: 2800,
     targetProtein: 200,
     targetCarbs: 350,
     targetFat: 78,
     dietaryRestrictions: ["gluten_free"],
     mealTimingStrategy: "late_training",
     trainingDays: [1, 3, 5],
     userStats: { ... }
   }
   ```

3. **Processing** → Edge function:
   - Validates and optimizes macros
   - Builds meal structure with timing
   - **GPT-4 generates creative meal ideas**
   - **USDA API provides real food data**
   - **AI adjusts portions to match targets**
   - Caches new foods for performance
   - Saves to database

4. **Response** → Returns complete meal plan:
   ```typescript
   {
     plan_id: "uuid",
     days: [{
       day: 1,
       meals: [{
         meal_name: "High Protein Breakfast",
         foods: [...],
         meal_totals: { ... }
       }]
     }]
   }
   ```

## Performance Optimizations

1. **Database**:
   - Indexed searches on food names
   - Caches USDA foods after first lookup
   - Batch inserts for meal items

2. **Edge Function**:
   - Smart caching reduces USDA API calls
   - Parallel food searches
   - Efficient GPT prompts minimize tokens

3. **Client**:
   - Removed 800+ lines of logic
   - Reduced bundle size by ~50KB
   - Faster initial load

4. **External APIs**:
   - USDA: Batch searches, local caching
   - OpenAI: Optimized prompts, JSON mode
   - Rate limiting and retry logic

## Security

- Row Level Security (RLS) on all tables
- User can only access their own data
- Service role key only in edge function
- Input validation at every layer

## Monitoring

1. **Supabase Dashboard**:
   - Function invocations
   - Error rates
   - Response times

2. **Database Metrics**:
   - Query performance
   - Table sizes
   - Index usage

3. **Application Logs**:
   - Structured logging in edge function
   - Client-side error tracking

## Deployment

### Database Migrations:
```bash
supabase db push
```

### Edge Function:
```bash
supabase functions deploy meal-generator
```

### Environment Variables:
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `USDA_API_KEY` - Get free key at https://fdc.nal.usda.gov/api-key-signup.html
- `OPENAI_API_KEY` - From https://platform.openai.com/api-keys

## Future Enhancements

1. **Enhanced AI Features**:
   - Recipe generation with step-by-step photos
   - Meal variations based on leftovers
   - Cultural cuisine preferences
   - Seasonal ingredient awareness

2. **Advanced Features**:
   - Grocery list with store aisle mapping
   - Meal prep video generation
   - Restaurant alternatives with similar macros
   - Barcode scanning for custom foods

3. **Performance**:
   - Redis caching for USDA lookups
   - Pre-generated meal suggestions
   - Regional USDA database mirrors

## Migration Guide

For existing users with meal plans:
1. Run `scripts/migrate-existing-meal-plans.ts`
2. Validates data integrity
3. Preserves all meal history
4. Zero downtime migration