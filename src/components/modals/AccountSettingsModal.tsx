import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { ApiError, settingsApi } from '../../api';
import type { User } from '../../api';
import { spacing } from '../../constants/spacing';
import { typography } from '../../constants/typography';

type Props = {
  visible: boolean;
  userId: string;
  onClose: () => void;
  onUpdated?: (user: User) => void;
};

/** Settings → Account Settings — edit name/email/phone/avatar/password. */
export function AccountSettingsModal({ visible, userId, onClose, onUpdated }: Props) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setLoading(true);
    setError(null);
    settingsApi
      .getUser(userId)
      .then((user) => {
        setName(user.name);
        setEmail(user.email);
        setPhone(user.phone ?? '');
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load account'))
      .finally(() => setLoading(false));
  }, [visible, userId]);

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      const updated = await settingsApi.updateUser(userId, {
        name,
        email,
        phone,
        password: password || undefined,
      });
      onUpdated?.(updated);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save changes');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Account Settings</Text>
            <Pressable onPress={onClose} hitSlop={12}>
              <Text style={styles.closeText}>Cancel</Text>
            </Pressable>
          </View>

          {loading ? <ActivityIndicator style={styles.spinner} /> : null}

          {!loading ? (
            <>
              <Field label="Name" value={name} onChangeText={setName} />
              <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" />
              <Field label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
              <Field
                label="New password (optional)"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
              />

              {error ? <Text style={styles.error}>{error}</Text> : null}

              <Pressable style={styles.submitButton} onPress={handleSave} disabled={saving}>
                {saving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.submitText}>Save</Text>}
              </Pressable>
            </>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

function Field(props: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  keyboardType?: 'default' | 'email-address' | 'phone-pad';
  secureTextEntry?: boolean;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{props.label}</Text>
      <TextInput
        style={styles.input}
        value={props.value}
        onChangeText={props.onChangeText}
        keyboardType={props.keyboardType}
        secureTextEntry={props.secureTextEntry}
        autoCapitalize="none"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: spacing.page,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  title: { ...typography.title, color: '#1A1A1A' },
  closeText: { ...typography.bodySemibold, color: '#D9534F' },
  spinner: { marginVertical: spacing.md },
  field: { marginBottom: spacing.sm },
  fieldLabel: { ...typography.caption, color: '#9CA3AF', marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingHorizontal: spacing.sm,
    paddingVertical: 10,
    ...typography.body,
    color: '#1A1A1A',
  },
  error: { color: '#D9534F', marginBottom: spacing.sm },
  submitButton: {
    backgroundColor: '#6B9E4E',
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  submitText: { ...typography.bodySemibold, color: '#FFFFFF' },
});
