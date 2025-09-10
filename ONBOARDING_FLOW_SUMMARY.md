# Herculix Onboarding Flow Summary

## Authentication Flow

### 1. **Intro Screen** → User's first interaction
   - Showcases Herculix branding
   - Leads to Get Started

### 2. **Get Started Screen**
   - Option to Login or Create Account

### 3. **Create Account**
   - Email and password registration
   - Navigates to verification on success

### 4. **Email Verification**
   - 6-digit OTP code verification
   - Auto-advances when all digits entered
   - Resend functionality with cooldown
   - On success → Onboarding Start

### 5. **Login Screen**
   - Email and password login
   - For existing users → Main App
   - For new users → Onboarding Start

## Onboarding Flow (13 Steps)

### Pre-Onboarding Screens:
- **Onboarding Start**: Warrior Genesis Protocol intro
- **Onboarding Welcome**: Personal welcome message

### Main Onboarding Steps:

1. **Gender Selection** (5A_GenderScreen)
   - Male / Female / Other
   - Custom design without OnboardingLayout

2. **Birthdate** (5B_BirthdateScreen)
   - Date picker for age calculation
   - Custom design without OnboardingLayout

3. **Height & Weight** (5C_HeightWeightScreen)
   - Metric/Imperial toggle
   - Slider inputs
   - Step 3 of 13

4. **Location Permission** (5D_LocationScreen)
   - Enable location for gym discovery
   - Optional - can skip
   - Step 4 of 13

5. **Experience Level** (5F_ExperienceLevelScreen)
   - Beginner / Novice / Intermediate / Advanced / Expert
   - Horizontal scroll selection
   - Step 5 of 13

6. **Training Split** (5G_TrainTypeScreen)
   - Upper/Lower, PPL, Full Body, etc.
   - Step 6 of 13

7. **Training Frequency** (5H_TrainFrequencyScreen)
   - 1-7 days per week options
   - Step 7 of 13

8. **Training Duration** (5I_TrainLengthScreen)
   - 0-30min to 120+ min options
   - Step 8 of 13

9. **Fitness Goals** (5J_GoalScreen)
   - Lose weight / Gain muscle / Increase strength / etc.
   - Step 9 of 13

10. **Gym Access** (5K_GymAccessScreen)
    - Commercial gym / Home gym / Outdoors / No equipment
    - Step 10 of 13

11. **AI Coach Preference** (5L_CoachFeatureScreen)
    - Basic / Standard / Advanced coaching
    - Step 11 of 13

12. **Subscription Trial** (5M_SubscriptionTrialScreen)
    - 7-day free trial offer
    - Premium features showcase
    - Step 12 of 13

13. **Completion & Summary** (5M_SubscriptionChoiceScreen)
    - Profile summary
    - Final confirmation
    - Step 13 of 13

## Key Features

### Consistent Branding
- Herculix color scheme throughout
- Ocean blue primary color (#00A6FB)
- Monospace fonts for tech/fitness aesthetic
- Gradient backgrounds

### User Experience
- Progress tracking (step counter)
- Back navigation on all screens
- Input validation
- Smooth transitions
- Skip options where appropriate

### Data Collection
All onboarding data is stored in the `user` table with fields:
- Personal: gender, date_of_birth, height_cm, weight_kg
- Fitness: fitness_level, fitness_goal, split, training_frequency_per_week, training_duration
- Access: gym_access, location_permission
- Preferences: yolked_coaching, is_premium

### Post-Onboarding
- Sets `onboarding_completed = true`
- Navigates to MainTabs (Home screen)
- User profile fully configured for AI workout generation

## Technical Notes

- Uses React Navigation Stack Navigator
- OnboardingContext manages state across screens
- Supabase handles authentication and data storage
- Email verification uses OTP (One-Time Password)
- Profile creation automated via database trigger 