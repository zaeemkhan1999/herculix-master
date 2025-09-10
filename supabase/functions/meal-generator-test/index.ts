// Test scheduled meals creation
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabaseClient = createClient(supabaseUrl, supabaseServiceKey);

    console.log('Testing scheduled meals creation...');

    // Test creating one scheduled meal
    const scheduledMeal = {
      user_id: '13f9806c-3b9d-44f6-a704-a3d0c916b159',
      meal_name: 'Test Function Meal',
      meal_type: 'lunch',
      scheduled_date: '2025-07-31',
      scheduled_time: '12:00:00',
      calories: 500,
      protein: 30,
      carbs: 40,
      fat: 15,
      is_completed: false
    };

    const { data, error } = await supabaseClient
      .from('scheduled_meals')
      .insert([scheduledMeal])
      .select();

    if (error) {
      console.error('Error inserting scheduled meal:', error);
      return new Response(
        JSON.stringify({ error: error.message }),
        { 
          status: 500, 
          headers: { 
            ...corsHeaders, 
            'Content-Type': 'application/json' 
          } 
        }
      );
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'Scheduled meal created',
        data 
      }),
      { 
        status: 200, 
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json' 
        } 
      }
    );

  } catch (error) {
    console.error('Error in test function:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        status: 500, 
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json' 
        } 
      }
    );
  }
});