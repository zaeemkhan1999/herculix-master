import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  ActivityIndicator,
  Alert,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { HerculixColors, HerculixGradients } from '../../theme/colors';
import { supabase } from '../../config/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { trackNutritionActivity } from '../../lib/progress/activityTracker';
import { 
  searchFoods, 
  getFoodDetails, 
  getFoodSuggestions,
  calculateMacrosFromUSDA,
  estimateMacrosFromDescription,
  FoodMacros,
  FoodSearchResult,
  USDAFood
} from '../../lib/api/usda';
import EnhancedMealPlanBuilder from './EnhancedMealPlanBuilder';

const { width, height } = Dimensions.get('window');

interface Message {
  id: string;
  type: 'user' | 'coach';
  text: string;
  timestamp: Date;
  actionButtons?: ActionButton[];
  foodSuggestions?: FoodSearchResult[];
  macroEstimate?: FoodMacros;
}

interface ActionButton {
  id: string;
  text: string;
  action: 'log_food' | 'create_meal_plan' | 'set_macros' | 'search_food' | 'manual_entry' | 'refresh';
  icon?: string;
}

interface NutritionCoachModalProps {
  visible: boolean;
  onClose: () => void;
  initialAction?: 'log_food' | 'meal_plan' | 'macro_setup';
}

