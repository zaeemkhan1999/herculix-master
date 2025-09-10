import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../../theme';
import { DesignSystem } from '../../theme/designSystem';

interface OnboardingOptionCardProps {
  title: string;
  subtitle?: string;
  description?: string;
  icon: keyof typeof Ionicons.glyphMap;
  selected: boolean;
  onPress: () => void;
  features?: string[];
  recommended?: boolean;
  color?: string;
}

export const OnboardingOptionCard: React.FC<OnboardingOptionCardProps> = ({
  title,
  subtitle,
  description,
  icon,
  selected,
  onPress,
  features,
  recommended,
  color = '#6A5AE0',
}) => {
  return (
    <TouchableOpacity
      style={[
        styles.container,
        selected && styles.selectedContainer,
        recommended && styles.recommendedContainer,
      ]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      {recommended && (
        <View style={styles.recommendedBadge}>
          <Text style={styles.recommendedText}>Recommended</Text>
        </View>
      )}
      
      <View style={styles.content}>
        <View style={[styles.iconContainer, { borderColor: color }]}>
          <Ionicons name={icon} size={24} color="#000000" />
        </View>
        
        <View style={styles.textContainer}>
          <Text style={styles.title}>{title}</Text>
          {subtitle && (
            <Text style={styles.subtitle}>{subtitle}</Text>
          )}
          {description && (
            <Text style={styles.description}>{description}</Text>
          )}
          
          {features && (
            <View style={styles.featuresContainer}>
              {features.map((feature, index) => (
                <View key={index} style={styles.feature}>
                  <View style={[styles.featureDot, { backgroundColor: color }]} />
                  <Text style={styles.featureText}>{feature}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
        
        <View style={[styles.checkContainer, selected && styles.checkSelected]}>
          {selected && (
            <Ionicons name="checkmark" size={16} color="#000000" />
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = {
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    position: 'relative' as const,
    borderWidth: 2,
    borderColor: '#E2E8F0',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  selectedContainer: {
    borderColor: '#6A5AE0',
    backgroundColor: '#F8FAFC',
    shadowColor: '#6A5AE0',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  recommendedContainer: {
    borderColor: '#10B981',
    borderWidth: 2,
  },
  recommendedBadge: {
    position: 'absolute' as const,
    top: -8,
    right: 16,
    backgroundColor: '#10B981',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    zIndex: 1,
    borderWidth: 1,
    borderColor: '#059669',
  },
  recommendedText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 10,
  },
  content: {
    flexDirection: 'row' as const,
    alignItems: 'flex-start' as const,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    marginRight: 16,
    backgroundColor: '#F8FAFC',
    borderWidth: 2,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#000000',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    color: '#64748B',
    lineHeight: 20,
    marginBottom: 12,
  },
  featuresContainer: {
    marginTop: 8,
  },
  feature: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    marginBottom: 4,
  },
  featureDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    marginRight: 8,
  },
  featureText: {
    fontSize: 12,
    color: '#64748B',
  },
  checkContainer: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E2E8F0',
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    backgroundColor: '#FFFFFF',
  },
  checkSelected: {
    backgroundColor: '#6A5AE0',
    borderColor: '#6A5AE0',
  },
};

export default OnboardingOptionCard;
