import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii, spacing, typography } from '../theme';

export interface StepperProps {
  label: string;
  value: string;
  onDecrease: () => void;
  onIncrease: () => void;
  canDecrease: boolean;
  canIncrease: boolean;
  /** Screen reader names for the buttons, e.g. "Earlier pickup date" */
  decreaseLabel: string;
  increaseLabel: string;
}

// A value with − and + buttons (used for the booking dates, FR-1.1)
export const Stepper: React.FC<StepperProps> = ({
  label,
  value,
  onDecrease,
  onIncrease,
  canDecrease,
  canIncrease,
  decreaseLabel,
  increaseLabel,
}) => (
  <View style={styles.row}>
    <View style={styles.textWrap}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value} accessibilityLiveRegion="polite">
        {value}
      </Text>
    </View>
    <Pressable
      onPress={onDecrease}
      disabled={!canDecrease}
      style={[styles.button, !canDecrease && styles.disabled]}
      accessibilityRole="button"
      accessibilityLabel={decreaseLabel}
      accessibilityState={{ disabled: !canDecrease }}
      hitSlop={8}
    >
      <Ionicons name="remove" size={20} color={colors.textPrimary} />
    </Pressable>
    <Pressable
      onPress={onIncrease}
      disabled={!canIncrease}
      style={[styles.button, !canIncrease && styles.disabled]}
      accessibilityRole="button"
      accessibilityLabel={increaseLabel}
      accessibilityState={{ disabled: !canIncrease }}
      hitSlop={8}
    >
      <Ionicons name="add" size={20} color={colors.textPrimary} />
    </Pressable>
  </View>
);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  textWrap: {
    flex: 1,
  },
  label: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
  },
  value: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semibold,
    color: colors.textPrimary,
    marginTop: 2,
  },
  button: {
    width: 44,
    height: 44,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.tabBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {
    opacity: 0.35,
  },
});
