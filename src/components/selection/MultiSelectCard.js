import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

const MultiSelectCard = ({ 
  options, 
  selectedValues = [], 
  onSelect, 
  style,
  cardStyle,
  showDescription = true,
  iconName = 'checkmark-circle',
  numColumns = 1,
  maxSelections = null,
  minSelections = 0
}) => {
  const handleSelect = (optionId) => {
    const isSelected = selectedValues.includes(optionId);
    
    if (isSelected) {
      // Remove from selection
      const newValues = selectedValues.filter(id => id !== optionId);
      if (newValues.length >= minSelections) {
        onSelect(newValues);
      }
    } else {
      // Add to selection
      if (maxSelections === null || selectedValues.length < maxSelections) {
        onSelect([...selectedValues, optionId]);
      }
    }
  };

  const renderItem = ({ item: option }) => {
    const isSelected = selectedValues.includes(option.id);
    
    return (
      <TouchableOpacity
        style={[
          styles.card,
          isSelected && styles.selectedCard,
          numColumns > 1 && styles.gridCard,
          cardStyle
        ]}
        onPress={() => handleSelect(option.id)}
        activeOpacity={0.8}
      >
        <LinearGradient
          colors={
            isSelected
              ? ['rgba(255, 107, 53, 0.15)', 'rgba(255, 107, 53, 0.05)']
              : ['rgba(255, 255, 255, 0.08)', 'rgba(255, 255, 255, 0.02)']
          }
          style={styles.cardGradient}
        >
          <View style={styles.cardContent}>
            <View style={styles.textContainer}>
              <Text style={[
                styles.title,
                isSelected && styles.selectedTitle
              ]}>
                {option.title}
              </Text>
              {showDescription && option.description && (
                <Text style={[
                  styles.description,
                  isSelected && styles.selectedDescription
                ]}>
                  {option.description}
                </Text>
              )}
            </View>
            <View style={styles.iconContainer}>
              <Ionicons
                name={isSelected ? iconName : 'square-outline'}
                size={24}
                color={isSelected ? '#FF6B35' : '#666666'}
              />
            </View>
          </View>
        </LinearGradient>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, style]}>
      {maxSelections && (
        <Text style={styles.selectionInfo}>
          {selectedValues.length} / {maxSelections} selected
        </Text>
      )}
      <FlatList
        data={options}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        numColumns={numColumns}
        columnWrapperStyle={numColumns > 1 ? styles.row : null}
        showsVerticalScrollIndicator={false}
        scrollEnabled={false}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  selectionInfo: {
    color: '#CCCCCC',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 16,
  },
  row: {
    justifyContent: 'space-between',
  },
  card: {
    marginBottom: 12,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  gridCard: {
    width: '48%',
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

export default MultiSelectCard; 