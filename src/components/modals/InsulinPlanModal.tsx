import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { ApiError, settingsApi } from '../../api';
import type { InsulinPlan } from '../../api';
import { settingsModalStyles as s } from './settingsModalStyles';

type Props = { visible: boolean; patientId: string; onClose: () => void };

/**
 * Settings → Solo Plan / Insulin Plan.
 * Backed by GET/POST /insulin-plans, PUT/DELETE /insulin-plans/{id}.
 */
export function InsulinPlanModal({ visible, patientId, onClose }: Props) {
  const [plans, setPlans] = useState<InsulinPlan[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [insulinType, setInsulinType] = useState('Rapid-acting');
  const [dosage, setDosage] = useState('');
  const [frequency, setFrequency] = useState('with meals');
  const [timeSchedule, setTimeSchedule] = useState('');

  function reload() {
    setLoading(true);
    settingsApi
      .listInsulinPlans(patientId)
      .then(setPlans)
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load plans'))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    if (visible) reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, patientId]);

  async function handleAdd() {
    if (!dosage.trim() || !timeSchedule.trim()) {
      setError('Dosage and time schedule are required');
      return;
    }
    try {
      await settingsApi.createInsulinPlan({
        patient_id: patientId,
        insulin_type: insulinType,
        dosage: Number(dosage),
        frequency,
        time_schedule: timeSchedule,
      });
      setDosage('');
      setTimeSchedule('');
      reload();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to add plan');
    }
  }

  async function handleDelete(planId: string) {
    try {
      await settingsApi.deleteInsulinPlan(planId);
      reload();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to delete plan');
    }
  }

  async function handleBump(plan: InsulinPlan, delta: number) {
    try {
      await settingsApi.updateInsulinPlan(plan.id, { dosage: Math.max(0.5, plan.dosage + delta) });
      reload();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update plan');
    }
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={s.backdrop}>
        <View style={s.sheet}>
          <View style={s.header}>
            <Text style={s.title}>Insulin Plan</Text>
            <Pressable onPress={onClose} hitSlop={12}>
              <Text style={s.closeText}>Close</Text>
            </Pressable>
          </View>

          {loading ? <ActivityIndicator style={s.spinner} /> : null}
          {error ? <Text style={s.error}>{error}</Text> : null}

          <ScrollView showsVerticalScrollIndicator={false}>
            {plans.length === 0 && !loading ? <Text style={s.empty}>No insulin plans yet</Text> : null}
            {plans.map((plan) => (
              <View key={plan.id} style={s.listItem}>
                <View style={s.listItemRow}>
                  <View>
                    <Text style={s.listItemTitle}>{plan.insulin_type}</Text>
                    <Text style={s.listItemSubtitle}>
                      {plan.dosage}
                      {plan.unit} · {plan.frequency} · {plan.time_schedule}
                    </Text>
                  </View>
                  <Pressable onPress={() => handleDelete(plan.id)}>
                    <Text style={s.linkDanger}>Delete</Text>
                  </Pressable>
                </View>
                <View style={[s.fieldRow, { marginTop: 8 }]}>
                  <Pressable style={s.actionButton} onPress={() => handleBump(plan, -0.5)}>
                    <Text style={s.actionButtonText}>-0.5U</Text>
                  </Pressable>
                  <Pressable style={s.actionButton} onPress={() => handleBump(plan, 0.5)}>
                    <Text style={s.actionButtonText}>+0.5U</Text>
                  </Pressable>
                </View>
              </View>
            ))}

            <View style={s.sectionDivider} />
            <Text style={s.formTitle}>Add new dosage</Text>
            <View style={s.fieldRow}>
              <TextInput style={s.input} placeholder="Insulin type" value={insulinType} onChangeText={setInsulinType} />
            </View>
            <View style={s.fieldRow}>
              <TextInput
                style={s.input}
                placeholder="Dosage (U)"
                keyboardType="numeric"
                value={dosage}
                onChangeText={setDosage}
              />
              <TextInput style={s.input} placeholder="Frequency" value={frequency} onChangeText={setFrequency} />
            </View>
            <View style={s.fieldRow}>
              <TextInput
                style={s.input}
                placeholder="Time schedule e.g. 07:30,12:00"
                value={timeSchedule}
                onChangeText={setTimeSchedule}
              />
            </View>
            <Pressable style={s.submitButton} onPress={handleAdd}>
              <Text style={s.submitText}>Add plan</Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
