import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Theme } from '../../theme';
import { HerculixGradients } from '../../theme/colors';

interface CoachPresetSelectorProps {
  visible: boolean;
  onClose: () => void;
  onSelectPreset: (presetId: 'nutrition' | 'fitness' | 'general') => void;
}

const presetConfigs = [
  {
    id: 'strength',
    label: 'Strength Coach',
    description: 'Focus on building muscle and strength',
    icon: 'barbell' as const,
    color: Theme.colors.primary[500],
    gradient: [Theme.colors.primary[500], Theme.colors.primary[600]],
  },
  {
    id: 'cardio',
    label: 'Cardio Coach',
    description: 'Improve endurance and stamina',
    icon: 'heart' as const,
    color: Theme.colors.accent.success,
    gradient: [Theme.colors.accent.success, Theme.colors.accent.successLight],
  },
  {
    id: 'flexibility',
    label: 'Flexibility Coach',
    description: 'Enhance mobility and flexibility',
    icon: 'leaf' as const,
    color: Theme.colors.accent.info,
    gradient: [Theme.colors.accent.info, Theme.colors.accent.infoLight],
  },
];

export default function CoachPresetSelector({ visible, onClose, onSelectPreset }: CoachPresetSelectorProps) {
  const handlePresetSelect = (presetId: string) => {
    onSelectPreset(presetId as 'nutrition' | 'fitness' | 'general');
  };

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <ScrollView contentContainerStyle={styles.modalContainer}>
          <LinearGradient
            colors={HerculixGradients.dark as any}
            style={styles.modalContent}
          >
            {/* Header */}
            <View style={styles.header}>
              <View style={styles.headerContent}>
                <Text style={styles.title}>AI COACH</Text>
                <Text style={styles.subtitle}>Choose your coaching focus</Text>
              </View>
              <TouchableOpacity style={styles.closeButton} onPress={onClose}>
                <Ionicons name="close" size={24} color={Theme.colors.text.inverse} />
              </TouchableOpacity>
            </View>

            {/* Preset Options */}
            <View style={styles.presetsContainer}>
              {presetConfigs.map((preset) => (
                <TouchableOpacity
                  key={preset.id}
                  style={styles.presetCard}
                  onPress={() => handlePresetSelect(preset.id)}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={preset.gradient as any}
                    style={styles.presetGradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <View style={styles.presetContent}>
                      <View style={styles.presetIcon}>
                        <Ionicons name={preset.icon} size={32} color={Theme.colors.text.inverse} />
                      </View>
                      
                      <View style={styles.presetText}>
                        <Text style={styles.presetTitle}>{preset.label}</Text>
                        <Text style={styles.presetSubtitle}>{preset.description}</Text>
                      </View>

                      <View style={styles.presetArrow}>
                        <Ionicons name="arrow-forward" size={20} color={Theme.colors.text.inverse} />
                      </View>
                    </View>
                  </LinearGradient>
                </TouchableOpacity>
              ))}
            </View>

            {/* Footer Info */}
            <View style={styles.footer}>
              <View style={styles.footerIcon}>
                <Ionicons name="information-circle" size={16} color={Theme.colors.text.secondary} />
              </View>
              <Text style={styles.footerText}>
                Your AI coach uses advanced AI to provide personalized guidance
              </Text>
            </View>
          </LinearGradient>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    width: '90%',
    maxWidth: 400,
  },
  modalContent: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 24,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.neutral[200],
  },
  headerContent: {
    flex: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Theme.colors.text.inverse,
    letterSpacing: 2,
    fontFamily: 'monospace',
  },
  subtitle: {
    fontSize: 14,
    color: Theme.colors.text.secondary,
    marginTop: 4,
  },
  closeButton: {
    padding: 8,
  },
  presetsContainer: {
    paddingHorizontal: 24,
    paddingVertical: 20,
    gap: 16,
  },
  presetCard: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  presetGradient: {
    padding: 20,
  },
  presetContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  presetIcon: {
    width: 60,
    height: 60,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  presetText: {
    flex: 1,
  },
  presetTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Theme.colors.text.inverse,
    letterSpacing: 1,
    fontFamily: 'monospace',
    marginBottom: 4,
  },
  presetSubtitle: {
    fontSize: 12,
    color: Theme.colors.text.inverse,
    opacity: 0.9,
    marginBottom: 6,
  },
  presetDescription: {
    fontSize: 11,
    color: Theme.colors.text.inverse,
    opacity: 0.7,
    lineHeight: 16,
  },
  presetArrow: {
    marginLeft: 12,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 20,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.neutral[200],
  },
  footerIcon: {
    marginRight: 8,
  },
  footerText: {
    fontSize: 12,
    color: Theme.colors.text.secondary,
    flex: 1,
    lineHeight: 16,
  },
}); 