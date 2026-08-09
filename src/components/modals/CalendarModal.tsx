import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ApiError, scheduleApi } from '../../api';
import type { CalendarResponse } from '../../api';
import { spacing } from '../../constants/spacing';
import { typography } from '../../constants/typography';

type Props = {
  visible: boolean;
  patientId: string;
  date: string;
  onClose: () => void;
};

/**
 * Page 2 (Schedule) — tapping a date in the week strip opens the full
 * Calendar page, backed by `GET /calendar/{patient_id}?date=...`.
 */
export function CalendarModal({ visible, patientId, date, onClose }: Props) {
  const [data, setData] = useState<CalendarResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    scheduleApi
      .getCalendar(patientId, date)
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof ApiError ? err.message : 'Failed to load calendar');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [visible, patientId, date]);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Calendar · {date}</Text>
            <Pressable onPress={onClose} hitSlop={12}>
              <Text style={styles.closeText}>Close</Text>
            </Pressable>
          </View>

          {loading ? <ActivityIndicator style={styles.spinner} /> : null}
          {error ? <Text style={styles.error}>{error}</Text> : null}

          {data ? (
            <ScrollView showsVerticalScrollIndicator={false}>
              <Section title="Glucose measurements">
                {data.glucose_measurements.length === 0 ? (
                  <Text style={styles.empty}>No readings on this day</Text>
                ) : (
                  data.glucose_measurements.map((m) => (
                    <Text key={m.id} style={styles.item}>
                      {m.recorded_at.slice(11, 16)} · {m.value} {m.unit}
                    </Text>
                  ))
                )}
              </Section>

              <Section title="Daily records">
                {data.daily_records.length === 0 ? (
                  <Text style={styles.empty}>No records</Text>
                ) : (
                  data.daily_records.map((r) => (
                    <Text key={r.id} style={styles.item}>
                      {r.recorded_at.slice(11, 16)} · {r.record_type}
                      {r.value != null ? ` · ${r.value} ${r.unit ?? ''}` : ''}
                    </Text>
                  ))
                )}
              </Section>

              <Section title="Appointments">
                {data.appointments.length === 0 ? (
                  <Text style={styles.empty}>No appointments</Text>
                ) : (
                  data.appointments.map((a) => (
                    <Text key={a.id} style={styles.item}>
                      {a.starts_at.slice(11, 16)} · {a.title}
                    </Text>
                  ))
                )}
              </Section>

              <Section title="Reminders">
                {data.reminders.length === 0 ? (
                  <Text style={styles.empty}>No reminders</Text>
                ) : (
                  data.reminders.map((r) => (
                    <Text key={r.id} style={styles.item}>
                      {r.remind_at.slice(11, 16)} · {r.title} ({r.channel})
                    </Text>
                  ))
                )}
              </Section>
            </ScrollView>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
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
    maxHeight: '80%',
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
    color: '#6B9E4E',
  },
  spinner: {
    marginVertical: spacing.md,
  },
  error: {
    color: '#D9534F',
    marginBottom: spacing.sm,
  },
  section: {
    marginBottom: spacing.sm,
  },
  sectionTitle: {
    ...typography.bodySemibold,
    color: '#1A1A1A',
    marginBottom: 4,
  },
  item: {
    ...typography.body,
    color: '#5A5A50',
    paddingVertical: 2,
  },
  empty: {
    ...typography.body,
    color: '#B7B7A5',
  },
});
