import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { AlertTriangle, AlertCircle, X } from 'lucide-react-native';
import { colors, radii } from '../../theme/colors';
import { Button } from './Button';

interface ConfirmSheetProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  targetName?: string;
  confirmText?: string;
  cancelText?: string;
  tone?: 'destructive' | 'primary' | 'warning';
  loading?: boolean;
}

export const ConfirmSheet: React.FC<ConfirmSheetProps> = ({
  visible,
  onClose,
  onConfirm,
  title,
  message,
  targetName,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  tone = 'primary',
  loading = false,
}) => {
  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={loading ? undefined : onClose}
        />

        <View style={styles.sheet}>
          <View style={styles.header}>
            <View
              style={[
                styles.iconWrap,
                {
                  backgroundColor:
                    tone === 'destructive'
                      ? colors.destructiveLight
                      : tone === 'warning'
                      ? colors.warningLight
                      : colors.primaryLight,
                },
              ]}
            >
              {tone === 'destructive' ? (
                <AlertCircle size={24} color={colors.destructive} />
              ) : (
                <AlertTriangle
                  size={24}
                  color={tone === 'warning' ? colors.warning : colors.primary}
                />
              )}
            </View>

            <TouchableOpacity
              onPress={onClose}
              disabled={loading}
              style={styles.closeBtn}
            >
              <X size={20} color="#94A3B8" />
            </TouchableOpacity>
          </View>

          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>

          {targetName ? (
            <View style={styles.targetBox}>
              <Text style={styles.targetLabel}>Target:</Text>
              <Text style={styles.targetValue} numberOfLines={1}>
                {targetName}
              </Text>
            </View>
          ) : null}

          <View style={styles.actions}>
            <Button
              title={cancelText}
              variant="outline"
              onPress={onClose}
              disabled={loading}
              style={styles.actionBtn}
            />
            <Button
              title={confirmText}
              variant={tone === 'destructive' ? 'destructive' : 'primary'}
              onPress={onConfirm}
              loading={loading}
              style={styles.actionBtn}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  sheet: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFFFFF',
    borderRadius: radii.xl,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtn: {
    padding: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.foreground,
    marginBottom: 8,
  },
  message: {
    fontSize: 14,
    color: colors.mutedForeground,
    lineHeight: 20,
    marginBottom: 16,
  },
  targetBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 20,
    gap: 6,
  },
  targetLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.mutedForeground,
  },
  targetValue: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.foreground,
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
  actionBtn: {
    flex: 1,
  },
});
