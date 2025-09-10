import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Animated,
  Dimensions,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../theme';
import { HButton, HInput } from '../components/ui';
import { fillerAPI } from '../config/supabase';

const { width, height } = Dimensions.get('window');

const WelcomeScreenV2 = ({ navigation }: any) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Start animations
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 50,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();

    // Continuous rotation for decorative elements
    Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 20000,
        useNativeDriver: true,
      })
    ).start();
  }, []);

  const handleAuth = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (!isLogin && password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }

    setIsLoading(true);
    try {
      let result;
      if (isLogin) {
        result = await fillerAPI.signIn(email, password);
        if (result.success) {
          console.log('Sign in successful');
        } else {
          Alert.alert('Error', result.error || 'Sign in failed');
        }
      } else {
        result = await fillerAPI.signUp(email, password);
        if (result.success) {
          Alert.alert(
            'Check Your Email',
            'We\'ve sent a verification code to your email address.',
            [
              {
                text: 'Continue',
                onPress: () => navigation.navigate('Verification', { email })
              }
            ]
          );
        } else {
          Alert.alert('Error', result.error || 'Sign up failed');
        }
      }
    } catch (error) {
      console.error('Auth error:', error);
      Alert.alert('Error', 'An error occurred during authentication');
    } finally {
      setIsLoading(false);
    }
  };

  const switchMode = () => {
    setIsLogin(!isLogin);
    setEmail('');
    setPassword('');
    setConfirmPassword('');
  };

  const spin = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View style={styles.container}>
      {/* Background Gradient */}
      <LinearGradient
        colors={[Theme.colors.primary[600], Theme.colors.primary[400], Theme.colors.primary[500]]}
        style={StyleSheet.absoluteFillObject}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />

      {/* Decorative Elements */}
      <Animated.View
        style={[
          styles.decorativeCircle1,
          { transform: [{ rotate: spin }] },
        ]}
      />
      <Animated.View
        style={[
          styles.decorativeCircle2,
          { transform: [{ rotate: spin }] },
        ]}
      />

      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}
        >
          <Animated.View
            style={[
              styles.content,
              {
                opacity: fadeAnim,
                transform: [
                  { translateY: slideAnim },
                  { scale: scaleAnim },
                ],
              },
            ]}
          >
            {/* Logo Section */}
            <View style={styles.logoSection}>
              <View style={styles.logoContainer}>
                <Ionicons name="barbell" size={40} color="white" />
              </View>
              <Text style={styles.appName}>HERCULIX</Text>
              <Text style={styles.tagline}>Transform Your Body</Text>
            </View>

            {/* Form Section */}
            <View style={styles.formSection}>
              <View style={styles.formCard}>
                <Text style={styles.formTitle}>
                  {isLogin ? 'Welcome Back' : 'Create Account'}
                </Text>

                <View style={styles.inputContainer}>
                  <HInput
                    label="Email"
                    value={email}
                    onChangeText={setEmail}
                    placeholder="Enter your email"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    leftIcon={<Ionicons name="mail-outline" size={20} color={Theme.colors.text.secondary} />}
                  />

                  <HInput
                    label="Password"
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Enter your password"
                    secureTextEntry={!showPassword}
                    rightIcon={
                      <Ionicons 
                        name={showPassword ? "eye-off-outline" : "eye-outline"} 
                        size={20} 
                        color={Theme.colors.text.secondary} 
                      />
                    }
                    onRightIconPress={() => setShowPassword(!showPassword)}
                    leftIcon={<Ionicons name="lock-closed-outline" size={20} color={Theme.colors.text.secondary} />}
                  />

                  {!isLogin && (
                    <Animated.View
                      style={{
                        opacity: fadeAnim,
                        transform: [{ translateY: slideAnim }],
                      }}
                    >
                      <HInput
                        label="Confirm Password"
                        value={confirmPassword}
                        onChangeText={setConfirmPassword}
                        placeholder="Confirm your password"
                        secureTextEntry={!showPassword}
                        leftIcon={<Ionicons name="lock-closed-outline" size={20} color={Theme.colors.text.secondary} />}
                      />
                    </Animated.View>
                  )}
                </View>

                <HButton
                  title={isLogin ? 'Sign In' : 'Create Account'}
                  variant="gradient"
                  size="large"
                  fullWidth
                  loading={isLoading}
                  onPress={handleAuth}
                  style={styles.authButton}
                />

                {/* Switch Mode */}
                <View style={styles.switchContainer}>
                  <Text style={styles.switchText}>
                    {isLogin ? "Don't have an account?" : "Already have an account?"}
                  </Text>
                  <TouchableOpacity onPress={switchMode}>
                    <Text style={styles.switchLink}>
                      {isLogin ? 'Sign Up' : 'Sign In'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </Animated.View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: Theme.spacing.lg,
    justifyContent: 'space-between',
    paddingVertical: Theme.spacing.lg,
  },
  decorativeCircle1: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    top: -100,
    right: -100,
  },
  decorativeCircle2: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    bottom: -50,
    left: -50,
  },
  logoSection: {
    alignItems: 'center',
    marginBottom: Theme.spacing.md,
  },
  logoContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Theme.spacing.md,
  },
  appName: {
    ...Theme.typography.heading.h2,
    color: 'white',
    letterSpacing: 2,
    marginBottom: Theme.spacing.xs,
  },
  tagline: {
    ...Theme.typography.body.small,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
  },
  formSection: {
    flex: 1,
    justifyContent: 'center',
  },
  formCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: Theme.radius.xl,
    padding: Theme.spacing.lg,
    ...Theme.shadows.lg,
  },
  formTitle: {
    ...Theme.typography.heading.h4,
    color: Theme.colors.text.primary,
    textAlign: 'center',
    marginBottom: Theme.spacing.md,
  },
  inputContainer: {
    marginBottom: Theme.spacing.md,
  },
  authButton: {
    marginBottom: Theme.spacing.md,
  },
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: Theme.spacing.xs,
  },
  switchText: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.secondary,
  },
  switchLink: {
    ...Theme.typography.body.medium,
    color: Theme.colors.primary[500],
    fontWeight: '600',
  },

});

export default WelcomeScreenV2;