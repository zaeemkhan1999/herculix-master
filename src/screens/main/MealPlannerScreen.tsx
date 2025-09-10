import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Theme } from '../../theme';
import MealPlanViewerV2 from '../../components/nutrition/MealPlanViewerV2';

// This screen will host the meal planner components
export default function MealPlannerScreen() {
  const [isViewerVisible, setIsViewerVisible] = React.useState(true);

  return (
    <View style={styles.container}>
      <MealPlanViewerV2 
        visible={isViewerVisible} 
        onClose={() => setIsViewerVisible(false)} 
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background.secondary,
  },
});