import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Animated,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';

const { width, height } = Dimensions.get('window');

interface VerificationCodeScreenProps {
  navigation: any;
  route: {
    params: {
      email: string;
      type: 'signup' | 'login';
    };
  };
}

export default function VerificationCodeScreen({ navigation, route }: VerificationCodeScreenProps) {
  const { email, type } = route.params;
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [timer, setTimer] = useState(30);
  const [canResend, setCanResend] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(0);
  
  // Animation refs
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  
  // Input refs
  const inputRefs = useRef<Array<TextInput | null>>([]);
  
  const { verifyOtp, resendVerification } = useAuth();

  useEffect(() => {
    // Animations
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();

    // Pulse animation for email icon
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Timer
    const interval = setInterval(() => {
      setTimer((prev) => {
        if (prev <= 1) {
          setCanResend(true);
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const handleCodeChange = (value: string, index: number) => {
    // Only allow numbers and single characters
    const cleanValue = value.replace(/[^0-9]/g, '');
    if (cleanValue.length > 1) return; // Prevent paste
    
    const newCode = [...code];
    newCode[index] = cleanValue;
    setCode(newCode);

    // Auto-focus next input with small delay to ensure state update
    if (cleanValue && index < 5) {
      setTimeout(() => {
        inputRefs.current[index + 1]?.focus();
        setFocusedIndex(index + 1);
      }, 50);
    }

    // Auto-verify when all digits entered
    if (index === 5 && cleanValue) {
      const fullCode = newCode.join('');
      if (fullCode.length === 6) {
        setTimeout(() => {
          handleVerifyCode(fullCode);
        }, 100);
      }
    }
  };

  const handleKeyPress = (key: string, index: number) => {
    if (key === 'Backspace' && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
      setFocusedIndex(index - 1);
    }
  };

  const handleVerifyCode = async (codeToVerify?: string) => {
    const verificationCode = codeToVerify || code.join('');
    
    if (verificationCode.length !== 6) {
      Alert.alert('Error', 'Please enter a 6-digit verification code');
      return;
    }

    setLoading(true);
    
    try {
      await verifyOtp(email, verificationCode, 'signup');
      Alert.alert('Success! 🎉', 'Email verified successfully!');
    } catch (error: any) {
      console.error('Verification error:', error);
      
      let errorMessage = 'Verification failed. Please try again.';
      
      if (error.message?.includes('Invalid token') || error.message?.includes('expired')) {
        errorMessage = 'Invalid or expired verification code. Please request a new one.';
      } else if (error.message?.includes('Too many attempts')) {
        errorMessage = 'Too many verification attempts. Please wait and try again.';
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      Alert.alert('Verification Failed', errorMessage);
      
      // Clear code and focus first input
      setCode(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
      setFocusedIndex(0);
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (!canResend) return;
    
    setResendLoading(true);
    
    try {
      await resendVerification(email);
      Alert.alert(
        'Code Sent! 📧', 
        'A new verification code has been sent to your email.\n\nTip: Check your spam/junk folder if you don\'t see it within a few minutes.'
      );
      
      // Reset timer (reduced from 60s to 30s for better UX)
      setCanResend(false);
      setTimer(30);
      
      const interval = setInterval(() => {
        setTimer((prev) => {
          if (prev <= 1) {
            setCanResend(true);
            clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } catch (error: any) {
      console.error('Resend error:', error);
      Alert.alert('Error', 'Failed to resend verification code. Please try again.');
    } finally {
      setResendLoading(false);
    }
  };

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['#667eea', '#764ba2']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradient}
      >
        <KeyboardAvoidingView 
          style={styles.keyboardView} 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView 
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
              {/* Back Button */}
              <Animated.View style={[styles.header, { transform: [{ translateY: slideAnim }] }]}>
                <TouchableOpacity 
                  style={styles.backButton} 
                  onPress={() => navigation.goBack()}
                  activeOpacity={0.7}
                >
                  <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
                </TouchableOpacity>
              </Animated.View>

              {/* Email Icon Section */}
              <Animated.View 
                style={[
                  styles.iconSection,
                  { 
                    transform: [
                      { translateY: slideAnim },
                      { scale: pulseAnim }
                    ]
                  }
                ]}
              >
                <View style={styles.emailIconContainer}>
                  <LinearGradient
                    colors={['rgba(255,255,255,0.3)', 'rgba(255,255,255,0.1)']}
                    style={styles.emailIconGradient}
                  >
                    <Text style={styles.emailIcon}>📧</Text>
                  </LinearGradient>
                </View>
                <Text style={styles.title}>Check Your Email</Text>
                <Text style={styles.subtitle}>
                  We've sent a 6-digit verification code to
                </Text>
                <Text style={styles.emailText}>{email}</Text>
              </Animated.View>

              {/* Code Input Section */}
              <Animated.View 
                style={[
                  styles.codeSection,
                  { transform: [{ translateY: slideAnim }] }
                ]}
              >
                <Text style={styles.codeLabel}>Enter Verification Code</Text>
                
                <View style={styles.codeContainer}>
                  {code.map((digit, index) => (
                    <TextInput
                      key={`otp-${index}`}
                      ref={(ref) => inputRefs.current[index] = ref}
                      style={[
                        styles.codeInput,
                        focusedIndex === index && styles.codeInputFocused,
                        digit && styles.codeInputFilled
                      ]}
                      value={digit}
                      onChangeText={(value) => handleCodeChange(value, index)}
                      onKeyPress={({ nativeEvent }) => handleKeyPress(nativeEvent.key, index)}
                      onFocus={() => setFocusedIndex(index)}
                      onBlur={() => setFocusedIndex(-1)}
                      keyboardType="number-pad"
                      maxLength={1}
                      textAlign="center"
                      selectTextOnFocus={true}
                      autoCorrect={false}
                      autoCapitalize="none"
                      returnKeyType="next"
                      blurOnSubmit={false}
                      editable={true}
                      caretHidden={false}
                    />
                  ))}
                </View>

                {/* Auto-verify hint */}
                <Text style={styles.autoVerifyHint}>
                  Enter all 6 digits to verify automatically
                </Text>
              </Animated.View>

              {/* Verify Button */}
              <Animated.View 
                style={[
                  styles.buttonSection,
                  { transform: [{ translateY: slideAnim }] }
                ]}
              >
                <TouchableOpacity
                  style={[styles.verifyButton, loading && styles.verifyButtonDisabled]}
                  onPress={() => handleVerifyCode()}
                  disabled={loading || code.join('').length !== 6}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={
                      loading || code.join('').length !== 6 
                        ? ['#9CA3AF', '#9CA3AF'] 
                        : ['#10B981', '#059669']
                    }
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.verifyGradient}
                  >
                    {loading ? (
                      <View style={styles.loadingContainer}>
                        <View style={styles.loadingDot} />
                        <View style={[styles.loadingDot, styles.loadingDot2]} />
                        <View style={[styles.loadingDot, styles.loadingDot3]} />
                      </View>
                    ) : (
                      <>
                        <Text style={styles.verifyButtonText}>Verify Email</Text>
                        <Ionicons name="checkmark" size={20} color="#FFFFFF" style={styles.buttonIcon} />
                      </>
                    )}
                  </LinearGradient>
                </TouchableOpacity>

                {/* Resend Section */}
                <View style={styles.resendSection}>
                  <Text style={styles.resendText}>Didn't receive the code?</Text>
                  
                  {canResend ? (
                    <TouchableOpacity 
                      onPress={handleResendCode} 
                      disabled={resendLoading}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.resendButton}>
                        {resendLoading ? 'Sending...' : 'Resend Code'}
                      </Text>
                    </TouchableOpacity>
                  ) : (
                    <View style={styles.timerContainer}>
                      <Ionicons name="time" size={16} color="rgba(255,255,255,0.7)" />
                      <Text style={styles.timerText}>
                        Resend in {formatTimer(timer)}
                      </Text>
                    </View>
                  )}
                </View>
              </Animated.View>
            </Animated.View>
          </ScrollView>
        </KeyboardAvoidingView>
      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    minHeight: height,
    paddingHorizontal: 24,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: 40,
  },
  header: {
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconSection: {
    alignItems: 'center',
    marginBottom: 40,
  },
  emailIconContainer: {
    marginBottom: 20,
  },
  emailIconGradient: {
    width: 100,
    height: 100,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 20,
  },
  emailIcon: {
    fontSize: 48,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.8)',
    textAlign: 'center',
    marginBottom: 4,
  },
  emailText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  codeSection: {
    alignItems: 'center',
    marginBottom: 40,
  },
  codeLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 20,
    textAlign: 'center',
  },
  codeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: width * 0.8,
    maxWidth: 300,
    marginBottom: 16,
  },
  codeInput: {
    width: 45,
    height: 60,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderWidth: 2,
    borderColor: 'transparent',
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
  },
  codeInputFocused: {
    borderColor: '#10B981',
    backgroundColor: '#FFFFFF',
    shadowColor: '#10B981',
    shadowOpacity: 0.3,
  },
  codeInputFilled: {
    backgroundColor: '#FFFFFF',
    borderColor: '#667eea',
  },
  autoVerifyHint: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.7)',
    textAlign: 'center',
    fontWeight: '500',
  },
  buttonSection: {
    alignItems: 'center',
  },
  verifyButton: {
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 24,
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 16,
  },
  verifyButtonDisabled: {
    shadowOpacity: 0,
    elevation: 0,
  },
  verifyGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    paddingHorizontal: 24,
  },
  verifyButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    marginRight: 8,
  },
  buttonIcon: {
    marginLeft: 4,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  loadingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
    marginHorizontal: 2,
    opacity: 0.6,
  },
  loadingDot2: {
    animationDelay: '0.1s',
  },
  loadingDot3: {
    animationDelay: '0.2s',
  },
  resendSection: {
    alignItems: 'center',
  },
  resendText: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.8)',
    marginBottom: 8,
    fontWeight: '500',
  },
  resendButton: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  timerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timerText: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.7)',
    marginLeft: 6,
    fontWeight: '500',
  },
});