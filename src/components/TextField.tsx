import React from 'react';
import { StyleProp, StyleSheet, TextInput, TextInputProps, ViewStyle } from 'react-native';
import { colors, radii, spacing, typography } from '../theme';

export interface TextFieldProps extends TextInputProps {
  style?: StyleProp<ViewStyle>;
}

// Grey filled input used in the wireframe forms (payment, billing, promo code).
export const TextField: React.FC<TextFieldProps> = ({ style, ...inputProps }) => {
  return (
    <TextInput
      placeholderTextColor={colors.textMuted}
      {...inputProps}
      style={[styles.input, style]}
    />
  );
};

const styles = StyleSheet.create({
  input: {
    height: 48,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceLight,
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.lg,
    color: colors.textPrimary,
  },
});
