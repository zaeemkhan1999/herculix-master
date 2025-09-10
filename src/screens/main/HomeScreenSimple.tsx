import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { HerculixColors, HerculixGradients } from '../../theme/colors';

export default function HomeScreenSimple() {
  console.log('🏠 HomeScreenSimple rendering...');
  
  return (
    <LinearGradient colors={HerculixGradients.darkness as any} style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Home Screen</Text>
        <Text style={styles.subtitle}>Simple version - no data loading</Text>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: HerculixColors.secondary.silver,
    textAlign: 'center',
  },
});