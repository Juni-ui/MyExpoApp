import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { settingsApi } from '../api';
import type { SettingsHome } from '../api';
import { AccountSettingsModal } from '../components/modals/AccountSettingsModal';
import { ActivityPlanModal } from '../components/modals/ActivityPlanModal';
import { EquipmentModal } from '../components/modals/EquipmentModal';
import { InsulinPlanModal } from '../components/modals/InsulinPlanModal';
import { MealPlanModal } from '../components/modals/MealPlanModal';
import { TimeSettingsModal } from '../components/modals/TimeSettingsModal';
import { spacing } from '../constants/spacing';
import { typography } from '../constants/typography';
import { useAuthSession } from '../hooks/useAuthSession';

/**
 * This screen's Figma design uses a light, standalone card palette that
 * differs from the app's global dark-green theme. These tokens aren't part
 * of the shared palette (`src/constants/colors.ts`), so they're kept local
 * to this file per design.
 */
const localColors = {
  background: '#F9F7EF',
  border: '#E5E7EB',
  textPrimary: '#1A1A1A',
  textSecondary: '#9CA3AF',
  avatar: '#D4C4B0',
  chipWeight: '#D1FADF',
  chipHeight: '#D1F3FA',
  chipCalories: '#FEE4A2',
} as const;

const METRIC_BACKGROUNDS: Record<string, string> = {
  weight: localColors.chipWeight,
  height: localColors.chipHeight,
  calories: localColors.chipCalories,
};

function SettingsIcon() {
  return (
    <Svg width={40} height={40} viewBox="0 0 40 40" fill="none">
      <Circle
        cx={20}
        cy={20}
        r={19.25}
        stroke={localColors.border}
        strokeWidth={1.5}
      />
      <Circle cx={20} cy={20} r={7.25} stroke={localColors.textPrimary} strokeWidth={1.5} />
      <Circle cx={20} cy={20} r={3} fill={localColors.textPrimary} />
    </Svg>
  );
}

function EditIcon() {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Path
        d="M21.4 20.34C21.66 20.34 21.92 20.45 22.1 20.63C22.29 20.82 22.4 21.07 22.4 21.34C22.4 21.61 22.29 21.86 22.1 22.05C21.92 22.23 21.66 22.34 21.4 22.34C21.03 22.34 20.71 22.34 20.47 22.35C20.19 22.36 20.06 22.38 17.34 22.49C14.66 22.6 9.63 22.8 6.82 22.9C4 22.99 3.41 22.99 2.82 22.98C2.55 22.98 2.3 22.87 2.11 22.68C1.93 22.49 1.82 22.24 1.83 21.97C1.83 21.71 1.94 21.45 2.12 21.27C2.31 21.08 2.57 20.98 2.83 20.98C3.39 20.99 3.95 20.99 6.75 20.9C9.56 20.8 14.58 20.6 17.26 20.49C19.9 20.38 20.14 20.36 20.39 20.35C20.68 20.34 21.05 20.34 21.4 20.34ZM13.35 1.07C13.52 0.99 13.71 0.95 13.89 0.97C14.08 0.98 14.25 1.05 14.4 1.17C14.66 1.22 14.89 1.38 15.04 1.61C15.19 1.87 15.53 2.29 16.06 2.88C16.41 3.26 17.08 3.91 17.51 4.35C17.69 4.54 17.83 4.68 17.93 4.79C18.02 4.9 18.14 5.06 18.21 5.28L18.23 5.38L18.26 5.52C18.28 5.76 18.24 6.01 18.14 6.24C18.07 6.41 17.97 6.56 17.85 6.69C17.74 6.83 17.56 7.03 17.25 7.36C16.63 8.03 15.43 9.31 14.67 10.11C13.88 10.94 13.63 11.16 12.91 11.93C12.2 12.69 11.07 13.94 10.43 14.65C10.06 15.07 9.81 15.36 9.62 15.58C9.43 15.8 9.28 15.99 9.13 16.16C8.98 16.32 8.74 16.6 8.35 16.92C8.14 17.11 7.89 17.2 7.7 17.26C7.5 17.32 7.29 17.36 7.09 17.39C6.69 17.44 6.15 17.48 5.57 17.54C4.82 17.61 3.82 17.62 3.36 17.64C3.1 17.65 2.94 17.66 2.8 17.67C2.67 17.68 2.5 17.69 2.3 17.66C1.73 17.58 1.52 17.11 1.48 17.01C1.43 16.89 1.4 16.76 1.39 16.64C1.37 16.46 1.37 16.29 1.38 16.12C1.38 15.95 1.39 15.74 1.4 15.54C1.4 15.33 1.41 15.1 1.42 14.87C1.42 14.46 1.4 13.46 1.43 12.43C1.44 12.08 1.49 11.76 1.6 11.47C1.72 11.17 1.88 10.96 2.01 10.81C2.08 10.73 2.17 10.62 2.6 10.18C3.02 9.75 3.78 9.01 4.94 7.9C6.1 6.79 7.65 5.33 8.9 4.26C9.74 3.53 10.63 2.83 11.54 2.19L11.57 2.18L11.57 2.17C12 1.89 12.35 1.66 12.6 1.5C12.83 1.36 13.04 1.23 13.16 1.17L13.35 1.07Z"
        fill={localColors.textPrimary}
      />
    </Svg>
  );
}

function ChevronIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Path
        d="M9 6L15 12L9 18"
        stroke={localColors.textSecondary}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function MenuIcon({ id }: { id: string }) {
  switch (id) {
    case 'activity':
      return (
        <Svg width={28} height={28} viewBox="0 0 28 28" fill="none">
          <Circle cx={14} cy={14} r={10} stroke={localColors.textPrimary} strokeWidth={2} />
        </Svg>
      );
    case 'stats':
      return (
        <Svg width={28} height={28} viewBox="0 0 28 28" fill="none">
          <Rect
            x={6}
            y={4}
            width={16}
            height={20}
            rx={2}
            stroke={localColors.textPrimary}
            strokeWidth={1.5}
          />
        </Svg>
      );
    case 'insulin':
      return (
        <Svg width={28} height={28} viewBox="0 0 28 28" fill="none">
          <Rect x={12} y={3} width={4} height={18} rx={2} stroke={localColors.textPrimary} strokeWidth={1.5} />
        </Svg>
      );
    case 'meals':
      return (
        <Svg width={28} height={28} viewBox="0 0 28 28" fill="none">
          <Circle cx={14} cy={14} r={6.25} stroke={localColors.textPrimary} strokeWidth={1.5} />
        </Svg>
      );
    case 'schedule':
      return (
        <Svg width={28} height={28} viewBox="0 0 28 28" fill="none">
          <Rect
            x={7}
            y={6}
            width={14}
            height={12}
            rx={2}
            stroke={localColors.textPrimary}
            strokeWidth={1.5}
          />
        </Svg>
      );
    default:
      return (
        <Svg width={28} height={28} viewBox="0 0 28 28" fill="none">
          <Path d="M14 6L19.2 18H8.8L14 6Z" fill={localColors.textPrimary} />
        </Svg>
      );
  }
}

type OpenModal = 'account' | 'insulin' | 'activity' | 'meals' | 'schedule' | 'equipment' | null;

