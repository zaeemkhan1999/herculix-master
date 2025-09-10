import React from 'react';
import { View, Text, StyleSheet, Switch } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

const SwitchSelect = ({ 
  value, 
  onValueChange, 
  title,
  description,
  style,
  switchStyle,
  disabled = false,
  showIcon = true,
  iconName = 'checkmark-circle',
  layout = 'horizontal' // 'horizontal' or 'vertical'
}) => {
  return (
    <View style={[styles.container, style]}>
      <LinearGradient
        colors={
          value
            ? ['rgba(255, 107, 53, 0.15)', 'rgba(255, 107, 53, 0.05)']
            : ['rgba(255, 255, 255, 0.08)', 'rgba(255, 255, 255, 0.02)']
        }
        style={[
          styles.switchContainer,
          value && styles.selectedContainer,
          disabled && styles.disabledContainer
        ]}
      >
        <View style={[
          styles.content,
          layout === 'vertical' && styles.verticalContent
        ]}>
          <View style={[
            styles.textContainer,
            layout === 'vertical' && styles.verticalTextContainer
          ]}>
            {showIcon && (
              <View style={styles.iconContainer}>
                <Ionicons
                  name={value ? iconName : 'ellipse-outline'}
                  size={24}
                  color={value ? '#FF6B35' : '#666666'}
                />
              </View>
            )}
            <View style={styles.textContent}>
              <Text style={[
                styles.title,
                value && styles.selectedTitle,
                disabled && styles.disabledTitle
              ]}>
                {title}
              </Text>
              {description && (
                <Text style={[
                  styles.description,
                  value && styles.selectedDescription,
                  disabled && styles.disabledDescription
                ]}>
                  {description}
                </Text>
              )}
            </View>
          </View>
          
          <View style={[
            styles.switchWrapper,
            layout === 'vertical' && styles.verticalSwitchWrapper
          ]}>
            <Switch
              style={[styles.switch, switchStyle]}
              value={value}
              onValueChange={onValueChange}
              trackColor={{
                false: 'rgba(255, 255, 255, 0.2)',
                true: '#FF6B35'
              }}
              thumbColor={value ? '#FFFFFF' : '#CCCCCC'}
              ios_backgroundColor="rgba(255, 255, 255, 0.2)"
              disabled={disabled}
            />
          </View>
        </View>
      </LinearGradient>
    </View>
  );
};

const SwitchSelectList = ({ 
  options, 
  values, 
  onValueChange, 
  style,
  itemStyle,
  disabled = false,
  showIcons = true,
  layout = 'horizontal'
}) => {
  return (
    <View style={[styles.listContainer, style]}>
      {options.map((option) => (
        <SwitchSelect
          key={option.id}
          value={values[option.id] || false}
          onValueChange={(newValue) => onValueChange(option.id, newValue)}
          title={option.title}
          description={option.description}
          style={[styles.listItem, itemStyle]}
          disabled={disabled}
          showIcon={showIcons}
          iconName={option.iconName}
          layout={layout}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  switchContainer: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  selectedContainer: {
    borderColor: '#FF6B35',
  },
  disabledContainer: {
    opacity: 0.5,
  },
  content: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  verticalContent: {
    flexDirection: 'column',
    alignItems: 'center',
  },
  textContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  verticalTextContainer: {
    flexDirection: 'column',
    alignItems: 'center',
    marginBottom: 16,
  },
  iconContainer: {
    marginRight: 12,
  },
  textContent: {
    flex: 1,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  selectedTitle: {
    color: '#FF6B35',
  },
  disabledTitle: {
    color: '#666666',
  },
  description: {
    color: '#CCCCCC',
    fontSize: 14,
    lineHeight: 20,
  },
  selectedDescription: {
    color: '#FFB399',
  },
  disabledDescription: {
    color: '#666666',
  },
  switchWrapper: {
    marginLeft: 16,
  },
  verticalSwitchWrapper: {
    marginLeft: 0,
  },
  switch: {
    transform: [{ scaleX: 1.2 }, { scaleY: 1.2 }],
  },
  listContainer: {
    width: '100%',
  },
  listItem: {
    marginBottom: 12,
  },
});

export { SwitchSelect, SwitchSelectList };
export default SwitchSelect; 