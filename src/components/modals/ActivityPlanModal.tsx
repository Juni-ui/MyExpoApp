import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { ApiError, settingsApi } from '../../api';
import type { ActivityRecord } from '../../api';
import { settingsModalStyles as s } from './settingsModalStyles';

type Props = { visible: boolean; patientId: string; onClose: () => void };

/** Settings → Physical Activity. Backed by GET/POST /activity. */
export function ActivityPlanModal({ visible, patientId, onClose }: Props) {
  const [records, setRecords] = useState<ActivityRecord[]>([]);
  const [summary, setSummary] = useState<{ total_minutes: number; total_calories: number; session_count: number } | null>(
    null,
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [activityType, setActivityType] = useState('walk');
  const [duration, setDuration] = useState('');
  const [calories, setCalories] = useState('');

  function reload() {
    setLoading(true);
    settingsApi
      .listActivities(patientId)
      .then((res) => {
        setRecords(res.records);
        setSummary(res.weekly_summary as never);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load activity'))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    if (visible) reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, patientId]);

  async function handleAdd() {
    if (!duration.trim()) {
      setError('Duration is required');
      return;
    }
    try {
      await settingsApi.createActivity({
        patient_id: patientId,
        activity_type: activityType,
        duration: Number(duration),
        date: new Date().toISOString().slice(0, 10),
        calories: calories ? Number(calories) : undefined,
      });
      setDuration('');
      setCalories('');
      reload();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to add activity');
    }
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={s.backdrop}>
        <View style={s.sheet}>
          <View style={s.header}>
            <Text style={s.title}>Physical Activity</Text>
            <Pressable onPress={onClose} hitSlop={12}>
              <Text style={s.closeText}>Close</Text>
            </Pressable>
          </View>

          {loading ? <ActivityIndicator style={s.spinner} /> : null}
          {error ? <Text style={s.error}>{error}</Text> : null}

          {summary ? (
            <Text style={s.listItemSubtitle}>
              This week: {summary.session_count} sessions · {summary.total_minutes} min ·{' '}
              {summary.total_calories} kcal
            </Text>
          ) : null}

          <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: 8 }}>
            {records.length === 0 && !loading ? <Text style={s.empty}>No activity logged yet</Text> : null}
            {records.map((r) => (
              <View key={r.id} style={s.listItem}>
                <Text style={s.listItemTitle}>{r.activity_type}</Text>
                <Text style={s.listItemSubtitle}>
                  {r.date} · {r.duration_minutes} min
                  {r.calories != null ? ` · ${r.calories} kcal` : ''}
                  {r.heart_rate != null ? ` · ${r.heart_rate} bpm` : ''}
                </Text>
              </View>
            ))}

            <View style={s.sectionDivider} />
            <Text style={s.formTitle}>Log a session</Text>
            <View style={s.fieldRow}>
              <TextInput style={s.input} placeholder="Activity type" value={activityType} onChangeText={setActivityType} />
            </View>
            <View style={s.fieldRow}>
              <TextInput
                style={s.input}
                placeholder="Duration (min)"
                keyboardType="numeric"
                value={duration}
                onChangeText={setDuration}
              />
              <TextInput
                style={s.input}
                placeholder="Calories"
                keyboardType="numeric"
                value={calories}
                onChangeText={setCalories}
              />
            </View>
            <Pressable style={s.submitButton} onPress={handleAdd}>
              <Text style={s.submitText}>Add activity</Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
