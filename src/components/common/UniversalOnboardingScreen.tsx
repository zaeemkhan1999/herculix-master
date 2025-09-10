import React from 'react';
import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../../theme';
import { DesignSystem } from '../../theme/designSystem';
import { HButton } from '../ui/HButton';
import ScreenLayout from './ScreenLayout';

interface UniversalOnboardingScreenProps {
  currentStep: number;
  totalSteps: number;
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  onBack: () => void;
  onContinue: () => void;
  children: React.ReactNode;
  isNextDisabled?: boolean;
  nextButtonText?: string;
}

export const UniversalOnboardingScreen: React.FC<UniversalOnboardingScreenProps> = ({
  currentStep,
  totalSteps,
  title,
  subtitle,
  icon,
  onBack,
  onContinue,
  children,
  isNextDisabled = false,
  nextButtonText = "Continue"
}) => {
  const progressPercentage = `${(currentStep / totalSteps) * 100}%`;

  return (
    <ScreenLayout 
      variant="scroll" 
      backgroundColor={Theme.colors.background.primary}
      statusBarStyle="dark-content"
      padding={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={onBack}
        >
          <Ionicons name="arrow-back" size={24} color={Theme.colors.text.primary} />
        </TouchableOpacity>
        
        <View style={DesignSystem.progress.container}>
          <View style={DesignSystem.progress.bar}>
            <View style={[DesignSystem.progress.fill, { width: progressPercentage }]} />
          </View>
          <Text style={DesignSystem.progress.text}>{currentStep} of {totalSteps}</Text>
        </View>
      </View>

      {/* Content */}
      <View style={styles.content}>
        {/* Title Section */}
        <View style={styles.titleSection}>
          <View style={styles.iconContainer}>
            <View style={styles.modernIcon}>
              <Ionicons name={icon} size={32} color={Theme.colors.primary[500]} />
            </View>
          </View>
          <Text style={DesignSystem.form.sectionTitle}>{title}</Text>
          <Text style={DesignSystem.form.sectionSubtitle}>{subtitle}</Text>
        </View>

        {/* Custom Content */}
        <View style={styles.customContent}>
          {children}
        </View>

        {/* Continue Button */}
        <View style={styles.buttonContainer}>
          <HButton
            variant="primary"
            size="large"
            title={nextButtonText}
            onPress={onContinue}
            disabled={isNextDisabled}
            fullWidth
          />
        </View>
      </View>
    </ScreenLayout>
  );
};

const styles = {
  header: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    paddingHorizontal: DesignSystem.spacing.lg,
    paddingTop: DesignSystem.spacing.lg,
    paddingBottom: DesignSystem.spacing.md,
  },
  backButton: {
    padding: DesignSystem.spacing.sm,
    borderRadius: DesignSystem.radius.md,
    backgroundColor: Theme.colors.background.secondary,
  },
  content: {
    flex: 1,
    paddingHorizontal: DesignSystem.spacing.lg,
  },
  titleSection: {
    alignItems: 'center' as const,
    marginBottom: DesignSystem.spacing.xl,
    paddingTop: DesignSystem.spacing.lg,
  },
  iconContainer: {
    marginBottom: DesignSystem.spacing.lg,
  },
  modernIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Theme.colors.primary[50],
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    ...DesignSystem.shadows.medium,
  },
  customContent: {
    flex: 1,
    marginBottom: DesignSystem.spacing.xl,
  },
  buttonContainer: {
    paddingBottom: DesignSystem.spacing.xl,
  },
};

export default UniversalOnboardingScreen;
