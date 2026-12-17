import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { AuthError } from '../services/authService';
import { colors, radii, spacing, typography } from '../theme';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Same rule as the backend: optional, 8-20 digits, may start with + and contain spaces
const PHONE_PATTERN = /^\+?[0-9 ]{8,20}$/;

// FR-6.2 (edit profile) and FR-6.3 (delete profile)
export default function EditProfileScreen() {
  const { user, updateProfile, deleteAccount } = useAuth();
  const [firstName, setFirstName] = useState(user?.firstName ?? '');
  const [lastName, setLastName] = useState(user?.lastName ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const busy = saving || deleting;

  const handleSave = async () => {
    if (busy) return;
    if (!firstName.trim()) return setError('Please enter your first name.');
    if (!lastName.trim()) return setError('Please enter your last name.');
    if (!EMAIL_PATTERN.test(email.trim())) return setError('Please enter a valid email address.');
    if (phone.trim() && !PHONE_PATTERN.test(phone.trim())) {
      return setError('Please enter a valid phone number, e.g. +45 12 34 56 78.');
    }

    setError(null);
    setSaving(true);
    try {
      await updateProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        phone: phone.trim(),
      });
      Alert.alert('Profile saved', 'Your changes have been saved.');
      router.back();
    } catch (e) {
      setError(e instanceof AuthError ? e.message : 'Could not save your profile.');
    } finally {
      setSaving(false);
    }
  };

  const confirmedDelete = async () => {
    setError(null);
    setDeleting(true);
    try {
      await deleteAccount();
      router.replace('/');
    } catch (e) {
      setError(e instanceof AuthError ? e.message : 'Could not delete your account.');
      setDeleting(false);
    }
  };

  // Warn before a destructive action that cannot be undone
  const handleDelete = () => {
    if (busy) return;
    Alert.alert(
      'Delete account?',
      'This permanently deletes your profile. Your past bookings are kept by the rental company but are no longer linked to you. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: confirmedDelete },
      ]
    );
  };

  if (!user || user.isGuest) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <Text style={styles.subtitle}>Log in to edit your profile.</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <Text style={styles.label}>First name</Text>
          <TextInput
            style={styles.input}
            accessibilityLabel="First name"
            value={firstName}
            onChangeText={(t) => {
              setFirstName(t);
              setError(null);
            }}
            editable={!busy}
            autoCapitalize="words"
          />

          <Text style={styles.label}>Last name</Text>
          <TextInput
            style={styles.input}
            accessibilityLabel="Last name"
            value={lastName}
            onChangeText={(t) => {
              setLastName(t);
              setError(null);
            }}
            editable={!busy}
            autoCapitalize="words"
          />

          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            accessibilityLabel="Email"
            value={email}
            onChangeText={(t) => {
              setEmail(t);
              setError(null);
            }}
            editable={!busy}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
          />

          <Text style={styles.label}>Phone (optional)</Text>
          <TextInput
            style={styles.input}
            accessibilityLabel="Phone"
            value={phone}
            onChangeText={(t) => {
              setPhone(t);
              setError(null);
            }}
            editable={!busy}
            placeholder="+45 12 34 56 78"
            placeholderTextColor="#999"
            autoComplete="tel"
            keyboardType="phone-pad"
          />

          {error && (
            <Text style={styles.error} accessibilityRole="alert">
              {error}
            </Text>
          )}

          <Pressable
            style={({ pressed }) => [styles.button, styles.primaryButton, (pressed || busy) && styles.pressed]}
            onPress={handleSave}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel="Save changes"
          >
            {saving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.primaryButtonText}>Save changes</Text>
            )}
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.button, styles.dangerButton, (pressed || busy) && styles.pressed]}
            onPress={handleDelete}
            disabled={busy}
            accessibilityRole="button"
            accessibilityLabel="Delete account"
          >
            {deleting ? (
              <ActivityIndicator color={colors.danger} />
            ) : (
              <Text style={styles.dangerButtonText}>Delete account</Text>
            )}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#fff',
  },
  flex: {
    flex: 1,
  },
  container: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xxxl,
  },
  subtitle: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.md,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.xxl,
  },
  label: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  input: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.md,
    color: colors.textPrimary,
    backgroundColor: '#FAFAFA',
    borderWidth: 1,
    borderColor: '#E8E8E8',
    borderRadius: radii.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    marginBottom: spacing.lg,
  },
  error: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.sm,
    color: colors.danger,
    marginBottom: spacing.md,
  },
  button: {
    height: spacing.buttonHeight,
    borderRadius: radii.sm,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.md,
  },
  primaryButton: {
    backgroundColor: colors.primary,
  },
  primaryButtonText: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semibold,
    color: '#fff',
  },
  dangerButton: {
    borderWidth: 1,
    borderColor: colors.danger,
    marginTop: spacing.xxl,
  },
  dangerButtonText: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semibold,
    color: colors.danger,
  },
  pressed: {
    opacity: 0.8,
  },
});
