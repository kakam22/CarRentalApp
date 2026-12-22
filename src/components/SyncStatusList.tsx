import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SyncAction, SyncStatus } from '../services/syncQueue';
import { colors, radii, spacing, typography } from '../theme';

const STATUS_TEXT: Record<SyncStatus, string> = {
  pending: 'Waiting for connection, will retry automatically',
  sending: 'Sending…',
  failed: 'Could not be sent',
  done: 'Sent',
};

export interface SyncStatusListProps {
  actions: SyncAction[];
  onRetry: (id: string) => void;
  onDismiss: (id: string) => void;
}

export function SyncStatusList({ actions, onRetry, onDismiss }: SyncStatusListProps) {
  if (actions.length === 0) return null;

  return (
    <View style={styles.box}>
      <Text style={styles.title}>Waiting to sync</Text>
      {actions.map((action) => (
        <View
          key={action.id}
          style={styles.row}
          accessible
          accessibilityLabel={`${action.label}. ${STATUS_TEXT[action.status]}`}
        >
          <View style={styles.icon}>
            {action.status === 'sending' ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <Ionicons
                name={action.status === 'failed' ? 'alert-circle' : 'time-outline'}
                size={20}
                color={action.status === 'failed' ? colors.danger : colors.textSecondary}
              />
            )}
          </View>
          <View style={styles.textWrap}>
            <Text style={styles.label}>{action.label}</Text>
            <Text style={[styles.status, action.status === 'failed' && styles.failed]}>
              {STATUS_TEXT[action.status]}
              {action.status === 'failed' && action.lastError ? ` (${action.lastError})` : ''}
            </Text>
          </View>
          {action.status === 'failed' ? (
            <View style={styles.buttons}>
              <Pressable onPress={() => onRetry(action.id)} accessibilityRole="button" accessibilityLabel={`Try again: ${action.label}`}>
                <Text style={styles.link}>Try again</Text>
              </Pressable>
              <Pressable onPress={() => onDismiss(action.id)} accessibilityRole="button" accessibilityLabel={`Discard: ${action.label}`}>
                <Text style={styles.discard}>Discard</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    borderWidth: 1,
    borderColor: colors.tabBorder,
    borderRadius: radii.sm,
    padding: spacing.md,
    gap: spacing.md,
  },
  title: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semibold,
    color: colors.textPrimary,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  icon: {
    width: 24,
    alignItems: 'center',
  },
  textWrap: {
    flex: 1,
  },
  label: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.sm,
    color: colors.textPrimary,
  },
  status: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
  failed: {
    color: colors.danger,
  },
  buttons: {
    alignItems: 'flex-end',
    gap: spacing.xs,
  },
  link: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semibold,
    color: colors.primary,
  },
  discard: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
  },
});
