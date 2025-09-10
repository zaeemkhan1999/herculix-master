import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  Modal, 
  ScrollView, 
  Dimensions,
  TextInput
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

const DropdownSelect = ({ 
  options, 
  selectedValue, 
  onSelect, 
  placeholder = 'Select an option',
  style,
  disabled = false,
  showSearch = false,
  searchPlaceholder = 'Search...',
  title = null
}) => {
  const [modalVisible, setModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const selectedOption = options.find(option => option.id === selectedValue);
  
  const filteredOptions = showSearch 
    ? options.filter(option => 
        option.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (option.description && option.description.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    : options;

  const handleSelect = (value) => {
    onSelect(value);
    setModalVisible(false);
    setSearchQuery('');
  };

  return (
    <View style={[styles.container, style]}>
      <TouchableOpacity
        style={[
          styles.selector,
          disabled && styles.disabled,
          selectedValue && styles.selected
        ]}
        onPress={() => !disabled && setModalVisible(true)}
        activeOpacity={0.8}
      >
        <LinearGradient
          colors={
            selectedValue
              ? ['rgba(255, 107, 53, 0.15)', 'rgba(255, 107, 53, 0.05)']
              : ['rgba(255, 255, 255, 0.08)', 'rgba(255, 255, 255, 0.02)']
          }
          style={styles.selectorGradient}
        >
          <View style={styles.selectorContent}>
            <View style={styles.textContainer}>
              <Text style={[
                styles.selectorText,
                selectedValue && styles.selectedText,
                disabled && styles.disabledText
              ]}>
                {selectedOption ? selectedOption.title : placeholder}
              </Text>
              {selectedOption && selectedOption.description && (
                <Text style={[
                  styles.selectorDescription,
                  selectedValue && styles.selectedDescription
                ]}>
                  {selectedOption.description}
                </Text>
              )}
            </View>
            <Ionicons
              name={modalVisible ? 'chevron-up' : 'chevron-down'}
              size={24}
              color={disabled ? '#666666' : selectedValue ? '#FF6B35' : '#CCCCCC'}
            />
          </View>
        </LinearGradient>
      </TouchableOpacity>

      <Modal
        animationType="fade"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <LinearGradient
              colors={['#2a2a2a', '#1a1a1a']}
              style={styles.modalGradient}
            >
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  {title || 'Select an option'}
                </Text>
                <TouchableOpacity
                  style={styles.closeButton}
                  onPress={() => setModalVisible(false)}
                >
                  <Ionicons name="close" size={24} color="#CCCCCC" />
                </TouchableOpacity>
              </View>

              {showSearch && (
                <View style={styles.searchContainer}>
                  <LinearGradient
                    colors={['rgba(255, 255, 255, 0.08)', 'rgba(255, 255, 255, 0.02)']}
                    style={styles.searchGradient}
                  >
                    <View style={styles.searchContent}>
                      <Ionicons name="search" size={20} color="#CCCCCC" />
                      <TextInput
                        style={styles.searchInput}
                        placeholder={searchPlaceholder}
                        placeholderTextColor="#666666"
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                      />
                    </View>
                  </LinearGradient>
                </View>
              )}

              <ScrollView style={styles.optionsContainer}>
                {filteredOptions.map((option) => (
                  <TouchableOpacity
                    key={option.id}
                    style={[
                      styles.optionItem,
                      selectedValue === option.id && styles.selectedOption
                    ]}
                    onPress={() => handleSelect(option.id)}
                    activeOpacity={0.8}
                  >
                    <LinearGradient
                      colors={
                        selectedValue === option.id
                          ? ['rgba(255, 107, 53, 0.15)', 'rgba(255, 107, 53, 0.05)']
                          : ['rgba(255, 255, 255, 0.05)', 'rgba(255, 255, 255, 0.01)']
                      }
                      style={styles.optionGradient}
                    >
                      <View style={styles.optionContent}>
                        <View style={styles.optionTextContainer}>
                          <Text style={[
                            styles.optionTitle,
                            selectedValue === option.id && styles.selectedOptionText
                          ]}>
                            {option.title}
                          </Text>
                          {option.description && (
                            <Text style={[
                              styles.optionDescription,
                              selectedValue === option.id && styles.selectedOptionDescription
                            ]}>
                              {option.description}
                            </Text>
                          )}
                        </View>
                        {selectedValue === option.id && (
                          <Ionicons
                            name="checkmark-circle"
                            size={24}
                            color="#FF6B35"
                          />
                        )}
                      </View>
                    </LinearGradient>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </LinearGradient>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  selector: {
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  selected: {
    borderColor: '#FF6B35',
  },
  disabled: {
    opacity: 0.5,
  },
  selectorGradient: {
    padding: 16,
  },
  selectorContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  textContainer: {
    flex: 1,
    marginRight: 16,
  },
  selectorText: {
    color: '#CCCCCC',
    fontSize: 16,
    fontWeight: '500',
  },
  selectedText: {
    color: '#FF6B35',
  },
  disabledText: {
    color: '#666666',
  },
  selectorDescription: {
    color: '#999999',
    fontSize: 14,
    marginTop: 4,
  },
  selectedDescription: {
    color: '#FFB399',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    width: width - 32,
    maxHeight: '80%',
    borderRadius: 16,
    overflow: 'hidden',
  },
  modalGradient: {
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  closeButton: {
    padding: 4,
  },
  searchContainer: {
    marginBottom: 16,
  },
  searchGradient: {
    padding: 12,
    borderRadius: 8,
  },
  searchContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchInput: {
    flex: 1,
    marginLeft: 12,
    color: '#FFFFFF',
    fontSize: 16,
  },
  optionsContainer: {
    maxHeight: 300,
  },
  optionItem: {
    marginBottom: 8,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  selectedOption: {
    borderColor: '#FF6B35',
  },
  optionGradient: {
    padding: 16,
  },
  optionContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  optionTextContainer: {
    flex: 1,
    marginRight: 16,
  },
  optionTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '500',
  },
  selectedOptionText: {
    color: '#FF6B35',
  },
  optionDescription: {
    color: '#CCCCCC',
    fontSize: 14,
    marginTop: 4,
  },
  selectedOptionDescription: {
    color: '#FFB399',
  },
});

export default DropdownSelect; 