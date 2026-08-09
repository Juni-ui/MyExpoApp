import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { ApiError, settingsApi } from '../../api';
import type { MealPlan } from '../../api';
import { settingsModalStyles as s } from './settingsModalStyles';

type Props = { visible: boolean; patientId: string; onClose: () => void };

/** Settings → Meal Plan. Backed by GET/POST /meal-plans. */
export function MealPlanModal({ visible, patientId, onClose }: Props) {
  const [meals, setMeals] = useState<MealPlan[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [mealType, setMealType] = useState<MealPlan['meal_type']>('breakfast');
  const [carbs, setCarbs] = useState('');
  const [reminderTime, setReminderTime] = useState('');

  function reload() {
    setLoading(true);
    settingsApi
      .listMealPlans(patientId)
      .then(setMeals)
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load meal plans'))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    if (visible) reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, patientId]);

  async function handleAdd() {
    if (!carbs.trim()) {
      setError('Carbs value is required');
      return;
    }
    try {
      await settingsApi.createMealPlan({
        patient_id: patientId,
        meal_type: mealType,
        carbs: Number(carbs),
        reminder_time: reminderTime || undefined,
        date: new Date().toISOString().slice(0, 10),
      });
      setCarbs('');
      setReminderTime('');
      reload();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to add meal plan');
    }
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={s.backdrop}>
        <View style={s.sheet}>
          <View style={s.header}>
            <Text style={s.title}>Meal Plan</Text>
            <Pressable onPress={onClose} hitSlop={12}>
              <Text style={s.closeText}>Close</Text>
            </Pressable>
          </View>

          {loading ? <ActivityIndicator style={s.spinner} /> : null}
          {error ? <Text style={s.error}>{error}</Text> : null}

          <ScrollView showsVerticalScrollIndicator={false}>
            {meals.length === 0 && !loading ? <Text style={s.empty}>No meal plans yet</Text> : null}
            {meals.map((meal) => (
              <View key={meal.id} style={s.listItem}>
                <Text style={s.listItemTitle}>{meal.meal_type}</Text>
                <Text style={s.listItemSubtitle}>
                  {meal.carbs_g}g carbs
                  {meal.calories != null ? ` · ${meal.calories} kcal` : ''}
                  {meal.sugar_g != null ? ` · ${meal.sugar_g}g sugar` : ''}
                  {meal.reminder_time ? ` · reminder ${meal.reminder_time}` : ''}
                </Text>
              </View>
            ))}

            <View style={s.sectionDivider} />
            <Text style={s.formTitle}>Add planned meal</Text>
            <View style={s.fieldRow}>
              {(['breakfast', 'lunch', 'dinner', 'snack'] as const).map((type) => (
                <Pressable
                  key={type}
                  style={[s.actionButton, mealType === type ? undefined : { backgroundColor: '#D8ECF8' }]}
                  onPress={() => setMealType(type)}
                >
                  <Text style={s.actionButtonText}>{type}</Text>
                </Pressable>
              ))}
            </View>
            <View style={s.fieldRow}>
              <TextInput
                style={s.input}
                placeholder="Carbs (g)"
                keyboardType="numeric"
                value={carbs}
                onChangeText={setCarbs}
              />
              <TextInput
                style={s.input}
                placeholder="Reminder time e.g. 07:30"
                value={reminderTime}
                onChangeText={setReminderTime}
              />
            </View>
            <Pressable style={s.submitButton} onPress={handleAdd}>
              <Text style={s.submitText}>Add meal plan</Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
