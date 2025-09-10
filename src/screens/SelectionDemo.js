import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { 
  SingleSelectCard, 
  MultiSelectCard, 
  DropdownSelect, 
  SliderSelect, 
  SwitchSelect,
  SwitchSelectList,
  SelectionUtils 
} from '../components/selection';

const SelectionDemo = ({ navigation }) => {
  const [selections, setSelections] = useState({
    singleSelect: '',
    multiSelect: [],
    dropdown: '',
    slider: 5,
    switch: false,
    switchList: {},
  });

  // Sample data for demonstrations
  const sampleOptions = [
    { id: 'option1', title: 'Option 1', description: 'First option description' },
    { id: 'option2', title: 'Option 2', description: 'Second option description' },
    { id: 'option3', title: 'Option 3', description: 'Third option description' },
    { id: 'option4', title: 'Option 4', description: 'Fourth option description' },
  ];

  const fitnessGoals = [
    { id: 'weight_loss', title: 'Weight Loss', description: 'Lose body fat and get lean' },
    { id: 'muscle_gain', title: 'Muscle Gain', description: 'Build muscle mass and strength' },
    { id: 'endurance', title: 'Endurance', description: 'Improve cardiovascular fitness' },
    { id: 'flexibility', title: 'Flexibility', description: 'Increase mobility and range of motion' },
    { id: 'general_fitness', title: 'General Fitness', description: 'Overall health and wellness' },
  ];

  const workoutTypes = SelectionUtils.arrayToOptions([
    'Strength Training',
    'Cardio',
    'HIIT',
    'Yoga',
    'Pilates',
    'CrossFit',
    'Running',
    'Swimming'
  ]);

  const preferenceOptions = [
    { id: 'notifications', title: 'Push Notifications', description: 'Receive workout reminders' },
    { id: 'progress_tracking', title: 'Progress Tracking', description: 'Track your fitness progress' },
    { id: 'social_sharing', title: 'Social Sharing', description: 'Share achievements with friends' },
    { id: 'data_sync', title: 'Data Sync', description: 'Sync with fitness apps' },
  ];

  const handleSelectionChange = (key, value) => {
    setSelections(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const handleSwitchListChange = (optionId, value) => {
    setSelections(prev => ({
      ...prev,
      switchList: {
        ...prev.switchList,
        [optionId]: value
      }
    }));
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['#1a1a1a', '#2a2a2a']}
        style={styles.gradient}
      >
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.title}>Selection Components Demo</Text>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Single Select Card */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Single Select Card</Text>
            <Text style={styles.sectionDescription}>
              Choose one option from the list
            </Text>
            <SingleSelectCard
              options={sampleOptions}
              selectedValue={selections.singleSelect}
              onSelect={(value) => handleSelectionChange('singleSelect', value)}
              style={styles.selectionContainer}
            />
            <Text style={styles.resultText}>
              Selected: {selections.singleSelect || 'None'}
            </Text>
          </View>

          {/* Multi Select Card */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Multi Select Card</Text>
            <Text style={styles.sectionDescription}>
              Choose multiple options (max 3)
            </Text>
            <MultiSelectCard
              options={workoutTypes}
              selectedValues={selections.multiSelect}
              onSelect={(values) => handleSelectionChange('multiSelect', values)}
              style={styles.selectionContainer}
              numColumns={2}
              showDescription={false}
              maxSelections={3}
            />
            <Text style={styles.resultText}>
              Selected: {selections.multiSelect.join(', ') || 'None'}
            </Text>
          </View>

          {/* Dropdown Select */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Dropdown Select</Text>
            <Text style={styles.sectionDescription}>
              Dropdown selection with search
            </Text>
            <DropdownSelect
              options={fitnessGoals}
              selectedValue={selections.dropdown}
              onSelect={(value) => handleSelectionChange('dropdown', value)}
              placeholder="Select your fitness goal"
              showSearch={true}
              title="Choose Your Goal"
              style={styles.selectionContainer}
            />
            <Text style={styles.resultText}>
              Selected: {selections.dropdown || 'None'}
            </Text>
          </View>

          {/* Slider Select */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Slider Select</Text>
            <Text style={styles.sectionDescription}>
              Select a value using a slider
            </Text>
            <SliderSelect
              value={selections.slider}
              onValueChange={(value) => handleSelectionChange('slider', value)}
              minimumValue={1}
              maximumValue={10}
              step={1}
              title="Motivation Level"
              minimumLabel="Low"
              maximumLabel="High"
              formatValue={(val) => `${val}/10`}
              style={styles.selectionContainer}
            />
            <Text style={styles.resultText}>
              Selected: {selections.slider}/10
            </Text>
          </View>

          {/* Single Switch */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Switch Select</Text>
            <Text style={styles.sectionDescription}>
              Toggle switch for boolean values
            </Text>
            <SwitchSelect
              value={selections.switch}
              onValueChange={(value) => handleSelectionChange('switch', value)}
              title="Enable Premium Features"
              description="Access advanced workout plans and nutrition tracking"
              style={styles.selectionContainer}
            />
            <Text style={styles.resultText}>
              Selected: {selections.switch ? 'Enabled' : 'Disabled'}
            </Text>
          </View>

          {/* Switch List */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Switch Select List</Text>
            <Text style={styles.sectionDescription}>
              Multiple switch options
            </Text>
            <SwitchSelectList
              options={preferenceOptions}
              values={selections.switchList}
              onValueChange={handleSwitchListChange}
              style={styles.selectionContainer}
            />
            <Text style={styles.resultText}>
              Enabled: {Object.entries(selections.switchList)
                .filter(([_, enabled]) => enabled)
                .map(([key, _]) => key)
                .join(', ') || 'None'}
            </Text>
          </View>

          {/* Validation Example */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Validation Example</Text>
            <Text style={styles.sectionDescription}>
              Using SelectionUtils for validation
            </Text>
            <View style={styles.validationContainer}>
              <Text style={styles.validationText}>
                Single Select Validation:
              </Text>
              <Text style={styles.validationResult}>
                {SelectionUtils.validateSelection(
                  selections.singleSelect,
                  sampleOptions,
                  { required: true }
                ).isValid ? '✅ Valid' : '❌ Required'}
              </Text>
              
              <Text style={styles.validationText}>
                Multi Select Validation:
              </Text>
              <Text style={styles.validationResult}>
                {SelectionUtils.validateSelection(
                  selections.multiSelect,
                  workoutTypes,
                  { minSelections: 2, maxSelections: 3 }
                ).isValid ? '✅ Valid' : '❌ Select 2-3 options'}
              </Text>
            </View>
          </View>
        </ScrollView>
      </LinearGradient>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a',
  },
  gradient: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  backButton: {
    padding: 8,
    marginRight: 16,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: 'bold',
    flex: 1,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  sectionDescription: {
    color: '#CCCCCC',
    fontSize: 14,
    marginBottom: 16,
  },
  selectionContainer: {
    marginBottom: 16,
  },
  resultText: {
    color: '#FF6B35',
    fontSize: 14,
    fontWeight: '500',
    fontStyle: 'italic',
  },
  validationContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  validationText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 4,
  },
  validationResult: {
    color: '#CCCCCC',
    fontSize: 14,
    marginBottom: 12,
  },
});

export default SelectionDemo; 