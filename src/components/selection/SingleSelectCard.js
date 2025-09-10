import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

const SingleSelectCard = ({ 
  options, 
  selectedValue, 
  onSelect, 
  style,
  cardStyle,
  showDescription = true,
  iconName = 'checkmark-circle'
}) => {
  return (
    <View style={[styles.container, style]}>
      {options.map((option) => (
        <TouchableOpacity
          key={option.id}
          style={[
            styles.card,
            selectedValue === option.id && styles.selectedCard,
            cardStyle
          ]}
          onPress={() => onSelect(option.id)}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={
              selectedValue === option.id
                ? ['rgba(255, 107, 53, 0.15)', 'rgba(255, 107, 53, 0.05)']
                : ['rgba(255, 255, 255, 0.08)', 'rgba(255, 255, 255, 0.02)']
            }
            style={styles.cardGradient}
          >
            <View style={styles.cardContent}>
              <View style={styles.textContainer}>
                <Text style={[
                  styles.title,
                  selectedValue === option.id && styles.selectedTitle
                ]}>
                  {option.title}
                </Text>
                {showDescription && option.description && (
                  <Text style={[
                    styles.description,
                    selectedValue === option.id && styles.selectedDescription
                  ]}>
                    {option.description}
                  </Text>
                )}
              </View>
              <View style={styles.iconContainer}>
                <Ionicons
                  name={selectedValue === option.id ? iconName : 'radio-button-off'}
                  size={24}
                  color={selectedValue === option.id ? '#FF6B35' : '#666666'}
                />
              </View>
            </View>
          </LinearGradient>
        </TouchableOpacity>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  card: {
    marginBottom: 12,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  selectedCard: {
    borderColor: '#FF6B35',
  },
  cardGradient: {
    padding: 16,
  },
  cardContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  textContainer: {
    flex: 1,
    marginRight: 16,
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
  description: {
    color: '#CCCCCC',
    fontSize: 14,
    lineHeight: 20,
  },
  selectedDescription: {
    color: '#FFB399',
  },
  iconContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default SingleSelectCard; 