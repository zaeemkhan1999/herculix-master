import { z } from 'zod';

// Enum definitions - matching database conventions
export enum Gender {
  MALE = 'male',
  FEMALE = 'female',
  OTHER = 'other',
  PREFER_NOT_TO_SAY = 'prefer_not_to_say',
}

export enum FitnessLevel {
  BEGINNER = 'beginner',
  INTERMEDIATE = 'intermediate',
  ADVANCED = 'advanced',
  EXPERT = 'expert',
  PROFESSIONAL = 'professional',
}

export enum FitnessGoal {
  INCREASE_MUSCLE_MASS = 'increase_muscle_mass',
  LOOSE_BODY_FAT = 'loose_body_fat', // Note: keeping database spelling
  GAIN_STRENGTH = 'gain_strength',
  STAY_HEALTHY_AND_FIT = 'stay_healthy_and_fit',
  ENHANCE_SPORT_SPECIFIC_STRENGTH = 'enhance_sport_specific_strength',
  BODYBUILDING = 'bodybuilding',
  POWERLIFTING = 'powerlifting',
  GET_FIT = 'get_fit',
  LOSE_WEIGHT = 'lose_weight',
  // Aliases used by UI
  WEIGHT_LOSS = 'lose_weight',
  MUSCLE_GAIN = 'increase_muscle_mass',
  GENERAL_FITNESS = 'stay_healthy_and_fit',
  STRENGTH = 'gain_strength',
  ENDURANCE = 'endurance',
  FLEXIBILITY = 'flexibility',
}

// Workout preference used in TrainType screen
export enum WorkoutType {
  STRENGTH = 'strength',
  CARDIO = 'cardio',
  HIIT = 'hiit',
  YOGA = 'yoga',
  MIXED = 'mixed',
}

export enum TrainingSplit {
  FULL_BODY = 'full_body',
  UPPER_LOWER = 'upper_lower',
  PPL = 'ppl', // Push Pull Legs
  BRO_SPLIT = 'bro_split',
  CUSTOM = 'custom',
  POWERLIFTING = 'powerlifting',
  BODYBUILDING = 'bodybuilding',
  FUNCTIONAL = 'functional',
}

export enum TrainingDuration {
  MIN_0_30 = '0_30',
  MIN_30_45 = '30_45',
  MIN_45_60 = '45_60',
  MIN_60_90 = '60_90',
  MIN_90_120 = '90_120',
  MIN_120_PLUS = '120_plus',
}

export enum GymAccess {
  COMMERCIAL_GYM = 'commercial_gym',
  HOME_GYM = 'home_gym',
  BOTH = 'both',
  NO_GYM = 'no_gym',
  CROSSFIT_BOX = 'crossfit_box',
  OUTDOOR = 'outdoor',
}

export enum YolkedCoaching {
  FULL_AI = 'full_ai',
  GUIDED = 'guided',
  MANUAL = 'manual',
}

// Additional enums for more comprehensive onboarding
export enum ActivityLevel {
  SEDENTARY = 'sedentary',
  LIGHTLY_ACTIVE = 'lightly_active',
  MODERATELY_ACTIVE = 'moderately_active',
  VERY_ACTIVE = 'very_active',
  EXTREMELY_ACTIVE = 'extremely_active',
}

export enum InjuryStatus {
  NO_INJURIES = 'no_injuries',
  RECOVERING = 'recovering',
  CHRONIC_CONDITION = 'chronic_condition',
  PREVIOUS_INJURY = 'previous_injury',
}

// Zod schema for validation
export const OnboardingInputSchema = z.object({
  // Personal info
  gender: z.nativeEnum(Gender),
  date_of_birth: z.string(),
  height_cm: z.number().min(50).max(300),
  weight_kg: z.number().min(20).max(500),
  
  // Fitness profile
  fitness_level: z.nativeEnum(FitnessLevel),
  fitness_goal: z.nativeEnum(FitnessGoal),
  workout_type: z.nativeEnum(WorkoutType).optional(),
  split: z.nativeEnum(TrainingSplit),
  training_frequency_per_week: z.number().min(1).max(7),
  training_duration: z.nativeEnum(TrainingDuration),
  
  // Access & location
  gym_access: z.nativeEnum(GymAccess),
  default_gym_id: z.string().optional(),
  location_permission: z.boolean(),
  last_latitude: z.number().optional(),
  last_longitude: z.number().optional(),
  
  // Coaching preference
  yolked_coaching: z.nativeEnum(YolkedCoaching),
  
  // Subscription
  is_premium: z.boolean(),
});

// Type derived from schema
export type OnboardingInput = z.infer<typeof OnboardingInputSchema>;

// Partial type for updates during onboarding
export type PartialOnboardingInput = Partial<OnboardingInput>;

// User profile type (what gets saved to DB)
export interface UserProfile extends OnboardingInput {
  user_id: string;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
} 