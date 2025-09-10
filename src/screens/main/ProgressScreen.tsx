import React from 'react';
import {
  View,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ProgressHub from '../../components/progress/ProgressHub';

export default function ProgressScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <ProgressHub />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
}); 