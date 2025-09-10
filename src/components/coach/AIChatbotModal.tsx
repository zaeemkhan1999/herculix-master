import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { supabase } from '../../config/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigation } from '@react-navigation/native';

// Enum values for database consistency
const FitnessLevel = {
  beginner: 'beginner',
  intermediate: 'intermediate', 
  advanced: 'advanced',
  expert: 'expert',
  professional: 'professional'
};

const FitnessGoal = {
  lose_weight: 'lose_weight',
  build_muscle: 'build_muscle',
  improve_endurance: 'improve_endurance',
  increase_strength: 'increase_strength',
  general_fitness: 'general_fitness',
  athletic_performance: 'athletic_performance'
};

const TrainingSplit = {
  full_body: 'full_body',
  upper_lower: 'upper_lower',
  push_pull_legs: 'push_pull_legs',
  chest_back_legs_arms: 'chest_back_legs_arms',
  body_part_specific: 'body_part_specific'
};

const GymAccess = {
  commercial_gym: 'commercial_gym',
  home_gym: 'home_gym',
  both: 'both',
  no_gym: 'no_gym',
  outdoor_only: 'outdoor_only'
};

const OPENAI_API_KEY = process.env.EXPO_PUBLIC_OPENAI_API_KEY;

interface Message {
  id: string;
  type: 'user' | 'assistant';
  content: string;
  options?: string[];
  inputType?: 'text' | 'multipleChoice';
  timestamp: Date;
}

interface AIChatbotModalProps {
  visible: boolean;
  onClose: () => void;
  preset?: 'general' | 'fitness' | 'nutrition';
}

