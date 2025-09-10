import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../config/supabase';
import { Theme } from '../../theme';
import { HCard, HButton, HInput, HAvatar } from '../../components/ui';

interface UserProfile {
  user_id: string;
  full_name: string;
  email: string;
  height_cm?: number;
  weight_kg?: number;
  date_of_birth?: string;
  fitness_level?: string;
  goals?: string[];
  created_at: string;
}

export default function ProfileScreenV2() {
  const { user, signOut } = useAuth();
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Modal states
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [showChangeEmail, setShowChangeEmail] = useState(false);
  
  // Form states
  const [editForm, setEditForm] = useState({
    full_name: '',
    height_cm: '',
    weight_kg: '',
  });
  
  const [passwordForm, setPasswordForm] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });
  
  const [emailForm, setEmailForm] = useState({
    new_email: '',
    password: '',
  });
  
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadUserProfile();
  }, [user]);

  const loadUserProfile = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('user')
        .select('*')
        .eq('user_id', user.id)
        .single();
      
      if (error) throw error;
      
      setUserProfile(data);
      setEditForm({
        full_name: data?.full_name || '',
        height_cm: data?.height_cm?.toString() || '',
        weight_kg: data?.weight_kg?.toString() || '',
      });
    } catch (error) {
      console.error('Error loading profile:', error);
      Alert.alert('Error', 'Failed to load profile data');
    } finally {
      setLoading(false);
    }
  };

  const handleEditProfile = async () => {
    if (!user || !editForm.full_name.trim()) {
      Alert.alert('Error', 'Please enter your full name');
      return;
    }

    setSubmitting(true);
    try {
      const updateData: any = {
        full_name: editForm.full_name.trim(),
      };

      if (editForm.height_cm) {
        updateData.height_cm = parseInt(editForm.height_cm);
      }
      
      if (editForm.weight_kg) {
        updateData.weight_kg = parseFloat(editForm.weight_kg);
      }

      const { error } = await supabase
        .from('user')
        .update(updateData)
        .eq('user_id', user.id);

      if (error) throw error;

      // Update auth metadata
      const { error: authError } = await supabase.auth.updateUser({
        data: { full_name: editForm.full_name.trim() }
      });

      if (authError) {
        console.warn('Failed to update auth metadata:', authError);
      }

      Alert.alert('Success', 'Profile updated successfully');
      setShowEditProfile(false);
      loadUserProfile();
    } catch (error) {
      console.error('Error updating profile:', error);
      Alert.alert('Error', 'Failed to update profile');
    } finally {
      setSubmitting(false);
    }
  };

  const handleChangePassword = async () => {
    if (!passwordForm.current_password || !passwordForm.new_password || !passwordForm.confirm_password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (passwordForm.new_password !== passwordForm.confirm_password) {
      Alert.alert('Error', 'New passwords do not match');
      return;
    }

    if (passwordForm.new_password.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters long');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: passwordForm.new_password
      });

      if (error) throw error;

      Alert.alert('Success', 'Password changed successfully');
      setShowChangePassword(false);
      setPasswordForm({
        current_password: '',
        new_password: '',
        confirm_password: '',
      });
    } catch (error: any) {
      console.error('Error changing password:', error);
      Alert.alert('Error', error.message || 'Failed to change password');
    } finally {
      setSubmitting(false);
    }
  };

  const handleChangeEmail = async () => {
    if (!emailForm.new_email || !emailForm.password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emailForm.new_email)) {
      Alert.alert('Error', 'Please enter a valid email address');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.updateUser({
        email: emailForm.new_email
      });

      if (error) throw error;

      Alert.alert(
        'Email Update', 
        'A confirmation email has been sent to your new email address. Please check your email and click the confirmation link.'
      );
      setShowChangeEmail(false);
      setEmailForm({
        new_email: '',
        password: '',
      });
    } catch (error: any) {
      console.error('Error changing email:', error);
      Alert.alert('Error', error.message || 'Failed to change email');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Sign Out', 
          style: 'destructive',
          onPress: async () => {
            try {
              await signOut();
            } catch (error) {
              console.error('Error signing out:', error);
              Alert.alert('Error', 'Failed to sign out');
            }
          }
        },
      ]
    );
  };

  const renderProfileHeader = () => (
    <View style={styles.profileHeader}>
      <HAvatar
        name={userProfile?.full_name || user?.email || 'User'}
        size="large"
        showBadge={false}
      />
      <View style={styles.profileInfo}>
        <Text style={styles.profileName}>
          {userProfile?.full_name || 'No name set'}
        </Text>
        <Text style={styles.profileEmail}>
          {user?.email}
        </Text>
        {userProfile?.fitness_level && (
          <View style={styles.levelBadge}>
            <Text style={styles.levelText}>
              {userProfile.fitness_level.charAt(0).toUpperCase() + userProfile.fitness_level.slice(1)}
            </Text>
          </View>
        )}
      </View>
    </View>
  );

  const renderSettingsSection = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Account Settings</Text>
      
      <HCard variant="outlined" style={styles.settingsCard}>
        <TouchableOpacity 
          style={styles.settingItem}
          onPress={() => setShowEditProfile(true)}
        >
          <View style={styles.settingIcon}>
            <Ionicons name="person-outline" size={20} color={Theme.colors.primary[500]} />
          </View>
          <View style={styles.settingContent}>
            <Text style={styles.settingTitle}>Edit Profile</Text>
            <Text style={styles.settingSubtitle}>Update your name and personal info</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={Theme.colors.text.tertiary} />
        </TouchableOpacity>

        <View style={styles.settingDivider} />

        <TouchableOpacity 
          style={styles.settingItem}
          onPress={() => setShowChangeEmail(true)}
        >
          <View style={styles.settingIcon}>
            <Ionicons name="mail-outline" size={20} color={Theme.colors.primary[500]} />
          </View>
          <View style={styles.settingContent}>
            <Text style={styles.settingTitle}>Change Email</Text>
            <Text style={styles.settingSubtitle}>Update your email address</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={Theme.colors.text.tertiary} />
        </TouchableOpacity>

        <View style={styles.settingDivider} />

        <TouchableOpacity 
          style={styles.settingItem}
          onPress={() => setShowChangePassword(true)}
        >
          <View style={styles.settingIcon}>
            <Ionicons name="lock-closed-outline" size={20} color={Theme.colors.primary[500]} />
          </View>
          <View style={styles.settingContent}>
            <Text style={styles.settingTitle}>Change Password</Text>
            <Text style={styles.settingSubtitle}>Update your account password</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={Theme.colors.text.tertiary} />
        </TouchableOpacity>
      </HCard>
    </View>
  );

  const renderEditProfileModal = () => (
    <Modal visible={showEditProfile} animationType="slide" presentationStyle="pageSheet">
      <KeyboardAvoidingView 
        style={styles.modalContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={() => setShowEditProfile(false)}>
            <Text style={styles.modalCancel}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.modalTitle}>Edit Profile</Text>
          <TouchableOpacity onPress={handleEditProfile} disabled={submitting}>
            {submitting ? (
              <ActivityIndicator color={Theme.colors.primary[500]} />
            ) : (
              <Text style={styles.modalSave}>Save</Text>
            )}
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.modalContent}>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Full Name *</Text>
            <HInput
              value={editForm.full_name}
              onChangeText={(text) => setEditForm(prev => ({ ...prev, full_name: text }))}
              placeholder="Enter your full name"
            />
          </View>

          <View style={styles.inputRow}>
            <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
              <Text style={styles.inputLabel}>Height (cm)</Text>
              <HInput
                value={editForm.height_cm}
                onChangeText={(text) => setEditForm(prev => ({ ...prev, height_cm: text }))}
                placeholder="170"
                keyboardType="numeric"
              />
            </View>
            
            <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
              <Text style={styles.inputLabel}>Weight (kg)</Text>
              <HInput
                value={editForm.weight_kg}
                onChangeText={(text) => setEditForm(prev => ({ ...prev, weight_kg: text }))}
                placeholder="70"
                keyboardType="numeric"
              />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );

  const renderChangePasswordModal = () => (
    <Modal visible={showChangePassword} animationType="slide" presentationStyle="pageSheet">
      <KeyboardAvoidingView 
        style={styles.modalContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={() => setShowChangePassword(false)}>
            <Text style={styles.modalCancel}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.modalTitle}>Change Password</Text>
          <TouchableOpacity onPress={handleChangePassword} disabled={submitting}>
            {submitting ? (
              <ActivityIndicator color={Theme.colors.primary[500]} />
            ) : (
              <Text style={styles.modalSave}>Save</Text>
            )}
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.modalContent}>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Current Password</Text>
            <HInput
              value={passwordForm.current_password}
              onChangeText={(text) => setPasswordForm(prev => ({ ...prev, current_password: text }))}
              placeholder="Enter current password"
              secureTextEntry
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>New Password</Text>
            <HInput
              value={passwordForm.new_password}
              onChangeText={(text) => setPasswordForm(prev => ({ ...prev, new_password: text }))}
              placeholder="Enter new password"
              secureTextEntry
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Confirm New Password</Text>
            <HInput
              value={passwordForm.confirm_password}
              onChangeText={(text) => setPasswordForm(prev => ({ ...prev, confirm_password: text }))}
              placeholder="Confirm new password"
              secureTextEntry
            />
          </View>

          <Text style={styles.passwordHint}>
            Password must be at least 6 characters long
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );

  const renderChangeEmailModal = () => (
    <Modal visible={showChangeEmail} animationType="slide" presentationStyle="pageSheet">
      <KeyboardAvoidingView 
        style={styles.modalContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={() => setShowChangeEmail(false)}>
            <Text style={styles.modalCancel}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.modalTitle}>Change Email</Text>
          <TouchableOpacity onPress={handleChangeEmail} disabled={submitting}>
            {submitting ? (
              <ActivityIndicator color={Theme.colors.primary[500]} />
            ) : (
              <Text style={styles.modalSave}>Save</Text>
            )}
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.modalContent}>
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>New Email Address</Text>
            <HInput
              value={emailForm.new_email}
              onChangeText={(text) => setEmailForm(prev => ({ ...prev, new_email: text }))}
              placeholder="Enter new email"
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Current Password</Text>
            <HInput
              value={emailForm.password}
              onChangeText={(text) => setEmailForm(prev => ({ ...prev, password: text }))}
              placeholder="Enter your password to confirm"
              secureTextEntry
            />
          </View>

          <Text style={styles.passwordHint}>
            You will receive a confirmation email at your new address
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Theme.colors.primary[500]} />
      </View>
    );
  }

  return (
    <LinearGradient colors={Theme.colors.gradients.primary as any} style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          {renderProfileHeader()}
          {renderSettingsSection()}
          
          {/* Sign Out Section */}
          <View style={styles.section}>
            <HButton
              title="Sign Out"
              onPress={handleSignOut}
              variant="secondary"
              leftIcon={<Ionicons name="log-out-outline" size={20} color={Theme.colors.accent.error} />}
              style={styles.signOutButton}
              textStyle={{ color: Theme.colors.accent.error }}
            />
          </View>
        </ScrollView>

        {renderEditProfileModal()}
        {renderChangePasswordModal()}
        {renderChangeEmailModal()}
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Theme.spacing.lg,
    paddingTop: Theme.spacing.xl,
  },
  profileInfo: {
    marginLeft: Theme.spacing.md,
    flex: 1,
  },
  profileName: {
    ...Theme.typography.heading.h5,
    color: Theme.colors.text.primary,
    fontWeight: 'bold',
    marginBottom: Theme.spacing.xxs,
  },
  profileEmail: {
    ...Theme.typography.body.medium,
    color: 'rgba(255,255,255,0.8)',
    marginBottom: Theme.spacing.xs,
  },
  levelBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: Theme.spacing.sm,
    paddingVertical: Theme.spacing.xxs,
    borderRadius: Theme.radius.sm,
    alignSelf: 'flex-start',
  },
  levelText: {
    ...Theme.typography.caption.small,
    color: Theme.colors.text.primary,
    fontWeight: '600',
  },
  section: {
    paddingHorizontal: Theme.spacing.lg,
    paddingVertical: Theme.spacing.md,
  },
  sectionTitle: {
    ...Theme.typography.heading.h6,
    color: Theme.colors.text.primary,
    marginBottom: Theme.spacing.md,
    fontWeight: 'bold',
  },
  settingsCard: {
    backgroundColor: 'rgba(255,255,255,0.95)',
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Theme.spacing.md,
    paddingHorizontal: Theme.spacing.md,
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Theme.colors.primary[50],
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Theme.spacing.md,
  },
  settingContent: {
    flex: 1,
  },
  settingTitle: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.primary,
    fontWeight: '600',
    marginBottom: Theme.spacing.xxs,
  },
  settingSubtitle: {
    ...Theme.typography.caption.medium,
    color: Theme.colors.text.secondary,
  },
  settingDivider: {
    height: 1,
    backgroundColor: Theme.colors.neutral[100],
    marginLeft: 68,
  },
  signOutButton: {
    marginTop: Theme.spacing.lg,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: Theme.colors.background.primary,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Theme.spacing.lg,
    paddingVertical: Theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.neutral[100],
  },
  modalTitle: {
    ...Theme.typography.heading.h6,
    color: Theme.colors.text.primary,
    fontWeight: 'bold',
  },
  modalCancel: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.secondary,
  },
  modalSave: {
    ...Theme.typography.body.medium,
    color: Theme.colors.primary[500],
    fontWeight: '600',
  },
  modalContent: {
    flex: 1,
    padding: Theme.spacing.lg,
  },
  inputGroup: {
    marginBottom: Theme.spacing.lg,
  },
  inputRow: {
    flexDirection: 'row',
    marginBottom: Theme.spacing.lg,
  },
  inputLabel: {
    ...Theme.typography.body.medium,
    color: Theme.colors.text.primary,
    fontWeight: '600',
    marginBottom: Theme.spacing.sm,
  },
  passwordHint: {
    ...Theme.typography.caption.medium,
    color: Theme.colors.text.secondary,
    marginTop: Theme.spacing.sm,
    fontStyle: 'italic',
  },
});
