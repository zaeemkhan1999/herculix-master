import React from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  ViewStyle,
  ImageSourcePropType,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Theme } from '../../theme';

interface HAvatarProps {
  source?: ImageSourcePropType;
  name?: string;
  size?: 'small' | 'medium' | 'large' | 'xlarge';
  variant?: 'circle' | 'rounded';
  showBadge?: boolean;
  badgeColor?: string;
  gradientColors?: string[];
  style?: ViewStyle;
}

export const HAvatar: React.FC<HAvatarProps> = ({
  source,
  name,
  size = 'medium',
  variant = 'circle',
  showBadge = false,
  badgeColor = Theme.colors.accent.success,
  gradientColors = Theme.colors.gradients.primary,
  style,
}) => {
  const sizes = {
    small: 32,
    medium: 48,
    large: 64,
    xlarge: 96,
  };

  const badgeSizes = {
    small: 10,
    medium: 14,
    large: 18,
    xlarge: 24,
  };

  const fontSize = {
    small: 14,
    medium: 20,
    large: 28,
    xlarge: 40,
  };

  const avatarSize = sizes[size];
  const badgeSize = badgeSizes[size];
  
  const getInitials = (fullName: string) => {
    const names = fullName.trim().split(' ');
    if (names.length === 1) {
      return names[0].substring(0, 2).toUpperCase();
    }
    return (names[0][0] + names[names.length - 1][0]).toUpperCase();
  };

  const avatarStyle = [
    styles.avatar,
    {
      width: avatarSize,
      height: avatarSize,
      borderRadius: variant === 'circle' ? avatarSize / 2 : Theme.radius.avatar.square,
    },
    style,
  ];

  return (
    <View style={styles.container}>
      {source ? (
        <Image source={source} style={avatarStyle} />
      ) : (
        <LinearGradient
          colors={gradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={avatarStyle}
        >
          <Text style={[styles.initials, { fontSize: fontSize[size] }]}>
            {name ? getInitials(name) : '?'}
          </Text>
        </LinearGradient>
      )}
      
      {showBadge && (
        <View
          style={[
            styles.badge,
            {
              width: badgeSize,
              height: badgeSize,
              backgroundColor: badgeColor,
              borderRadius: badgeSize / 2,
              bottom: size === 'small' ? -2 : 0,
              right: size === 'small' ? -2 : 0,
            },
          ]}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  avatar: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: Theme.colors.text.inverse,
    fontWeight: '600',
  },
  badge: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: Theme.colors.background.primary,
  },
});

export default HAvatar;