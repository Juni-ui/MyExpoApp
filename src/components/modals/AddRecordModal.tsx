import { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { ApiError, patientsApi } from '../../api';
import type { RecordType } from '../../api';
import { spacing } from '../../constants/spacing';
import { typography } from '../../constants/typography';

type Props = {
  visible: boolean;
  patientId: string;
  onClose: () => void;
  onCreated?: () => void;
};

const RECORD_OPTIONS: Array<{ type: RecordType; label: string; unit?: string }> = [
  { type: 'blood_glucose', label: 'Blood glucose', unit: 'mg/dL' },
  { type: 'insulin_dosage', label: 'Insulin dosage', unit: 'U' },
  { type: 'meal', label: 'Meal', unit: 'g carbs' },
  { type: 'exercise', label: 'Exercise', unit: 'min' },
  { type: 'symptoms', label: 'Symptoms' },
  { type: 'notes', label: 'Notes' },
];

/**
 * Page 1 (Patient Overview) — the "+" button opens this form, backed by
 * `POST /patients/{patient_id}/records`. Supports every record type the
 * product spec calls out: glucose, insulin, meal, exercise, symptoms, notes.
 */
export function AddRecordModal({ visible, patientId, onClose, onCreated }: Props) {
  const [selected, setSelected] = useState<RecordType>('blood_glucose');
  const [value, setValue] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const option = RECORD_OPTIONS.find((o) => o.type === selected)!;
  const needsValue = selected !== 'notes' && selected !== 'symptoms';

  async function handleSubmit() {
    setError(null);
    if (needsValue && !value.trim()) {
      setError('Please enter a value');
      return;
    }

    setSubmitting(true);
    try {
      await patientsApi.addHealthRecord(patientId, {
        record_type: selected,
        value: needsValue ? Number(value) : undefined,
        unit: option.unit,
        notes: notes.trim() || undefined,
      });
      setValue('');
      setNotes('');
      onCreated?.();
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save record');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Add health record</Text>
            <Pressable onPress={onClose} hitSlop={12}>
              <Text style={styles.closeText}>Cancel</Text>
            </Pressable>
          </View>

          <View style={styles.chipRow}>
            {RECORD_OPTIONS.map((opt) => (
              <Pressable
                key={opt.type}
                onPress={() => setSelected(opt.type)}
                style={[styles.chip, selected === opt.type && styles.chipActive]}
              >
                <Text style={[styles.chipText, selected === opt.type && styles.chipTextActive]}>
                  {opt.label}
                </Text>
              </Pressable>
            ))}
          </View>

          {needsValue ? (
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              placeholder={option.unit ? `Value (${option.unit})` : 'Value'}
              value={value}
              onChangeText={setValue}
            />
          ) : null}

          <TextInput
            style={[styles.input, styles.notesInput]}
            placeholder="Notes (optional)"
            value={notes}
            onChangeText={setNotes}
            multiline
          />

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Pressable style={styles.submitButton} onPress={handleSubmit} disabled={submitting}>
            {submitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.submitText}>Save record</Text>
            )}
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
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
  title: {
    ...typography.title,
    color: '#1A1A1A',
  },
  closeText: {
    ...typography.bodySemibold,
    color: '#D9534F',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  chip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: '#F0F0EC',
  },
  chipActive: {
    backgroundColor: '#6B9E4E',
  },
  chipText: {
    ...typography.bodyMedium,
    color: '#5A5A50',
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  input: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingHorizontal: spacing.sm,
    paddingVertical: 10,
    marginBottom: spacing.sm,
    ...typography.body,
    color: '#1A1A1A',
  },
  notesInput: {
    minHeight: 60,
    textAlignVertical: 'top',
  },
  error: {
    color: '#D9534F',
    marginBottom: spacing.sm,
  },
  submitButton: {
    backgroundColor: '#6B9E4E',
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
  },
  submitText: {
    ...typography.bodySemibold,
    color: '#FFFFFF',
  },
});