export default function NutritionCoachModal({ 
  visible, 
  onClose, 
  initialAction 
}: NutritionCoachModalProps) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [showFoodSearch, setShowFoodSearch] = useState(false);
  const [foodSearchResults, setFoodSearchResults] = useState<FoodSearchResult[]>([]);
  const [selectedFood, setSelectedFood] = useState<USDAFood | null>(null);
  const [servingSize, setServingSize] = useState('100');
  const [showMealPlanBuilder, setShowMealPlanBuilder] = useState(false);
  
  const scrollViewRef = useRef<ScrollView>(null);

  useEffect(() => {
    if (visible) {
      initializeChat();
    }
  }, [visible, initialAction]);

  const initializeChat = () => {
    let welcomeMessage = '';
    let actionButtons: ActionButton[] = [];

    switch (initialAction) {
      case 'log_food':
        welcomeMessage = "Hi! I'm your nutrition coach. I can help you log food or create a food plan you can check off throughout the day. What would you like to do?";
        actionButtons = [
          { id: 'describe_food', text: 'Add Food to Plan', action: 'log_food', icon: 'list-circle' },
          { id: 'search_database', text: 'Search Food Database', action: 'search_food', icon: 'search' },
          { id: 'log_now', text: 'Log Food Now', action: 'log_food', icon: 'checkmark-circle' }
        ];
        break;
      case 'meal_plan':
        welcomeMessage = "Let's create a personalized food plan! I'll suggest specific foods you can check off as you eat them throughout the day.";
        actionButtons = [
          { id: 'create_meal_plan', text: 'Build Food Plan', action: 'create_meal_plan', icon: 'construct' },
          { id: 'add_foods', text: 'Add Individual Foods', action: 'log_food', icon: 'add-circle' },
          { id: 'nutrition_tips', text: 'Get Nutrition Tips', action: 'log_food', icon: 'bulb' }
        ];
        break;
      default:
        welcomeMessage = "Hi! I'm your nutrition coach. I can help you build a food plan with specific foods to check off, or log individual foods. What sounds good?";
        actionButtons = [
          { id: 'build_plan', text: 'Build Food Plan', action: 'create_meal_plan', icon: 'checkbox' },
          { id: 'log_food', text: 'Add Individual Food', action: 'log_food', icon: 'add-circle' },
          { id: 'set_macros', text: 'Set Macro Goals', action: 'set_macros', icon: 'analytics' }
        ];
    }

    const initialMessage: Message = {
      id: Date.now().toString(),
      type: 'coach',
      text: welcomeMessage,
      timestamp: new Date(),
      actionButtons
    };

    setMessages([initialMessage]);
  };

  const handleSendMessage = async () => {
    if (!inputText.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      text: inputText,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setLoading(true);

    try {
      // Process user input based on context
      await processUserInput(inputText);
    } catch (error) {
      console.error('Error processing input:', error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'coach',
        text: "I'm sorry, I encountered an error processing your request. Please try again.",
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const processUserInput = async (input: string) => {
    const lowerInput = input.toLowerCase();

    // Check if user is describing food
    if (lowerInput.includes('ate') || lowerInput.includes('had') || 
        lowerInput.includes('chicken') || lowerInput.includes('rice') ||
        lowerInput.includes('apple') || lowerInput.includes('bread') ||
        isFoodDescription(lowerInput)) {
      
      await handleFoodDescription(input);
    } else {
      // General response
      const responseMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'coach',
        text: `I understand you said: "${input}". How can I help you with your nutrition today?`,
        timestamp: new Date(),
        actionButtons: [
          { id: 'log_food', text: 'Log Food', action: 'log_food', icon: 'add-circle' },
          { id: 'search_food', text: 'Search Database', action: 'search_food', icon: 'search' }
        ]
      };
      setMessages(prev => [...prev, responseMessage]);
    }
  };

  const handleFoodDescription = async (description: string) => {
    try {
      // Step 1: Search USDA database first
      const suggestions = await getFoodSuggestions(description);
      
      if (suggestions.length > 0) {
        // Use USDA data as primary source
        const bestMatch = suggestions[0];
        const foodDetails = await getFoodDetails(bestMatch.fdcId);
        const servingGrams = calculateServingSize(description, 'medium');
        const macroEstimate = calculateMacrosFromUSDA(foodDetails, servingGrams);

        const responseMessage: Message = {
          id: (Date.now() + 1).toString(),
          type: 'coach',
          text: `Found "${bestMatch.description}" in the USDA database. Here are the verified nutrition facts for ${servingGrams}g:`,
          timestamp: new Date(),
          macroEstimate,
          foodSuggestions: suggestions.length > 1 ? suggestions.slice(1, 4) : undefined,
          actionButtons: [
            { id: 'add_to_plan', text: 'Add to Food Plan', action: 'log_food' as const, icon: 'list-circle' },
            { id: 'use_estimate', text: 'Log Now', action: 'log_food' as const, icon: 'checkmark-circle' },
            ...(suggestions.length > 1 ? [{ id: 'pick_database', text: 'See Other Options', action: 'search_food' as const, icon: 'list' }] : []),
            { id: 'adjust_serving', text: 'Adjust Serving Size', action: 'log_food' as const, icon: 'resize' }
          ]
        };

        setMessages(prev => [...prev, responseMessage]);
      } else {
        // Step 2: Fallback to estimation only if no USDA match
        const macroEstimate = await estimateMacrosFromDescription(description);
        
        const responseMessage: Message = {
          id: (Date.now() + 1).toString(),
          type: 'coach',
          text: `I couldn't find "${description}" in the USDA database, so I've provided an estimate based on similar foods. For more accuracy, try searching with a more specific food name.`,
          timestamp: new Date(),
          macroEstimate,
          actionButtons: [
            { id: 'use_estimate', text: 'Log Estimate', action: 'log_food' as const, icon: 'checkmark-circle' },
            { id: 'search_food', text: 'Search Database', action: 'search_food' as const, icon: 'search' },
            { id: 'try_again', text: 'Try Different Description', action: 'log_food' as const, icon: 'refresh' }
          ]
        };

        setMessages(prev => [...prev, responseMessage]);
      }
    } catch (error) {
      console.error('Error processing food description:', error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'coach',
        text: "I had trouble finding nutrition data for that food. Could you try a more specific name or search the database directly?",
        timestamp: new Date(),
        actionButtons: [
          { id: 'search_food', text: 'Search Database', action: 'search_food' as const, icon: 'search' },
          { id: 'try_again', text: 'Try Different Description', action: 'log_food' as const, icon: 'refresh' }
        ]
      };
      setMessages(prev => [...prev, errorMessage]);
    }
  };

  // Helper function to calculate serving size from description
  const calculateServingSize = (description: string, defaultSize: string = 'medium'): number => {
    const desc = description.toLowerCase();
    
    // Extract quantities from description
    const quantityMatch = desc.match(/(\d+(?:\.\d+)?)\s*(cups?|ounces?|oz|grams?|g|pieces?|slices?)/);
    if (quantityMatch) {
      const quantity = parseFloat(quantityMatch[1]);
      const unit = quantityMatch[2].toLowerCase();
      
      switch (unit) {
        case 'cup':
        case 'cups':
          return quantity * 240; // Average cup in grams
        case 'ounce':
        case 'ounces':
        case 'oz':
          return quantity * 28.35;
        case 'gram':
        case 'grams':
        case 'g':
          return quantity;
        case 'piece':
        case 'pieces':
          return quantity * 100; // Average piece
        case 'slice':
        case 'slices':
          return quantity * 30; // Average slice
      }
    }
    
    // Default serving sizes based on food type
    if (desc.includes('chicken') || desc.includes('fish') || desc.includes('meat')) {
      return 150; // Typical protein serving
    } else if (desc.includes('rice') || desc.includes('pasta')) {
      return 100; // Cooked grains
    } else if (desc.includes('bread')) {
      return 30; // One slice
    } else if (desc.includes('fruit')) {
      return 150; // Medium fruit
    }
    
    return 100; // Default 100g
  };

  const isFoodDescription = (text: string): boolean => {
    const foodKeywords = [
      'chicken', 'beef', 'fish', 'rice', 'pasta', 'bread', 'egg', 'milk',
      'apple', 'banana', 'potato', 'cheese', 'yogurt', 'salad', 'sandwich',
      'pizza', 'burger', 'steak', 'soup', 'cereal', 'oatmeal'
    ];
    
    return foodKeywords.some(keyword => text.includes(keyword));
  };

  const saveSuggestedFoods = async (foods: Array<{
    food_name: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    serving_size: string;
    meal_type: string;
    suggested_time?: string;
  }>) => {
    if (!user) return false;

    try {
      const { error } = await supabase
        .from('suggested_foods')
        .insert(
          foods.map(food => ({
            user_id: user.id,
            food_name: food.food_name,
            calories: food.calories,
            protein: food.protein,
            carbs: food.carbs,
            fat: food.fat,
            serving_size: food.serving_size,
            meal_type: food.meal_type,
            suggested_time: food.suggested_time,
            date: new Date().toISOString().split('T')[0],
            is_completed: false
          }))
        );

      if (error) throw error;
      return true;
    } catch (error) {
      console.error('Error saving suggested foods:', error);
      return false;
    }
  };

  const handleActionButton = async (action: string, buttonId: string) => {
    switch (action) {
      case 'log_food':
        if (buttonId === 'describe_food') {
          const promptMessage: Message = {
            id: Date.now().toString(),
            type: 'coach',
            text: "Great! Describe what you ate or what you want to eat. I'll find the nutrition info and you can check it off when you eat it.",
            timestamp: new Date()
          };
          setMessages(prev => [...prev, promptMessage]);
        } else if (buttonId === 'use_estimate') {
          // Use the macro estimate from the last message
          const lastMessage = messages[messages.length - 1];
          if (lastMessage.macroEstimate) {
            await logFoodToDatabase('AI Estimate', lastMessage.macroEstimate);
          }
        } else if (buttonId === 'add_to_plan') {
          // Add to suggested foods instead of logging immediately
          const lastMessage = messages[messages.length - 1];
          if (lastMessage.macroEstimate) {
            const success = await saveSuggestedFoods([{
              food_name: lastMessage.text.match(/Found "(.+)" in/)?.[1] || 'AI Estimate',
              calories: lastMessage.macroEstimate.calories,
              protein: lastMessage.macroEstimate.protein,
              carbs: lastMessage.macroEstimate.carbs,
              fat: lastMessage.macroEstimate.fat,
              serving_size: lastMessage.text.match(/(\d+g)/)?.[1] || '100g',
              meal_type: 'snack'
            }]);

            if (success) {
              const responseMessage: Message = {
                id: Date.now().toString(),
                type: 'coach',
                text: "✅ Added to your food plan! You can now check it off in the nutrition screen when you eat it.",
                timestamp: new Date(),
                actionButtons: [
                  { id: 'add_more', text: 'Add More Foods', action: 'log_food', icon: 'add-circle' },
                  { id: 'build_meal_plan', text: 'Build Full Meal Plan', action: 'create_meal_plan', icon: 'calendar' }
                ]
              };
              setMessages(prev => [...prev, responseMessage]);
            }
          }
        }
        break;
      case 'create_meal_plan':
        if (buttonId === 'create_meal_plan') {
          await handleMealPlanCreation();
        }
        break;
      case 'search_food':
        setShowFoodSearch(true);
        break;
      case 'set_macros':
        handleMacroSetup();
        break;
    }
  };

  const handleMealPlanCreation = async () => {
    const message: Message = {
      id: Date.now().toString(),
      type: 'coach',
      text: "I'll create a custom food plan for you! Tell me your goals and preferences, and I'll suggest specific foods you can check off throughout the day.",
      timestamp: new Date(),
      actionButtons: [
        { id: 'cutting_plan', text: 'Cutting Plan', action: 'create_meal_plan', icon: 'trending-down' },
        { id: 'bulking_plan', text: 'Bulking Plan', action: 'create_meal_plan', icon: 'trending-up' },
        { id: 'maintenance_plan', text: 'Maintenance Plan', action: 'create_meal_plan', icon: 'remove' },
        { id: 'custom_plan', text: 'Custom Plan', action: 'create_meal_plan', icon: 'construct' }
      ]
    };
    setMessages(prev => [...prev, message]);
  };

  const handleMacroSetup = () => {
    const message: Message = {
      id: Date.now().toString(),
      type: 'coach',
      text: "I can help you set up your macro goals! I'll calculate them based on your profile, or you can set them manually. What's your current goal?",
      timestamp: new Date(),
      actionButtons: [
        { id: 'cutting', text: 'Fat Loss/Cutting', action: 'set_macros', icon: 'trending-down' },
        { id: 'bulking', text: 'Muscle Gain/Bulking', action: 'set_macros', icon: 'trending-up' },
        { id: 'maintaining', text: 'Maintain Weight', action: 'set_macros', icon: 'remove' },
        { id: 'manual', text: 'Set Manually', action: 'manual_entry', icon: 'calculator' }
      ]
    };
    setMessages(prev => [...prev, message]);
  };

  const handleMealPlanCreated = (planId: string) => {
    const message: Message = {
      id: Date.now().toString(),
      type: 'coach',
      text: "🎉 Awesome! Your meal plan has been created successfully! You can now view it in the Conquer tab under your nutrition tracking.",
      timestamp: new Date(),
      actionButtons: [
        { id: 'log_food', text: 'Log Food Now', action: 'log_food', icon: 'add-circle' },
        { id: 'view_plans', text: 'View All Plans', action: 'log_food', icon: 'list' }
      ]
    };
    setMessages(prev => [...prev, message]);
  };

  const logFoodToDatabase = async (foodName: string, macros: FoodMacros) => {
    try {
      if (!user) throw new Error('User not authenticated');

      const { error } = await supabase
        .from('food_log')
        .insert({
          user_id: user.id,
          food_name: foodName,
          calories: macros.calories,
          protein: macros.protein,
          carbs: macros.carbs,
          fat: macros.fat,
          date: new Date().toISOString().split('T')[0],
          source: 'nutrition_coach'
        });

      if (error) throw error;

      // Track nutrition activity for progress streaks
      await trackNutritionActivity(user.id);

      const successMessage: Message = {
        id: Date.now().toString(),
        type: 'coach',
        text: `Successfully logged ${foodName}! Calories: ${macros.calories}, Protein: ${macros.protein}g, Carbs: ${macros.carbs}g, Fat: ${macros.fat}g`,
        timestamp: new Date(),
        actionButtons: [
          { id: 'log_more', text: 'Log More Food', action: 'log_food', icon: 'add-circle' },
          { id: 'view_day', text: 'View Today\'s Nutrition', action: 'search_food', icon: 'analytics' }
        ]
      };

      setMessages(prev => [...prev, successMessage]);
    } catch (error) {
      console.error('Error logging food:', error);
      Alert.alert('Error', 'Failed to log food. Please try again.');
    }
  };

  const renderMessage = (message: Message) => (
    <View key={message.id} style={[
      styles.messageContainer,
      message.type === 'user' ? styles.userMessage : styles.coachMessage
    ]}>
      <Text style={[
        styles.messageText,
        message.type === 'user' ? styles.userMessageText : styles.coachMessageText
      ]}>
        {message.text}
      </Text>

      {message.macroEstimate && (
        <View style={styles.macroEstimateContainer}>
          <Text style={styles.macroEstimateTitle}>Estimated Nutrition:</Text>
          <View style={styles.macroRow}>
            <Text style={styles.macroText}>Calories: {message.macroEstimate.calories}</Text>
            <Text style={styles.macroText}>Protein: {message.macroEstimate.protein}g</Text>
          </View>
          <View style={styles.macroRow}>
            <Text style={styles.macroText}>Carbs: {message.macroEstimate.carbs}g</Text>
            <Text style={styles.macroText}>Fat: {message.macroEstimate.fat}g</Text>
          </View>
        </View>
      )}

      {message.foodSuggestions && message.foodSuggestions.length > 0 && (
        <View style={styles.foodSuggestionsContainer}>
          <Text style={styles.suggestionsTitle}>Database Matches:</Text>
          {message.foodSuggestions.slice(0, 3).map((food) => (
            <TouchableOpacity
              key={food.fdcId}
              style={styles.foodSuggestionItem}
              onPress={() => handleFoodSelection(food)}
            >
              <Text style={styles.foodSuggestionText}>{food.description}</Text>
              {food.brandOwner && (
                <Text style={styles.foodBrandText}>{food.brandOwner}</Text>
              )}
            </TouchableOpacity>
          ))}
        </View>
      )}

      {message.actionButtons && (
        <View style={styles.actionButtonsContainer}>
          {message.actionButtons.map((button) => (
            <TouchableOpacity
              key={button.id}
              style={styles.actionButton}
              onPress={() => handleActionButton(button.action, button.id)}
            >
              <LinearGradient
                colors={HerculixGradients.primary as any}
                style={styles.actionButtonGradient}
              >
                {button.icon && (
                  <Ionicons name={button.icon as any} size={16} color={HerculixColors.light.snow} />
                )}
                <Text style={styles.actionButtonText}>{button.text}</Text>
              </LinearGradient>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );

  const handleFoodSelection = async (food: FoodSearchResult) => {
    try {
      setLoading(true);
      const foodDetails = await getFoodDetails(food.fdcId);
      const macros = calculateMacrosFromUSDA(foodDetails, 100);
      
      const message: Message = {
        id: Date.now().toString(),
        type: 'coach',
        text: `Found: ${food.description}. Here are the nutrition facts per 100g:`,
        timestamp: new Date(),
        macroEstimate: macros,
        actionButtons: [
          { id: 'log_this', text: 'Log This Food', action: 'log_food', icon: 'checkmark-circle' },
          { id: 'adjust_serving', text: 'Adjust Serving Size', action: 'manual_entry', icon: 'resize' }
        ]
      };

      setMessages(prev => [...prev, message]);
      setSelectedFood(foodDetails);
    } catch (error) {
      console.error('Error getting food details:', error);
      Alert.alert('Error', 'Failed to get food details');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.container}>
        <LinearGradient
          colors={HerculixGradients.dark as any}
          style={styles.header}
        >
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={HerculixColors.light.snow} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Nutrition Coach</Text>
          <View style={styles.headerSpacer} />
        </LinearGradient>

        <ScrollView
          ref={scrollViewRef}
          style={styles.messagesContainer}
          contentContainerStyle={styles.messagesContent}
          onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
        >
          {messages.map(renderMessage)}
          
          {loading && (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" color={HerculixColors.primary.ocean} />
              <Text style={styles.loadingText}>Thinking...</Text>
            </View>
          )}
        </ScrollView>

        <View style={styles.inputContainer}>
          <TextInput
            style={styles.textInput}
            value={inputText}
            onChangeText={setInputText}
            placeholder="Describe your food or ask a question..."
            placeholderTextColor={HerculixColors.secondary.silver}
            multiline
            maxLength={500}
          />
          <TouchableOpacity
            style={[styles.sendButton, !inputText.trim() && styles.sendButtonDisabled]}
            onPress={handleSendMessage}
            disabled={!inputText.trim() || loading}
          >
            <Ionicons 
              name="send" 
              size={20} 
              color={inputText.trim() ? HerculixColors.light.snow : HerculixColors.secondary.silver} 
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Meal Plan Builder Modal */}
      <EnhancedMealPlanBuilder
        visible={showMealPlanBuilder}
        onClose={() => setShowMealPlanBuilder(false)}
        onPlanCreated={handleMealPlanCreated}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: HerculixColors.background.primary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
  },
  closeButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: HerculixColors.opacity.white20,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
    fontFamily: 'monospace',
  },
  headerSpacer: {
    width: 40,
  },
  messagesContainer: {
    flex: 1,
    paddingHorizontal: 20,
  },
  messagesContent: {
    paddingVertical: 20,
  },
  messageContainer: {
    marginBottom: 16,
    maxWidth: '85%',
  },
  userMessage: {
    alignSelf: 'flex-end',
    backgroundColor: HerculixColors.primary.ocean,
    borderRadius: 16,
    borderBottomRightRadius: 4,
    padding: 12,
  },
  coachMessage: {
    alignSelf: 'flex-start',
    backgroundColor: HerculixColors.opacity.white10,
    borderRadius: 16,
    borderBottomLeftRadius: 4,
    padding: 12,
  },
  messageText: {
    fontSize: 16,
    fontFamily: 'monospace',
    lineHeight: 20,
  },
  userMessageText: {
    color: HerculixColors.light.snow,
  },
  coachMessageText: {
    color: HerculixColors.light.snow,
  },
  macroEstimateContainer: {
    marginTop: 12,
    padding: 12,
    backgroundColor: HerculixColors.opacity.emerald10,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: HerculixColors.accent.emerald,
  },
  macroEstimateTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: HerculixColors.accent.emerald,
    marginBottom: 8,
    fontFamily: 'monospace',
  },
  macroRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  macroText: {
    fontSize: 12,
    color: HerculixColors.light.snow,
    fontFamily: 'monospace',
  },
  foodSuggestionsContainer: {
    marginTop: 12,
  },
  suggestionsTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: HerculixColors.secondary.silver,
    marginBottom: 8,
    fontFamily: 'monospace',
  },
  foodSuggestionItem: {
    padding: 8,
    backgroundColor: HerculixColors.opacity.ocean10,
    borderRadius: 6,
    marginBottom: 4,
  },
  foodSuggestionText: {
    fontSize: 12,
    color: HerculixColors.light.snow,
    fontFamily: 'monospace',
  },
  foodBrandText: {
    fontSize: 10,
    color: HerculixColors.secondary.silver,
    fontFamily: 'monospace',
    marginTop: 2,
  },
  actionButtonsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  actionButton: {
    borderRadius: 8,
    overflow: 'hidden',
  },
  actionButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 4,
  },
  actionButtonText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: HerculixColors.light.snow,
    fontFamily: 'monospace',
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    alignSelf: 'flex-start',
  },
  loadingText: {
    fontSize: 14,
    color: HerculixColors.secondary.silver,
    marginLeft: 8,
    fontFamily: 'monospace',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: HerculixColors.background.secondary,
    borderTopWidth: 1,
    borderTopColor: HerculixColors.opacity.ocean20,
  },
  textInput: {
    flex: 1,
    backgroundColor: HerculixColors.opacity.white10,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginRight: 12,
    color: HerculixColors.light.snow,
    fontSize: 16,
    fontFamily: 'monospace',
    maxHeight: 100,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: HerculixColors.primary.ocean,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: HerculixColors.secondary.charcoal,
  },
}); 