export default function AIChatbotModal({ visible, onClose, preset = 'general' }: AIChatbotModalProps) {
  const { user } = useAuth();
  const navigation = useNavigation();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [userWorkouts, setUserWorkouts] = useState<any[]>([]);
  const scrollViewRef = useRef<ScrollView>(null);

  useEffect(() => {
    if (visible) {
      initializeChat();
      loadUserWorkouts();
    }
  }, [visible, preset]);

  const loadUserWorkouts = async () => {
    try {
      if (!user) return;

      const { data, error } = await supabase
        .from('generated_workout')
        .select(`
          *,
          workout_program (
            plan_name,
            split
          )
        `)
        .eq('user_id', user.id)
        .eq('status', 'pending')
        .order('scheduled_date', { ascending: true });

      if (error) throw error;
      setUserWorkouts(data || []);
    } catch (error) {
      console.error('Error loading user workouts:', error);
    }
  };

  const initializeChat = () => {
    const welcomeMessage: Message = {
      id: '1',
      type: 'assistant',
      content: getWelcomeMessage(),
      options: getInitialOptions(),
      inputType: 'multipleChoice',
      timestamp: new Date(),
    };
    setMessages([welcomeMessage]);
  };

  const getWelcomeMessage = () => {
    switch (preset) {
      case 'fitness':
        return "Hi! I'm your AI Fitness Coach! 💪 I can help you with workout planning, exercise selection, and modifying your training routine. What would you like to work on today?";
      case 'nutrition':
        return "Hello! I'm your AI Nutrition Coach! 🥗 I can help you with meal planning, nutrition advice, and dietary recommendations. How can I assist you today?";
      default:
        return "Hey there! I'm your AI Coach! 🎯 I'm here to help you with fitness, nutrition, and achieving your health goals. What would you like to discuss?";
    }
  };

  const getInitialOptions = () => {
    const baseOptions = preset === 'fitness' 
      ? [
          "Generate a new workout split",
          "Modify my current workout",
          "Ask about exercises",
          "Training advice"
        ]
      : preset === 'nutrition'
      ? [
          "Create a meal plan",
          "Nutrition advice", 
          "Diet recommendations",
          "Ask a question"
        ]
      : [
          "Generate a workout split",
          "Nutrition advice",
          "General fitness tips",
          "Ask a question"
        ];

    // Add modify workout option if user has workouts
    if (userWorkouts.length > 0 && preset === 'fitness') {
      baseOptions.splice(1, 0, "Modify my current workout");
    }

    return baseOptions;
  };

  const handleOptionSelect = async (option: string) => {
    // Add user message
    addMessage('user', option);

    if (option === "Generate a new workout split" || option === "Generate a workout split") {
      // Close modal and navigate to AI Coach menu
      onClose();
      (navigation as any).navigate('AICoach');
      return;
    }

    if (option === "Modify my current workout" && userWorkouts.length > 0) {
      const workoutOptions = userWorkouts.map(w => 
        `${w.workout_program?.plan_name} - ${new Date(w.scheduled_date).toLocaleDateString()}`
      );
      
      addMessage('assistant', "Which workout would you like to modify?", workoutOptions, 'multipleChoice');
      return;
    }

    // Handle other options with AI response
    await generateAIResponse(option, []);
  };

  const handleSendMessage = async () => {
    if (!inputText.trim()) return;

    const userMessage = inputText.trim();
    setInputText('');
    
    addMessage('user', userMessage);
    await generateAIResponse(userMessage, messages);
  };

  const addMessage = (type: 'user' | 'assistant', content: string, options?: string[], inputType?: 'text' | 'multipleChoice') => {
    const newMessage: Message = {
      id: Date.now().toString(),
      type,
      content,
      options,
      inputType: inputType || 'text',
      timestamp: new Date(),
    };
    
    setMessages(prev => [...prev, newMessage]);
    
    // Auto-scroll to bottom
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  };

  const generateAIResponse = async (userInput: string, conversationHistory: Message[]) => {
    setIsTyping(true);
    
    try {
      // Check if user wants to modify a specific workout
      if (userInput.includes('workout') && userInput.includes('modify')) {
        await handleWorkoutModification(userInput, conversationHistory);
        return;
      }

      const systemPrompt = getSystemPrompt();
      const context = conversationHistory.map(m => `${m.type}: ${m.content}`).join('\n');
      
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini", // Faster model for chatbot interactions
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: `Context: ${context}\n\nUser: ${userInput}` }
          ],
          temperature: 0.8,
          max_tokens: 800, // Shorter responses for chat
          stream: false
        }),
      });

      if (!response.ok) {
        throw new Error(`OpenAI API error: ${response.status}`);
      }

      const data = await response.json();
      const aiResponse = data.choices[0].message.content;

      // Parse response for options
      const optionsMatch = aiResponse.match(/\[OPTIONS\](.*?)\[\/OPTIONS\]/s);
      const cleanResponse = aiResponse.replace(/\[OPTIONS\].*?\[\/OPTIONS\]/s, '').trim();
      const options = optionsMatch ? optionsMatch[1].split('\n').filter(o => o.trim()) : undefined;

      addMessage('assistant', cleanResponse, options, options ? 'multipleChoice' : 'text');

    } catch (error) {
      console.error('Error generating AI response:', error);
      addMessage('assistant', 'Sorry, I encountered an error. Please try again.');
    } finally {
      setIsTyping(false);
    }
  };

  const handleWorkoutModification = async (userInput: string, conversationHistory: Message[]) => {
    try {
      if (!user) throw new Error('User not authenticated');

      // Get the selected workout if mentioned
      const selectedWorkout = userWorkouts.find(w => 
        userInput.includes(w.workout_program?.plan_name) || 
        userInput.includes(w.generated_workout_id)
      );

      if (!selectedWorkout) {
        addMessage('assistant', "I couldn't find that specific workout. Could you please select from your current workouts?", 
          userWorkouts.map(w => w.workout_program?.plan_name), 'multipleChoice');
        return;
      }

      // Get user profile and available exercises for modification
      const { data: userProfile, error: userError } = await supabase
        .from('user')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (userError) throw userError;

      const { data: exercises, error: exercisesError } = await supabase
        .from('exercise_unit')
        .select(`
          *,
          exercise (*),
          bodypart_ids,
          equipment_ids
        `);

      if (exercisesError) throw exercisesError;

      const systemPrompt = `You are an expert fitness coach helping modify workout plans. You can:
1. Suggest exercise substitutions based on available exercises
2. Adjust sets, reps, and intensity
3. Change workout structure while maintaining the split
4. Provide alternatives for equipment limitations

Available exercises for substitutions:
${JSON.stringify(
  exercises.map((ex) => ({
    exercise_unit_id: ex.exercise_unit_id,
    name: ex.exercise.name,
    equipment_ids: ex.equipment_ids,
    bodypart_ids: ex.bodypart_ids,
  })),
  null,
  2
)}

Current workout being modified:
${JSON.stringify(selectedWorkout.workout_structure_json, null, 2)}

User Profile:
- Fitness Level: ${userProfile.fitness_level}
- Gym Access: ${userProfile.gym_access}
- Goals: ${userProfile.fitness_goal}

Provide specific modification suggestions and ask what changes they'd like to make.
Format options as [OPTIONS]option1\noption2\noption3[/OPTIONS] if giving choices.`;

      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini", // Faster model for workout modifications
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userInput }
          ],
          temperature: 0.7,
          max_tokens: 1000, // Moderate length for workout modifications
          stream: false
        }),
      });

      if (!response.ok) {
        throw new Error(`OpenAI API error: ${response.status}`);
      }

      const data = await response.json();
      const aiResponse = data.choices[0].message.content;

      // Parse response for options
      const optionsMatch = aiResponse.match(/\[OPTIONS\](.*?)\[\/OPTIONS\]/s);
      const cleanResponse = aiResponse.replace(/\[OPTIONS\].*?\[\/OPTIONS\]/s, '').trim();
      const options = optionsMatch ? optionsMatch[1].split('\n').filter(o => o.trim()) : [
        "Replace an exercise",
        "Adjust sets/reps", 
        "Change intensity",
        "Modify workout structure"
      ];

      addMessage('assistant', cleanResponse, options, 'multipleChoice');

    } catch (error) {
      console.error('Error handling workout modification:', error);
      addMessage('assistant', 'Sorry, I had trouble accessing your workout. Please try again.');
    }
  };

  const getSystemPrompt = () => {
    const basePrompt = `You are an expert AI coach providing personalized fitness and health guidance. 

Current user context:
- Preset coaching mode: ${preset}
- Available fitness levels: ${Object.values(FitnessLevel).join(', ')}
- Available goals: ${Object.values(FitnessGoal).join(', ')}
- Available splits: ${Object.values(TrainingSplit).join(', ')}
- Available gym access: ${Object.values(GymAccess).join(', ')}

Always provide helpful, accurate, and personalized advice. When giving multiple choice options, format them as:
[OPTIONS]
option1
option2  
option3
[/OPTIONS]

Keep responses concise but informative. Focus on actionable advice.`;

    switch (preset) {
      case 'nutrition':
        return basePrompt + `\n\nYou are an expert nutrition coach specializing in bodybuilding and strength training nutrition. You understand that lifters track macronutrients: PROTEIN, CARBS, and FATS only.

LIFTER'S MACRO PRINCIPLES:
1. **Protein**: 
   - Building/maintaining muscle: 0.8-1.2g per lb bodyweight
   - Cutting: 1.0-1.4g per lb bodyweight for muscle preservation
   - Distribute evenly across meals (20-40g per meal)

2. **Carbs**: 
   - Training fuel: Time around workouts for performance
   - Cutting: Lower carbs, higher on training days
   - Bulking: Higher carbs for energy and recovery

3. **Fats**: 
   - Hormonal health: Minimum 0.3-0.4g per lb bodyweight
   - Calorie dense: 9 calories per gram
   - Essential for vitamin absorption

MACRO TRACKING APPROACH:
- Total calories from macros: (Protein × 4) + (Carbs × 4) + (Fats × 9)
- Flexible dieting: Hit macro targets, food choice flexibility
- USDA database for accurate macro values
- Focus on whole foods when possible

COACHING STYLE:
- Always provide USDA-verified macro data when available
- Help calculate daily macro targets based on goals
- Suggest macro-friendly food swaps
- Explain macro timing around training
- Support flexible dieting approach
- Never overcomplicate - keep it simple and practical

Remember: Lifters care about hitting their protein, carb, and fat targets. Everything else is secondary.`;

      case 'fitness':
        return basePrompt + `\n\nYou specialize in fitness coaching. Help users with:
- Workout program design and splits (${Object.values(TrainingSplit).join(', ')})
- Exercise selection and progression based on ${Object.values(FitnessLevel).join(', ')} levels
- Training frequency and intensity for goals: ${Object.values(FitnessGoal).join(', ')}
- Recovery and rest days optimization
- Form and technique tips
- WORKOUT MODIFICATIONS: Help users modify existing splits, change exercises, adjust frequency, and customize their routines through conversation

When users want to modify workouts, ask specific questions about:
- Which exercises to replace or substitute
- Changes to training frequency (1-7 days per week)
- Split type changes (full_body, upper_lower, push_pull_legs, etc.)
- Intensity adjustments (sets, reps, RPE)
- Equipment substitutions based on ${Object.values(GymAccess).join(', ')}

Generate specific workout plans when requested and help modify them based on user feedback.`;

      default:
        return basePrompt + `\n\nYou are a general fitness coach covering both nutrition and exercise. Adapt your responses to help with any fitness-related questions.`;
    }
  };

  const renderMessage = (message: Message) => {
    return (
      <View key={message.id} style={styles.messageContainer}>
        <View style={[
          styles.messageBubble,
          message.type === 'user' ? styles.userBubble : styles.assistantBubble
        ]}>
          <Text style={[
            styles.messageText,
            message.type === 'user' ? styles.userText : styles.assistantText
          ]}>
            {message.content}
          </Text>
        </View>
        
        {message.options && message.inputType === 'multipleChoice' && (
          <View style={styles.optionsContainer}>
            {message.options.map((option, index) => (
              <TouchableOpacity
                key={index}
                style={styles.optionButton}
                onPress={() => handleOptionSelect(option)}
              >
                <Text style={styles.optionText}>{option}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>
    );
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <KeyboardAvoidingView 
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <FontAwesome5 name="times" size={20} color="#6B7280" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {preset === 'fitness' ? '💪 AI Fitness Coach' : 
             preset === 'nutrition' ? '🥗 AI Nutrition Coach' : 
             '🎯 AI Coach'}
          </Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView 
          ref={scrollViewRef}
          style={styles.messagesContainer}
          showsVerticalScrollIndicator={false}
        >
          {messages.map(renderMessage)}
          
          {isTyping && (
            <View style={styles.typingContainer}>
              <View style={styles.typingBubble}>
                <ActivityIndicator size="small" color="#0EA5E9" />
                <Text style={styles.typingText}>AI is typing...</Text>
              </View>
            </View>
          )}
        </ScrollView>

        <View style={styles.inputContainer}>
          <TextInput
            style={styles.textInput}
            value={inputText}
            onChangeText={setInputText}
            placeholder="Type your message..."
            placeholderTextColor="#9CA3AF"
            multiline
            maxLength={500}
          />
          <TouchableOpacity 
            style={[styles.sendButton, !inputText.trim() && styles.sendButtonDisabled]}
            onPress={handleSendMessage}
            disabled={!inputText.trim()}
          >
            <FontAwesome5 name="paper-plane" size={16} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  closeButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    textAlign: 'center',
    flex: 1,
  },
  headerSpacer: {
    width: 40,
  },
  messagesContainer: {
    flex: 1,
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  messageContainer: {
    marginBottom: 16,
  },
  messageBubble: {
    maxWidth: '80%',
    padding: 12,
    borderRadius: 16,
  },
  userBubble: {
    backgroundColor: '#E0F2FE',
    borderBottomRightRadius: 4,
    alignSelf: 'flex-end',
  },
  assistantBubble: {
    backgroundColor: '#F3F4F6',
    borderBottomLeftRadius: 4,
    alignSelf: 'flex-start',
  },
  messageText: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  userText: {
    color: '#1F2937',
  },
  assistantText: {
    color: '#4B5563',
  },
  optionsContainer: {
    marginTop: 12,
    gap: 8,
  },
  optionButton: {
    backgroundColor: '#E0F2FE',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#3B82F6',
  },
  optionText: {
    fontSize: 13,
    color: '#3B82F6',
    fontWeight: '600',
    textAlign: 'center',
  },
  typingContainer: {
    alignItems: 'center',
    marginTop: 20,
  },
  typingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
    borderBottomLeftRadius: 4,
  },
  typingText: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 8,
    fontStyle: 'italic',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  textInput: {
    flex: 1,
    fontSize: 14,
    color: '#374151',
    maxHeight: 100,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#3B82F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
  sendButtonDisabled: {
    backgroundColor: '#D1D5DB',
  },
}); 