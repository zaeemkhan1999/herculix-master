import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Theme } from '../../theme';
import ProgressHubV2 from '../../components/progress/ProgressHubV2';

export default function ProgressScreenV2() {
  return (
    <View style={styles.container}>
      <ProgressHubV2 />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background.secondary,
  },
});