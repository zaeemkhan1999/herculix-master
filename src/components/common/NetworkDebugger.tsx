import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../../theme';
import { testNetworkConnectivity } from '../../config/supabase';
import { useNetworkState } from '../../utils/networkUtils';

export const NetworkDebugger: React.FC = () => {
  const [testResult, setTestResult] = useState<any>(null);
  const [testing, setTesting] = useState(false);
  const networkState = useNetworkState();
  
  const runNetworkTest = async () => {
    setTesting(true);
    try {
      const result = await testNetworkConnectivity();
      setTestResult(result);
      
      Alert.alert(
        'Network Test Result',
        `Success: ${result.success}\n` +
        `Basic Network: ${result.basicNetwork || 'Failed'}\n` +
        `Supabase: ${result.supabaseConnectivity || 'Failed'}\n` +
        `Error: ${result.error || 'None'}`,
        [{ text: 'OK' }]
      );
    } catch (error) {
      console.error('Network test failed:', error);
      Alert.alert('Network Test Failed', error.message);
    } finally {
      setTesting(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Network Status</Text>
      
      <View style={styles.statusRow}>
        <Text style={styles.label}>Connected:</Text>
        <View style={[styles.indicator, { backgroundColor: networkState.isConnected ? Theme.colors.accent.success : Theme.colors.accent.error }]} />
        <Text style={styles.value}>{networkState.isConnected ? 'Yes' : 'No'}</Text>
      </View>
      
      <View style={styles.statusRow}>
        <Text style={styles.label}>Internet:</Text>
        <View style={[styles.indicator, { backgroundColor: networkState.isInternetReachable ? Theme.colors.accent.success : Theme.colors.accent.error }]} />
        <Text style={styles.value}>{networkState.isInternetReachable ? 'Yes' : 'No'}</Text>
      </View>
      
      <View style={styles.statusRow}>
        <Text style={styles.label}>Type:</Text>
        <Text style={styles.value}>{networkState.type || 'Unknown'}</Text>
      </View>
      
      <TouchableOpacity 
        style={styles.testButton} 
        onPress={runNetworkTest}
        disabled={testing}
      >
        <Ionicons 
          name={testing ? "hourglass" : "wifi"} 
          size={20} 
          color={Theme.colors.text.inverse} 
        />
        <Text style={styles.testButtonText}>
          {testing ? 'Testing...' : 'Test Network'}
        </Text>
      </TouchableOpacity>
      
      {testResult && (
        <View style={styles.resultContainer}>
          <Text style={styles.resultTitle}>Last Test Result:</Text>
          <Text style={[styles.resultText, { color: testResult.success ? Theme.colors.accent.success : Theme.colors.accent.error }]}>
            {testResult.success ? '✅ Success' : '❌ Failed'}
          </Text>
          {testResult.error && (
            <Text style={styles.errorText}>{testResult.error}</Text>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: Theme.spacing.md,
    backgroundColor: Theme.colors.background.secondary,
    borderRadius: Theme.radius.md,
    margin: Theme.spacing.md,
  },
  title: {
    ...Theme.typography.h3,
    color: Theme.colors.text.primary,
    marginBottom: Theme.spacing.md,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Theme.spacing.sm,
  },
  label: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.secondary,
    minWidth: 80,
  },
  indicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginHorizontal: Theme.spacing.xs,
  },
  value: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.primary,
  },
  testButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Theme.colors.primary[500],
    paddingVertical: Theme.spacing.sm,
    paddingHorizontal: Theme.spacing.md,
    borderRadius: Theme.radius.sm,
    marginTop: Theme.spacing.md,
  },
  testButtonText: {
    ...Theme.typography.button.medium,
    color: Theme.colors.text.inverse,
    marginLeft: Theme.spacing.xs,
  },
  resultContainer: {
    marginTop: Theme.spacing.md,
    paddingTop: Theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.neutral[200],
  },
  resultTitle: {
    ...Theme.typography.caption.large,
    color: Theme.colors.text.secondary,
    marginBottom: Theme.spacing.xs,
  },
  resultText: {
    ...Theme.typography.body.medium,
    fontWeight: 'bold',
  },
  errorText: {
    ...Theme.typography.caption.medium,
    color: Theme.colors.accent.error,
    marginTop: Theme.spacing.xs,
  },
});

export default NetworkDebugger;
