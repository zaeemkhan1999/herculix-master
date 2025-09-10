import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  TextInput,
  ScrollView,
} from 'react-native';
import { supabase } from '../config/supabase';

const EmailTestComponent = () => {
  const [testEmail, setTestEmail] = useState('test@example.com');
  const [isLoading, setIsLoading] = useState(false);
  const [results, setResults] = useState([]);

  const addResult = (message) => {
    setResults(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`]);
  };

  const clearResults = () => {
    setResults([]);
  };

  const testEmailSending = async () => {
    if (!testEmail) {
      Alert.alert('Error', 'Please enter an email address');
      return;
    }

    setIsLoading(true);
    clearResults();
    
    try {
      addResult('Starting email test...');
      addResult(`Testing with email: ${testEmail}`);
      
      // First, let's test Supabase connection
      const { data: connectionData, error: connectionError } = await supabase
        .from('user')
        .select('user_id')
        .limit(1);
      
      if (connectionError) {
        addResult(`❌ Supabase connection failed: ${connectionError.message}`);
        return;
      } else {
        addResult('✅ Supabase connection working');
      }

      // Test signup to trigger email
      addResult('Attempting signup to trigger email...');
      const { data, error } = await supabase.auth.signUp({
        email: testEmail,
        password: 'TestPassword123!',
        options: {
          emailRedirectTo: undefined,
        }
      });
      
      if (error) {
        addResult(`❌ Signup failed: ${error.message}`);
        return;
      }
      
      addResult('✅ Signup API call succeeded');
      
      if (data.user) {
        addResult(`User created: ${data.user.id}`);
        addResult(`Email confirmed: ${data.user.email_confirmed_at ? 'Yes' : 'No'}`);
        
        if (!data.user.email_confirmed_at) {
          addResult('📧 Email verification should be sent');
          addResult('Check your email inbox for verification code');
        } else {
          addResult('⚠️ Email was automatically confirmed (check Supabase settings)');
        }
      }
      
      if (data.session) {
        addResult('⚠️ Session created immediately (email confirmation disabled)');
      } else {
        addResult('✅ No session created (email confirmation required)');
      }
      
    } catch (error) {
      addResult(`❌ Unexpected error: ${error.message}`);
      console.error('Email test error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const testAuthSettings = async () => {
    setIsLoading(true);
    clearResults();
    
    try {
      addResult('Testing auth configuration...');
      
      // Check if we can get current session
      const { data: sessionData } = await supabase.auth.getSession();
      addResult(`Current session: ${sessionData.session ? 'Logged in' : 'Not logged in'}`);
      
      // Check auth user
      const { data: userData } = await supabase.auth.getUser();
      addResult(`Current user: ${userData.user ? userData.user.email : 'None'}`);
      
      addResult('✅ Auth service is responsive');
      
    } catch (error) {
      addResult(`❌ Auth test failed: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Email System Diagnostics</Text>
      
      <View style={styles.inputContainer}>
        <Text style={styles.label}>Test Email:</Text>
        <TextInput
          style={styles.input}
          value={testEmail}
          onChangeText={setTestEmail}
          placeholder="Enter email address"
          keyboardType="email-address"
          autoCapitalize="none"
        />
      </View>

      <TouchableOpacity
        style={[styles.button, isLoading && styles.buttonDisabled]}
        onPress={testEmailSending}
        disabled={isLoading}
      >
        <Text style={styles.buttonText}>
          {isLoading ? 'Testing...' : 'Test Email Sending'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.button, styles.secondaryButton, isLoading && styles.buttonDisabled]}
        onPress={testAuthSettings}
        disabled={isLoading}
      >
        <Text style={styles.buttonText}>Test Auth Configuration</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.button, styles.clearButton]}
        onPress={clearResults}
      >
        <Text style={styles.buttonText}>Clear Results</Text>
      </TouchableOpacity>

      <View style={styles.resultsContainer}>
        <Text style={styles.resultsTitle}>Test Results:</Text>
        {results.map((result, index) => (
          <Text key={index} style={styles.resultText}>
            {result}
          </Text>
        ))}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: '#f5f5f5',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    marginBottom: 5,
    fontWeight: '500',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#fff',
  },
  button: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    alignItems: 'center',
  },
  secondaryButton: {
    backgroundColor: '#34C759',
  },
  clearButton: {
    backgroundColor: '#FF3B30',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  resultsContainer: {
    marginTop: 20,
    padding: 15,
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  resultsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  resultText: {
    fontSize: 14,
    marginBottom: 5,
    fontFamily: 'monospace',
    color: '#333',
  },
});

export default EmailTestComponent; 