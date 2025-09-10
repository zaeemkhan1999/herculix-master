# Meal Generator Edge Function

AI-powered meal plan generation using USDA FoodData Central and OpenAI GPT-4.

## Features

- **Real-time USDA Food Search**: Access to 1M+ foods from USDA FoodData Central
- **AI-Powered Meal Creation**: GPT-4 generates creative, personalized meals
- **Precise Macro Matching**: Intelligent portion adjustment to hit targets
- **Smart Caching**: Frequently used foods cached for performance
- **Dietary Restrictions**: Filters foods based on user preferences
- **Training-Aware**: Optimizes pre/post-workout nutrition

## Environment Variables

Required environment variables:

```bash
# USDA FoodData Central API
USDA_API_KEY=your_usda_api_key

# OpenAI API for GPT-4
OPENAI_API_KEY=your_openai_api_key
```

## API Endpoints

### Generate Meal Plan

```typescript
POST /meal-generator

Headers:
- Authorization: Bearer <user_jwt_token>

Body:
{
  "durationDays": 7,
  "mealsPerDay": 6,
  "targetCalories": 2800,
  "targetProtein": 200,
  "targetCarbs": 350,
  "targetFat": 78,
  "dietaryRestrictions": ["gluten_free"],
  "mealTimingStrategy": "late_training",
  "trainingDays": [1, 3, 5],
  "userStats": {
    "weight_kg": 80,
    "height_cm": 180,
    "age": 25,
    "gender": "male",
    "fitness_level": "intermediate"
  },
  "goalType": "muscle_gain"
}

Response:
{
  "plan_id": "uuid",
  "days": [{
    "day": 1,
    "date": "2024-01-30",
    "is_training_day": true,
    "meals": [{
      "meal_name": "High-Protein Power Breakfast",
      "meal_type": "breakfast",
      "time": "08:00",
      "foods": [{
        "fdc_id": 173424,
        "food_name": "Egg Whites",
        "portion_grams": 200,
        "calories": 108,
        "protein": 21.8,
        "carbs": 1.4,
        "fat": 0.3
      }],
      "meal_totals": {
        "calories": 550,
        "protein": 45,
        "carbs": 60,
        "fat": 15
      },
      "prep_instructions": "...",
      "timing_notes": "..."
    }]
  }]
}
```

## How It Works

1. **Meal Structure Generation**: Creates optimal meal timing based on training schedule
2. **AI Meal Creation**: GPT-4 suggests meals matching macro targets and preferences
3. **USDA Food Matching**: Searches real foods from USDA database
4. **Portion Optimization**: AI adjusts portions to precisely hit macros
5. **Database Storage**: Saves plan and caches new foods for future use

## Local Development

```bash
# Install Deno
curl -fsSL https://deno.land/x/install/install.sh | sh

# Run tests
deno test --allow-read --allow-env

# Run locally
supabase functions serve meal-generator --env-file .env.local
```

## Deployment

```bash
# Deploy to Supabase
supabase functions deploy meal-generator

# Set secrets
supabase secrets set USDA_API_KEY=your_key
supabase secrets set OPENAI_API_KEY=your_key
```

## Performance

- Average generation time: 8-12 seconds for 7-day plan
- USDA API calls: ~50 per plan (cached after first use)
- OpenAI tokens: ~2000-3000 per plan
- Database queries: <10 per plan

## Error Handling

The function includes comprehensive error handling:
- USDA API failures: Falls back to cached foods
- OpenAI API failures: Returns error with suggestion to retry
- Invalid macros: Auto-corrects to achievable targets
- Missing foods: Skips and continues with available options

## Cost Estimation

Per meal plan generation:
- USDA API: Free (with API key)
- OpenAI GPT-4: ~$0.06-0.09
- Supabase Edge Function: ~$0.001
- Total: <$0.10 per plan

## Future Enhancements

- Recipe generation with cooking instructions
- Grocery list with store locations
- Meal photo generation with DALL-E
- Nutrition education content
- Restaurant meal alternatives