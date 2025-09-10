// Complete test for meal generator with user creation
const SUPABASE_URL = 'https://mcomuscylliuwqkahjno.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1jb211c2N5bGxpdXdxa2Foam5vIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDk0MDMyNTQsImV4cCI6MjA2NDk3OTI1NH0.38R-dINJmP6hoOb8LELglxBR8Fm_sx_TTbY5eqPoQjU';

async function testMealGeneratorComplete() {
  try {
    // First, let's check if we can use an existing user
    console.log('Testing meal generator with simple configuration...');
    
    const config = {
      user_id: '13f9806c-3b9d-44f6-a704-a3d0c916b159', // admin@yolked.ai
      durationDays: 3,
      mealsPerDay: 3,
      targetCalories: 2000,
      targetProtein: 150,
      targetCarbs: 200,
      targetFat: 70,
      goalType: 'maintenance',
      planName: 'Test Simple Plan'
    };

    console.log('Calling simple meal generator...');
    
    const response = await fetch(`${SUPABASE_URL}/functions/v1/meal-generator-simple`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      },
      body: JSON.stringify(config),
    });

    console.log('Response status:', response.status);

    const responseText = await response.text();
    console.log('Response:', responseText);

    if (response.ok) {
      const result = JSON.parse(responseText);
      console.log('✅ Success! Meal plan created:');
      console.log('Plan ID:', result.plan_id);
      console.log('Days:', result.days);
      console.log('Meals per day:', result.meals_per_day);
    } else {
      console.log('❌ Error:', responseText);
      
      // If it's a user constraint error, let's try without user_id
      if (responseText.includes('violates foreign key constraint')) {
        console.log('\nRetrying without user_id...');
        // The function will need to be updated to handle this case
      }
    }
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

// Run the test
testMealGeneratorComplete();