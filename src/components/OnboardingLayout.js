import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Progress from 'react-native-progress';
import { Theme } from '../theme';

const { width, height } = Dimensions.get('window');

const OnboardingLayout = ({
  children,
  currentStep,
  totalSteps,
  title,
  subtitle,
  onNext,
  onPrevious,
  nextButtonText = 'Continue',
  isNextDisabled = false,
  backgroundImage = null,
  showProgress = true,
}) => {
  return (
    <SafeAreaView style={styles.container}>
      {/* Background Image */}
      {backgroundImage && (
        <View style={styles.backgroundContainer}>
          {backgroundImage}
          <LinearGradient
            colors={['rgba(26, 26, 26, 0.3)', 'rgba(26, 26, 26, 0.85)']}
            style={styles.overlay}
          />
        </View>
      )}

      {/* Header */}
      <View style={styles.header}>
        {/* Progress Bar */}
        {showProgress && (
          <View style={styles.progressContainer}>
            <Progress.Bar
              progress={currentStep / totalSteps}
              width={width * 0.9}
              height={4}
              color={Theme.colors.primary[500]}
              unfilledColor={'rgba(106, 90, 224, 0.2)'}
              borderWidth={0}
              borderRadius={2}
            />
            <Text style={styles.progressText}>
              {currentStep} of {totalSteps}
            </Text>
          </View>
        )}

        {/* Back Button */}
        {currentStep > 1 && (
          <TouchableOpacity style={styles.backButton} onPress={onPrevious}>
            <Ionicons name="chevron-back" size={24} color="#fff" />
          </TouchableOpacity>
        )}

        {/* Title and Subtitle */}
        <View style={styles.titleContainer}>
          <Text style={styles.title}>{title}</Text>
          {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
        </View>
      </View>

      {/* Content */}
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>

      {/* Footer */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[
            styles.nextButton,
            isNextDisabled && styles.nextButtonDisabled
          ]}
          onPress={onNext}
          disabled={isNextDisabled}
        >
          <LinearGradient
            colors={isNextDisabled ? 
              ['rgba(255, 255, 255, 0.2)', 'rgba(255, 255, 255, 0.1)'] : 
              Theme.colors.gradients.primary
            }
            style={styles.nextButtonGradient}
          >
            <Text style={styles.nextButtonText}>{nextButtonText}</Text>
            <Ionicons name="chevron-forward" size={20} color="#fff" />
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a',
  },
  backgroundContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10,
    zIndex: 10,
  },
  progressContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  progressText: {
    color: '#fff',
    fontSize: 12,
    marginTop: 8,
    opacity: 0.7,
  },
  backButton: {
    position: 'absolute',
    top: 60,
    left: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 20,
  },
  titleContainer: {
    marginTop: 40,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#fff',
    textAlign: 'center',
    opacity: 0.8,
    lineHeight: 24,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    zIndex: 10,
  },
  contentContainer: {
    paddingBottom: 20,
  },
  footer: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    zIndex: 10,
  },
  nextButton: {
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  nextButtonGradient: {
    paddingVertical: 16,
    paddingHorizontal: 24,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  nextButtonDisabled: {
    opacity: 0.6,
  },
  nextButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginRight: 8,
  },
});

export default OnboardingLayout; 