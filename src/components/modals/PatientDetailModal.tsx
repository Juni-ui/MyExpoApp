import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ApiError, patientsApi } from '../../api';
import type { PatientDetail } from '../../api';
import { spacing } from '../../constants/spacing';
import { typography } from '../../constants/typography';

type Props = {
  visible: boolean;
  patientId: string;
  onClose: () => void;
};

/**
 * Page 1 (Patient Overview) — the avatar arrow button opens this detail
 * view, backed by `GET /patients/{patient_id}`.
 */
export function PatientDetailModal({ visible, patientId, onClose }: Props) {
  const [data, setData] = useState<PatientDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    patientsApi
      .getPatientDetail(patientId)
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : 'Failed to load patient detail');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [visible, patientId]);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Patient Overview</Text>
            <Pressable onPress={onClose} hitSlop={12}>
              <Text style={styles.closeText}>Close</Text>
            </Pressable>
          </View>

          {loading ? <ActivityIndicator style={styles.spinner} /> : null}
          {error ? <Text style={styles.error}>{error}</Text> : null}

          {data ? (
            <ScrollView showsVerticalScrollIndicator={false}>
              <Row label="Name" value={data.patient.display_name} />
              <Row label="Diabetes type" value={data.diabetes_type} />
              <Row label="Age" value={`${data.age} yrs`} />
              <Row label="Health status" value={data.health_status} />

              <Text style={styles.sectionTitle}>Glucose</Text>
              <Row
                label="Current"
                value={
                  data.glucose_summary.current != null
                    ? `${data.glucose_summary.current} ${data.glucose_summary.unit}`
                    : '—'
                }
              />
              <Row
                label="Target range"
                value={`${data.glucose_summary.target_min}–${data.glucose_summary.target_max} ${data.glucose_summary.unit}`}
              />
              <Row label="24h avg" value={data.glucose_summary.avg_24h?.toString() ?? '—'} />

              <Text style={styles.sectionTitle}>Insulin</Text>
              <Row
                label="Today"
                value={`${data.insulin_info.done_units_today}U / ${data.insulin_info.target_units_today}U (${data.insulin_info.progress_pct}%)`}
              />
              {data.insulin_info.active_plans.map((plan) => (
                <Row
                  key={plan.id}
                  label={plan.insulin_type}
                  value={`${plan.dosage}${plan.unit} · ${plan.frequency}`}
                />
              ))}

              <Text style={styles.sectionTitle}>Recent records</Text>
              {data.recent_records.map((record) => (
                <Row
                  key={record.id}
                  label={record.record_type}
                  value={record.value != null ? `${record.value} ${record.unit ?? ''}` : record.notes ?? '—'}
                />
              ))}
            </ScrollView>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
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
  sectionTitle: {
    ...typography.bodySemibold,
    color: '#1A1A1A',
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#EEEEEE',
  },
  rowLabel: {
    ...typography.body,
    color: '#8A8A7C',
    textTransform: 'capitalize',
  },
  rowValue: {
    ...typography.bodyMedium,
    color: '#1A1A1A',
  },
});