export function ProfileScreen() {
  const { user, patientId } = useAuthSession();
  const [settingsHome, setSettingsHome] = useState<SettingsHome | null>(null);
  const [openModal, setOpenModal] = useState<OpenModal>(null);

  function reloadSettingsHome() {
    if (!user) return;
    settingsApi.getSettingsHome(user.id).then(setSettingsHome).catch(() => undefined);
  }

  useEffect(() => {
    reloadSettingsHome();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  function handleMenuPress(id: string) {
    if (id === 'insulin') setOpenModal('insulin');
    else if (id === 'activity' || id === 'stats') setOpenModal('activity');
    else if (id === 'meals') setOpenModal('meals');
    else if (id === 'schedule') setOpenModal('schedule');
    else if (id === 'equipment') setOpenModal('equipment');
  }

  const displayName = settingsHome?.user.name ?? user?.name ?? '—';
  const location = settingsHome?.user.location ?? user?.location ?? '';
  const activeDays = settingsHome?.active_days ?? 0;
  const metrics = settingsHome?.metrics ?? [];
  const menu = settingsHome?.menu ?? [];

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Profile</Text>
          <Pressable
            hitSlop={8}
            accessibilityLabel="Settings"
            onPress={() => setOpenModal('account')}
          >
            <SettingsIcon />
          </Pressable>
        </View>

        <View style={styles.profileInfo}>
          <View style={styles.avatar} />
          <View style={styles.info}>
            <View style={styles.nameRow}>
              <View>
                <Text style={styles.name}>{displayName}</Text>
                <Text style={styles.location}>{location}</Text>
              </View>
              <Pressable
                style={styles.editButton}
                hitSlop={8}
                accessibilityLabel="Edit profile"
                onPress={() => setOpenModal('account')}
              >
                <EditIcon />
              </Pressable>
            </View>
            <Text style={styles.daysValue}>{activeDays}</Text>
            <Text style={styles.daysLabel}>Days</Text>
          </View>
        </View>

        <View style={styles.metricsRow}>
          {metrics.map((metric) => (
            <View
              key={metric.id}
              style={[
                styles.metricCard,
                { backgroundColor: METRIC_BACKGROUNDS[metric.id] ?? '#EEEEEE' },
              ]}
            >
              <Text style={styles.metricLabel}>{metric.label}</Text>
              <Text style={styles.metricValue}>{metric.value}</Text>
            </View>
          ))}
        </View>

        <View>
          {menu.map((item, index) => (
            <View key={item.id}>
              <Pressable style={styles.menuItem} onPress={() => handleMenuPress(item.id)}>
                <View style={styles.menuIcon}>
                  <MenuIcon id={item.id} />
                </View>
                <View style={styles.menuText}>
                  <Text style={styles.menuTitle}>{item.title}</Text>
                  <Text style={styles.menuSubtitle}>{item.subtitle}</Text>
                </View>
                <ChevronIcon />
              </Pressable>
              {index < menu.length - 1 ? <View style={styles.divider} /> : null}
            </View>
          ))}
        </View>
      </ScrollView>

      {user ? (
        <AccountSettingsModal
          visible={openModal === 'account'}
          userId={user.id}
          onClose={() => setOpenModal(null)}
          onUpdated={reloadSettingsHome}
        />
      ) : null}
      <InsulinPlanModal
        visible={openModal === 'insulin'}
        patientId={patientId}
        onClose={() => setOpenModal(null)}
      />
      <ActivityPlanModal
        visible={openModal === 'activity'}
        patientId={patientId}
        onClose={() => {
          setOpenModal(null);
          reloadSettingsHome();
        }}
      />
      <MealPlanModal
        visible={openModal === 'meals'}
        patientId={patientId}
        onClose={() => setOpenModal(null)}
      />
      <TimeSettingsModal
        visible={openModal === 'schedule'}
        patientId={patientId}
        onClose={() => setOpenModal(null)}
      />
      <EquipmentModal
        visible={openModal === 'equipment'}
        patientId={patientId}
        onClose={() => {
          setOpenModal(null);
          reloadSettingsHome();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: localColors.background,
  },
  scrollContent: {
    paddingHorizontal: spacing.page,
    paddingTop: spacing.xs,
    paddingBottom: 100,
    gap: spacing.module,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    ...typography.title,
    color: localColors.textPrimary,
  },
  profileInfo: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: localColors.avatar,
  },
  info: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  name: {
    ...typography.title,
    color: localColors.textPrimary,
  },
  location: {
    ...typography.body,
    color: localColors.textSecondary,
    marginTop: 2,
  },
  editButton: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  daysValue: {
    ...typography.bodySemibold,
    color: localColors.textPrimary,
    marginTop: spacing.xs,
  },
  daysLabel: {
    ...typography.caption,
    color: localColors.textSecondary,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  metricCard: {
    flex: 1,
    borderRadius: 16,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    gap: 6,
  },
  metricLabel: {
    ...typography.caption,
    color: localColors.textSecondary,
  },
  metricValue: {
    ...typography.bodySemibold,
    color: localColors.textPrimary,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  menuIcon: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuText: {
    flex: 1,
    gap: 2,
  },
  menuTitle: {
    ...typography.bodySemibold,
    color: localColors.textPrimary,
  },
  menuSubtitle: {
    ...typography.caption,
    color: localColors.textSecondary,
  },
  divider: {
    height: 1,
    backgroundColor: localColors.border,
  },
});
