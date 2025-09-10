import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../../theme';

interface Step {
  label: string;
  description?: string;
}

interface HStepperProps {
  steps: Step[];
  currentStep: number;
  onStepPress?: (index: number) => void;
  variant?: 'horizontal' | 'vertical';
}

export const HStepper: React.FC<HStepperProps> = ({
  steps,
  currentStep,
  onStepPress,
  variant = 'horizontal',
}) => {
  const isHorizontal = variant === 'horizontal';

  return (
    <View style={[styles.container, isHorizontal ? styles.horizontal : styles.vertical]}>
      {steps.map((step, index) => {
        const isActive = index === currentStep;
        const isCompleted = index < currentStep;
        const isClickable = onStepPress && (isCompleted || index === currentStep + 1);

        return (
          <React.Fragment key={index}>
            <TouchableOpacity
              style={[styles.stepContainer, isHorizontal && styles.stepContainerHorizontal]}
              onPress={() => isClickable && onStepPress(index)}
              disabled={!isClickable}
              activeOpacity={isClickable ? 0.7 : 1}
            >
              <View style={styles.stepContent}>
                <View
                  style={[
                    styles.stepCircle,
                    isActive && styles.activeCircle,
                    isCompleted && styles.completedCircle,
                  ]}
                >
                  {isCompleted ? (
                    <Ionicons name="checkmark" size={16} color="white" />
                  ) : (
                    <Text
                      style={[
                        styles.stepNumber,
                        (isActive || isCompleted) && styles.activeStepNumber,
                      ]}
                    >
                      {index + 1}
                    </Text>
                  )}
                </View>
                
                {!isHorizontal && (
                  <View style={styles.stepTextContainer}>
                    <Text
                      style={[
                        styles.stepLabel,
                        (isActive || isCompleted) && styles.activeStepLabel,
                      ]}
                    >
                      {step.label}
                    </Text>
                    {step.description && (
                      <Text style={styles.stepDescription}>{step.description}</Text>
                    )}
                  </View>
                )}
              </View>
              
              {isHorizontal && (
                <Text
                  style={[
                    styles.stepLabelHorizontal,
                    (isActive || isCompleted) && styles.activeStepLabel,
                  ]}
                  numberOfLines={1}
                >
                  {step.label}
                </Text>
              )}
            </TouchableOpacity>
            
            {index < steps.length - 1 && (
              <View
                style={[
                  styles.connector,
                  isHorizontal ? styles.connectorHorizontal : styles.connectorVertical,
                  isCompleted && styles.completedConnector,
                ]}
              />
            )}
          </React.Fragment>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  horizontal: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  vertical: {
    flexDirection: 'column',
  },
  stepContainer: {
    alignItems: 'center',
    zIndex: 1,
  },
  stepContainerHorizontal: {
    flex: 1,
  },
  stepContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Theme.colors.neutral[200],
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Theme.colors.neutral[200],
  },
  activeCircle: {
    backgroundColor: Theme.colors.primary[500],
    borderColor: Theme.colors.primary[500],
  },
  completedCircle: {
    backgroundColor: Theme.colors.accent.success,
    borderColor: Theme.colors.accent.success,
  },
  stepNumber: {
    ...Theme.typography.body.small,
    color: Theme.colors.text.secondary,
    fontWeight: '600',
  },
  activeStepNumber: {
    color: 'white',
  },
  stepTextContainer: {
    marginLeft: Theme.spacing.md,
    flex: 1,
  },
  stepLabel: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.secondary,
  },
  stepLabelHorizontal: {
    ...Theme.typography.caption.medium,
    color: Theme.colors.text.secondary,
    marginTop: Theme.spacing.xs,
    textAlign: 'center',
    paddingHorizontal: Theme.spacing.xs,
  },
  activeStepLabel: {
    color: Theme.colors.text.primary,
    fontWeight: '600',
  },
  stepDescription: {
    ...Theme.typography.caption.small,
    color: Theme.colors.text.tertiary,
    marginTop: Theme.spacing.xxs,
  },
  connector: {
    backgroundColor: Theme.colors.neutral[200],
  },
  connectorHorizontal: {
    position: 'absolute',
    height: 2,
    top: 16,
    left: '50%',
    right: '-50%',
    zIndex: 0,
  },
  connectorVertical: {
    width: 2,
    height: 40,
    marginLeft: 15,
    marginVertical: Theme.spacing.xs,
  },
  completedConnector: {
    backgroundColor: Theme.colors.accent.success,
  },
});

export default HStepper;