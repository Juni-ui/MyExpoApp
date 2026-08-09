import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { ApiError, scheduleApi } from '../../api';
import { settingsModalStyles as s } from './settingsModalStyles';

type Props = { visible: boolean; patientId: string; onClose: () => void };

function toCsv(values: string[]) {
  return values.join(', ');
}
function fromCsv(text: string) {
  return text
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
}

/** Settings → Time Settings. Backed by GET/PUT /schedule/{patient_id}. */
export function TimeSettingsModal({ visible, patientId, onClose }: Props) {
  const [reminderTimes, setReminderTimes] = useState('');
  const [medicationTimes, setMedicationTimes] = useState('');
  const [mealTimes, setMealTimes] = useState('');
  const [glucoseCheckTimes, setGlucoseCheckTimes] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setLoading(true);
    setError(null);
    scheduleApi
      .getPatientSchedule(patientId)
      .then((sched) => {
        setReminderTimes(toCsv(sched.reminder_times));
        setMedicationTimes(toCsv(sched.medication_times));
        setMealTimes(toCsv(sched.meal_times));
        setGlucoseCheckTimes(toCsv(sched.glucose_check_times));
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load schedule'))
      .finally(() => setLoading(false));
  }, [visible, patientId]);

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      await scheduleApi.updatePatientSchedule(patientId, {
        reminder_times: fromCsv(reminderTimes),
        medication_times: fromCsv(medicationTimes),
        meal_times: fromCsv(mealTimes),
        glucose_check_times: fromCsv(glucoseCheckTimes),
      });
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save schedule');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={s.backdrop}>
        <View style={s.sheet}>
          <View style={s.header}>
            <Text style={s.title}>Time Settings</Text>
            <Pressable onPress={onClose} hitSlop={12}>
              <Text style={s.closeText}>Close</Text>
            </Pressable>
          </View>

          {loading ? <ActivityIndicator style={s.spinner} /> : null}
          {error ? <Text style={s.error}>{error}</Text> : null}

          {!loading ? (
            <ScrollView showsVerticalScrollIndicator={false}>
              <TimeField label="Reminder times" value={reminderTimes} onChangeText={setReminderTimes} />
              <TimeField label="Medication times" value={medicationTimes} onChangeText={setMedicationTimes} />
              <TimeField label="Meal times" value={mealTimes} onChangeText={setMealTimes} />
              <TimeField
                label="Glucose check times"
                value={glucoseCheckTimes}
                onChangeText={setGlucoseCheckTimes}
              />
              <Pressable style={s.submitButton} onPress={handleSave} disabled={saving}>
                {saving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={s.submitText}>Save</Text>}
              </Pressable>
            </ScrollView>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

function TimeField({
  label,
  value,
  onChangeText,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
}) {
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={s.formTitle}>{label}</Text>
      <TextInput
        style={s.input}
        placeholder="e.g. 07:30, 12:00, 18:30"
        value={value}
        onChangeText={onChangeText}
      />
    </View>
  );
}
