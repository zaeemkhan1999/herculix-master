import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

interface AppLoaderProps {
  message?: string;
}

export function AppLoader({ message = "Loading..." }: AppLoaderProps) {
  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>HERCULIX</Text>
        <ActivityIndicator 
          size="large" 
          color="#FFFFFF" 
          style={styles.spinner}
        />
        <Text style={styles.message}>{message}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 42,
    fontWeight: '300',
    color: '#FFFFFF',
    marginBottom: 48,
    letterSpacing: 4,
    fontFamily: 'System',
  },
  spinner: {
    marginBottom: 32,
    transform: [{ scale: 1.2 }],
  },
  message: {
    fontSize: 17,
    color: '#FFFFFF',
    opacity: 0.7,
    textAlign: 'center',
    fontWeight: '400',
    letterSpacing: 0.5,
  },
}); 