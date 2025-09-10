import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';

// Import all auth screens
import GenderScreen from '../screens/auth/5A_GenderScreen';
import BirthdateScreen from '../screens/auth/5B_BirthdateScreen';
import HeightWeightScreen from '../screens/auth/5C_HeightWeightScreen';
import ExperienceLevelScreen from '../screens/auth/5F_ExperienceLevelScreen';
import TrainTypeScreen from '../screens/auth/5G_TrainTypeScreen';
import TrainFrequencyScreen from '../screens/auth/5H_TrainFrequencyScreen';
import TrainLengthScreen from '../screens/auth/5I_TrainLengthScreen';
import GoalScreen from '../screens/auth/5J_GoalScreen';
import GymAccessScreen from '../screens/auth/5K_GymAccessScreen';
import SubscriptionChoiceScreen from '../screens/auth/5M_SubscriptionChoiceScreen';
import SubscriptionScreen from '../screens/auth/SubscriptionScreen';

const Stack = createStackNavigator();

const OnboardingNavigator = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        cardStyle: { backgroundColor: '#1a1a1a' },
        cardStyleInterpolator: ({ current, layouts }) => {
          return {
            cardStyle: {
              transform: [
                {
                  translateX: current.progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [layouts.screen.width, 0],
                  }),
                },
              ],
            },
          };
        },
      }}
    >
      <Stack.Screen name="5A_GenderScreen" component={GenderScreen} />
      <Stack.Screen name="5B_BirthdateScreen" component={BirthdateScreen} />
      <Stack.Screen name="5C_HeightWeightScreen" component={HeightWeightScreen} />
      <Stack.Screen name="5F_ExperienceLevelScreen" component={ExperienceLevelScreen} />
      <Stack.Screen name="5G_TrainTypeScreen" component={TrainTypeScreen} />
      <Stack.Screen name="5H_TrainFrequencyScreen" component={TrainFrequencyScreen} />
      <Stack.Screen name="5I_TrainLengthScreen" component={TrainLengthScreen} />
      <Stack.Screen name="5J_GoalScreen" component={GoalScreen} />
      <Stack.Screen name="5K_GymAccessScreen" component={GymAccessScreen} />
      <Stack.Screen name="5M_SubscriptionChoiceScreen" component={SubscriptionChoiceScreen} />
      <Stack.Screen name="SubscriptionScreen" component={SubscriptionScreen} />
    </Stack.Navigator>
  );
};

export default OnboardingNavigator; 