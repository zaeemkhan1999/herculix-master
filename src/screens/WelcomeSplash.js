import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Dimensions,
  StatusBar,
  TouchableOpacity,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

const { width, height } = Dimensions.get('window');

const WelcomeSplash = ({ navigation, onComplete }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(100)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Start animations
    Animated.stagger(300, [
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();

    // Rotate animation
    Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 10000,
        useNativeDriver: true,
      })
    ).start();

    // Auto-navigate after 4 seconds
    const timer = setTimeout(() => {
      handleContinue();
    }, 4000);

    return () => clearTimeout(timer);
  }, []);

  const handleSkip = () => {
    if (navigation) {
      navigation.replace('Welcome');
    } else if (onComplete) {
      onComplete();
    }
  };

  const handleContinue = () => {
    if (navigation) {
      navigation.replace('Welcome');
    } else if (onComplete) {
      onComplete();
    }
  };

  const rotateInterpolate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1a1a1a" />
      
      <LinearGradient
        colors={['#1a1a1a', '#2d2d2d', '#1a1a1a']}
        style={styles.gradient}
      >
        {/* Skip Button */}
        <TouchableOpacity style={styles.skipButton} onPress={handleSkip}>
          <Text style={styles.skipText}>Skip</Text>
        </TouchableOpacity>

        {/* Background Shapes */}
        <View style={styles.backgroundShapes}>
          <Animated.View
            style={[
              styles.shape,
              styles.shape1,
              {
                opacity: fadeAnim,
                transform: [{ rotate: rotateInterpolate }],
              },
            ]}
          />
          <Animated.View
            style={[
              styles.shape,
              styles.shape2,
              {
                opacity: fadeAnim,
                transform: [{ rotate: rotateInterpolate }],
              },
            ]}
          />
        </View>

        {/* Main Content */}
        <View style={styles.content}>
          <Animated.View
            style={[
              styles.heroContainer,
              {
                opacity: fadeAnim,
                transform: [{ scale: scaleAnim }],
              },
            ]}
          >
            <View style={styles.iconGroup}>
              <View style={styles.iconContainer}>
                <Ionicons name="barbell" size={20} color="#FF6B35" />
              </View>
              <View style={styles.iconContainer}>
                <Ionicons name="trending-up" size={20} color="#FF6B35" />
              </View>
            </View>
            <Text style={styles.heroTitle}>Transform Your</Text>
            <Text style={styles.heroSubtitle}>Fitness Journey</Text>
          </Animated.View>

          <Animated.View
            style={[
              styles.motivationContainer,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            <Text style={styles.motivationText}>
              "The only bad workout is the one that didn't happen."
            </Text>
          </Animated.View>

          <Animated.View
            style={[
              styles.ctaContainer,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            <TouchableOpacity style={styles.ctaButton} onPress={handleContinue}>
              <LinearGradient
                colors={['#FF6B35', '#F7931E']}
                style={styles.ctaButtonGradient}
              >
                <Text style={styles.ctaButtonText}>Let's Begin</Text>
                <Ionicons name="arrow-forward" size={18} color="#fff" />
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>
        </View>

        {/* Progress Indicator */}
        <View style={styles.progressContainer}>
          <View style={styles.progressDot} />
          <View style={[styles.progressDot, styles.progressDotActive]} />
          <View style={styles.progressDot} />
        </View>
      </LinearGradient>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a',
  },
  gradient: {
    flex: 1,
  },
  skipButton: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 10,
    padding: 10,
  },
  skipText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
  backgroundShapes: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  shape: {
    position: 'absolute',
    borderRadius: 999,
  },
  shape1: {
    width: 200,
    height: 200,
    backgroundColor: 'rgba(255, 107, 53, 0.03)',
    top: height * 0.1,
    right: -100,
  },
  shape2: {
    width: 150,
    height: 150,
    backgroundColor: 'rgba(247, 147, 30, 0.03)',
    bottom: height * 0.2,
    left: -75,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  heroContainer: {
    alignItems: 'center',
    marginBottom: 60,
  },
  iconGroup: {
    flexDirection: 'row',
    marginBottom: 25,
  },
  iconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 8,
    letterSpacing: 1,
  },
  heroSubtitle: {
    fontSize: 18,
    color: '#FF6B35',
    textAlign: 'center',
    fontWeight: '600',
  },
  motivationContainer: {
    alignItems: 'center',
    marginBottom: 60,
    paddingHorizontal: 30,
  },
  motivationText: {
    fontSize: 16,
    color: '#fff',
    textAlign: 'center',
    fontStyle: 'italic',
    lineHeight: 24,
  },
  ctaContainer: {
    alignItems: 'center',
  },
  ctaButton: {
    borderRadius: 25,
    overflow: 'hidden',
    elevation: 5,
    shadowColor: '#FF6B35',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  ctaButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 25,
  },
  ctaButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginRight: 8,
  },
  progressContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: 50,
  },
  progressDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    marginHorizontal: 6,
  },
  progressDotActive: {
    backgroundColor: '#FF6B35',
    width: 20,
    borderRadius: 10,
  },
});

export default WelcomeSplash; 