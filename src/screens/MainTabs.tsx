import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../theme'; // Import new Theme

// Import V2 screens
import HomeScreenV2 from './main/HomeScreenV2';
import AICoachScreenV2 from './main/AICoachScreenV2';
import WorkoutPlayerScreenV3 from './main/WorkoutPlayerScreenV3';
import ProgressScreenV2 from './main/ProgressScreenV2'; // Assuming this will be created
import NutritionScreenV2 from './main/NutritionScreenV2'; // Assuming this will be created

// Keep old screens that are not yet redesigned
import WorkoutScreenV2 from './main/WorkoutScreenV2';
import PublicWorkoutsScreen from './main/PublicWorkoutsScreen';
import ConquerScreenV2 from './main/ConquerScreenV2';
import ProfileScreen from './main/ProfileScreen';
import MealPlannerScreen from './main/MealPlannerScreen';
import FullWorkoutDetailScreen from './main/FullWorkoutDetailScreen';
import ErrorBoundary from '../components/common/ErrorBoundary';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

// Home Stack Navigator
function HomeStack() {
  return (
    <ErrorBoundary>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="HomeMain" component={HomeScreenV2} />
        <Stack.Screen name="AICoachScreen" component={AICoachScreenV2} />
        <Stack.Screen name="ProfileScreen" component={ProfileScreen} />
        <Stack.Screen name="MealPlannerMain" component={MealPlannerScreen} />
      </Stack.Navigator>
    </ErrorBoundary>
  );
}

// Workout Stack Navigator
function WorkoutStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="WorkoutMain" component={WorkoutScreenV2} />
      <Stack.Screen name="AICoachScreen" component={AICoachScreenV2} />
      <Stack.Screen name="WorkoutPlayerScreen" component={WorkoutPlayerScreenV3} />
      <Stack.Screen name="FullWorkoutDetailScreen" component={FullWorkoutDetailScreen} />
      <Stack.Screen name="PublicWorkoutsScreen" component={PublicWorkoutsScreen} />
    </Stack.Navigator>
  );
}

export default function MainTabs() {
  return (
    <Tab.Navigator
      initialRouteName="Home"
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap;

          switch (route.name) {
            case 'Workouts':
              iconName = focused ? 'fitness' : 'fitness-outline';
              break;
            case 'Home':
              iconName = focused ? 'home' : 'home-outline';
              break;
            case 'Nutrition':
              iconName = focused ? 'nutrition' : 'nutrition-outline';
              break;
            case 'Conquer':
              iconName = focused ? 'trophy' : 'trophy-outline';
              break;
            case 'Progress':
              iconName = focused ? 'analytics' : 'analytics-outline';
              break;
            default:
              iconName = 'ellipse-outline';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: Theme.colors.primary[500],
        tabBarInactiveTintColor: Theme.colors.text.secondary,
        tabBarStyle: {
          backgroundColor: Theme.colors.background.primary,
          borderTopColor: Theme.colors.neutral[100],
          borderTopWidth: 1,
          paddingBottom: 12,
          paddingTop: 12,
          height: 84,
          shadowColor: Theme.colors.card.shadow,
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          elevation: 8,
        },
        tabBarLabelStyle: {
          ...Theme.typography.caption.small,
          fontWeight: '600',
          marginTop: 4,
        },
        tabBarIconStyle: {
          marginBottom: 2,
        },
        headerShown: false,
      })}
    >
      <Tab.Screen name="Conquer" component={ConquerScreenV2} />
      <Tab.Screen name="Workouts" component={WorkoutStack} />
      <Tab.Screen name="Home" component={HomeStack} />
      <Tab.Screen name="Nutrition" component={NutritionScreenV2} />
      <Tab.Screen name="Progress" component={ProgressScreenV2} />
    </Tab.Navigator>
  );
} 