import React from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  ViewStyle,
  StatusBar,
  SafeAreaView,
  Platform,
} from 'react-native';
import { Theme } from '../../theme';
import DesignSystem from '../../theme/designSystem';

interface ScreenLayoutProps {
  children: React.ReactNode;
  variant?: 'default' | 'padded' | 'centered' | 'scroll';
  backgroundColor?: string;
  statusBarStyle?: 'light-content' | 'dark-content';
  showStatusBar?: boolean;
  headerComponent?: React.ReactNode;
  footerComponent?: React.ReactNode;
  style?: ViewStyle;
  contentContainerStyle?: ViewStyle;
  padding?: boolean;
  safeArea?: boolean;
}

export const ScreenLayout: React.FC<ScreenLayoutProps> = ({
  children,
  variant = 'default',
  backgroundColor = Theme.colors.background.primary,
  statusBarStyle = 'dark-content',
  showStatusBar = true,
  headerComponent,
  footerComponent,
  style,
  contentContainerStyle,
  padding = true,
  safeArea = true,
}) => {
  const getContainerStyle = (): ViewStyle => {
    const baseStyle: ViewStyle = {
      flex: 1,
      backgroundColor,
    };

    switch (variant) {
      case 'padded':
        return {
          ...baseStyle,
          ...DesignSystem.screen.paddedContainer,
          backgroundColor,
        };
      case 'centered':
        return {
          ...baseStyle,
          ...DesignSystem.screen.centeredContainer,
          backgroundColor,
        };
      default:
        return {
          ...baseStyle,
          ...DesignSystem.screen.container,
          backgroundColor,
        };
    }
  };

  const getContentStyle = (): ViewStyle => {
    const baseStyle: ViewStyle = {};
    
    if (padding) {
      baseStyle.paddingHorizontal = DesignSystem.spacing.lg;
    }
    
    return { ...baseStyle, ...contentContainerStyle };
  };

  const renderContent = () => {
    if (variant === 'scroll') {
      return (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[styles.scrollContent, getContentStyle()]}
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      );
    }

    return (
      <View style={[styles.content, getContentStyle()]}>
        {children}
      </View>
    );
  };

  const Container = safeArea ? SafeAreaView : View;

  return (
    <Container style={[getContainerStyle(), style]}>
      {showStatusBar && (
        <StatusBar 
          barStyle={statusBarStyle} 
          backgroundColor={backgroundColor}
          translucent={Platform.OS === 'android'}
        />
      )}
      
      {headerComponent}
      
      {renderContent()}
      
      {footerComponent}
    </Container>
  );
};

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
  },
  
  scrollContent: {
    flexGrow: 1,
    paddingBottom: DesignSystem.spacing.xl,
  },
  
  content: {
    flex: 1,
  },
});

export default ScreenLayout;
