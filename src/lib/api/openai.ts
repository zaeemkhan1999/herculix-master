// React Native compatible OpenAI API wrapper
// Uses fetch instead of the openai package to avoid WebSocket/Node.js compatibility issues

const OPENAI_API_KEY = process.env.EXPO_PUBLIC_OPENAI_API_KEY;
const OPENAI_BASE_URL = 'https://api.openai.com/v1';

export interface OpenAIResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: Array<{
    index: number;
    message: {
      role: string;
      content: string;
    };
    finish_reason: string;
  }>;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export interface OpenAIRequest {
  model: string;
  messages: Array<{
    role: 'system' | 'user' | 'assistant';
    content: string;
  }>;
  temperature?: number;
  max_tokens?: number;
  top_p?: number;
  frequency_penalty?: number;
  presence_penalty?: number;
}

export async function callOpenAI(request: OpenAIRequest): Promise<OpenAIResponse> {
  if (!OPENAI_API_KEY) {
    throw new Error('OpenAI API key not found. Set EXPO_PUBLIC_OPENAI_API_KEY environment variable.');
  }

  try {
    console.log('🤖 Calling OpenAI API...');
    console.log('📝 Request:', JSON.stringify(request, null, 2));

    const response = await fetch(`${OPENAI_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ OpenAI API error:', response.status, errorText);
      throw new Error(`OpenAI API error: ${response.status} - ${errorText}`);
    }

    const data: OpenAIResponse = await response.json();
    console.log('✅ OpenAI API response received');
    console.log('📊 Usage:', data.usage);
    
    return data;
  } catch (error) {
    console.error('❌ OpenAI API call failed:', error);
    throw error;
  }
}

export async function estimateMacrosWithOpenAI(description: string): Promise<{
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}> {
  const request: OpenAIRequest = {
    model: 'gpt-4o-mini',
    messages: [
      {
        role: 'system',
        content: `You are a nutrition expert. Analyze the food description and estimate the macronutrients. 
        Return ONLY a valid JSON object with this exact structure:
        {
          "calories": number,
          "protein": number,
          "carbs": number,
          "fat": number
        }
        
        Guidelines:
        - All values should be reasonable estimates for the described food
        - Protein, carbs, and fat are in grams
        - Calories should be calculated (4 cal/g protein, 4 cal/g carbs, 9 cal/g fat)
        - Round to 1 decimal place
        - If unsure, provide conservative estimates`
      },
      {
        role: 'user',
        content: `Estimate the macronutrients for: ${description}`
      }
    ],
    temperature: 0.3,
    max_tokens: 150,
  };

  try {
    const response = await callOpenAI(request);
    const content = response.choices[0]?.message?.content;
    
    if (!content) {
      throw new Error('No content in OpenAI response');
    }

    // Clean the content - OpenAI sometimes wraps JSON in markdown code blocks
    const cleanContent = content.replace(/```json\n?|\n?```/g, '').trim();
    
    const macros = JSON.parse(cleanContent);
    
    // Validate the response structure
    if (typeof macros.calories !== 'number' || 
        typeof macros.protein !== 'number' || 
        typeof macros.carbs !== 'number' || 
        typeof macros.fat !== 'number') {
      throw new Error('Invalid macro structure in OpenAI response');
    }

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

export async function generateWorkoutWithOpenAI(
  userProfile: any,
  preferences: any
): Promise<any> {
  const request: OpenAIRequest = {
    model: 'gpt-4o-mini',
    messages: [
      {
        role: 'system',
        content: `You are a professional fitness coach. Generate a personalized workout plan based on the user's profile and preferences.
        Return ONLY a valid JSON object with this structure:
        {
          "workout_name": "string",
          "exercises": [
            {
              "exercise_name": "string",
              "sets": number,
              "reps": "string (e.g., '8-12' or '30 seconds')",
              "rest_time": "string (e.g., '60 seconds')",
              "notes": "string (optional)"
            }
          ],
          "total_duration": "string (e.g., '45 minutes')",
          "difficulty": "string (Beginner/Intermediate/Advanced)"
        }`
      },
      {
        role: 'user',
        content: `Generate a workout for:
        Profile: ${JSON.stringify(userProfile)}
        Preferences: ${JSON.stringify(preferences)}`
      }
    ],
    temperature: 0.7,
    max_tokens: 1000,
  };

  try {
    const response = await callOpenAI(request);
    const content = response.choices[0]?.message?.content;
    
    if (!content) {
      throw new Error('No content in OpenAI response');
    }

    const cleanContent = content.replace(/```json\n?|\n?```/g, '').trim();
    return JSON.parse(cleanContent);
  } catch (error) {
    console.error('❌ Failed to generate workout with OpenAI:', error);
    throw error;
  }
}

export async function generateMealPlanWithOpenAI(
  userProfile: any,
  preferences: any,
  foods: string[]
): Promise<any> {
  const request: OpenAIRequest = {
    model: 'gpt-4o-mini',
    messages: [
      {
        role: 'system',
        content: `You are a nutritionist. Generate a personalized meal plan using the provided foods.
        Return ONLY a valid JSON object with this structure:
        {
          "meal_name": "string",
          "description": "string",
          "ingredients": ["string"],
          "instructions": ["string"],
          "estimated_macros": {
            "calories": number,
            "protein": number,
            "carbs": number,
            "fat": number
          },
          "prep_time": "string (e.g., '15 minutes')",
          "cooking_time": "string (e.g., '20 minutes')"
        }`
      },
      {
        role: 'user',
        content: `Generate a meal plan for:
        Profile: ${JSON.stringify(userProfile)}
        Preferences: ${JSON.stringify(preferences)}
        Available foods: ${foods.join(', ')}`
      }
    ],
    temperature: 0.7,
    max_tokens: 800,
  };

  try {
    const response = await callOpenAI(request);
    const content = response.choices[0]?.message?.content;
    
    if (!content) {
      throw new Error('No content in OpenAI response');
    }

    const cleanContent = content.replace(/```json\n?|\n?```/g, '').trim();
    return JSON.parse(cleanContent);
  } catch (error) {
    console.error('❌ Failed to generate meal plan with OpenAI:', error);
    throw error;
  }
}
