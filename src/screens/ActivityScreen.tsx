import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { ApiError, scheduleApi } from '../api';
import type { Task } from '../api';
import { CalendarModal } from '../components/modals/CalendarModal';
import { colors } from '../constants/colors';
import { spacing } from '../constants/spacing';
import { typography } from '../constants/typography';
import { useAuthSession } from '../hooks/useAuthSession';

/**
 * This screen's Figma design uses a light "content" theme, matching the
 * other three tabs (Home, Schedule, Profile) which were each adapted from
 * their own light Figma frames. These tokens aren't part of the shared
 * dark-green palette (`src/constants/colors.ts`), so they're kept local to
 * this file — `colors.softGreen`/`colors.grayGreen` are still reused below
 * since that accent green reads correctly on both themes.
 */
const localColors = {
  background: '#EFF3E7',
  textPrimary: '#1A2417',
  textSecondary: '#8A8A7C',
  textTertiary: '#B7B7A5',
  card: '#FFFFFF',
  trackBackground: '#E4E7DC',
  tooltipBackground: '#1A1A1A',
  tooltipText: '#FFFFFF',
  gridLine: '#E1E4D8',
} as const;

// Figma calls out distinct accent colors per habit category (light blue / peach)
// that don't exist in the shared dark-green palette — scoped locally to this screen.
const HABIT_ACCENTS = {
  injection: { background: '#D8ECF8', icon: '#4A90C8' },
  walk: { background: '#F8E8D8', icon: '#D89060' },
} as const;

type Timeframe = 'D' | 'M' | 'Y';
type StatusTab = 'In progress' | 'Completed' | 'All Due';
type HabitIconKind = keyof typeof HABIT_ACCENTS;

const STATUS_TAB_TO_API: Record<StatusTab, 'in_progress' | 'completed' | 'all'> = {
  'In progress': 'in_progress',
  Completed: 'completed',
  'All Due': 'all',
};

function iconForCategory(category: string | null): HabitIconKind {
  return category === 'Exercise' ? 'walk' : 'injection';
}

const CHART_DAYS = [15, 16, 17, 18, 19, 20, 21] as const;
const SELECTED_DAY = 18;
const CHART_POINTS = [0.68, 0.48, 0.58, 0.22, 0.52, 0.62, 0.72];

// Demo dates align with the seeded backend records (2026-07).
const WEEK = [
  { day: 'Mon', date: 15, iso: '2026-07-15' },
  { day: 'Tue', date: 16, iso: '2026-07-16' },
  { day: 'Wed', date: 17, iso: '2026-07-17' },
  { day: 'Thu', date: 18, iso: '2026-07-18' },
  { day: 'Fri', date: 19, iso: '2026-07-19' },
  { day: 'Sat', date: 20, iso: '2026-07-20' },
  { day: 'Sun', date: 21, iso: '2026-07-21' },
] as const;

function MenuGridIcon() {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
      <Rect x={4} y={4} width={6} height={6} rx={1} fill={localColors.textSecondary} />
      <Rect x={14} y={4} width={6} height={6} rx={1} fill={localColors.textSecondary} />
      <Rect x={4} y={14} width={6} height={6} rx={1} fill={localColors.textSecondary} />
      <Rect x={14} y={14} width={6} height={6} rx={1} fill={localColors.textSecondary} />
    </Svg>
  );
}

function HabitIcon({ kind }: { kind: HabitIconKind }) {
  const accent = HABIT_ACCENTS[kind];
  return (
    <View style={[styles.habitIcon, { backgroundColor: accent.background }]}>
      {kind === 'injection' ? (
        <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
          <Rect x={10} y={3} width={4} height={18} rx={2} fill={accent.icon} />
        </Svg>
      ) : (
        <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
          <Circle cx={12} cy={6.5} r={3} fill={accent.icon} />
          <Rect x={9.5} y={11.5} width={5} height={9.5} rx={2.5} fill={accent.icon} />
        </Svg>
      )}
    </View>
  );
}

function ProgressRing({ progress }: { progress: number }) {
  const size = 48;
  const stroke = 4;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - progress / 100);

  return (
    <View style={styles.ringWrap}>
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={colors.grayGreen}
          strokeWidth={stroke}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={colors.softGreen}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${c} ${c}`}
          strokeDashoffset={offset}
          strokeLinecap="round"
          rotation={-90}
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>
      <Text style={styles.ringText}>{progress}%</Text>
    </View>
  );
}

function StatsChart() {
  const width = 320;
  const height = 100;
  const padX = 8;
  const step = (width - padX * 2) / (CHART_POINTS.length - 1);
  const points = CHART_POINTS.map((p, i) => ({
    x: padX + i * step,
    y: 12 + p * (height - 24),
  }));
  const linePath = points.map((pt, i) => `${i === 0 ? 'M' : 'L'}${pt.x},${pt.y}`).join(' ');
  const selected = points[3];

  return (
    <View style={styles.chartBlock}>
      <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
        {[28, 52, 76].map((y) => (
          <Path
            key={y}
            d={`M${padX} ${y}H${width - padX}`}
            stroke={localColors.gridLine}
            strokeWidth={1}
          />
        ))}
        <Path
          d={`${linePath} L${points[points.length - 1].x},${height} L${points[0].x},${height} Z`}
          fill={colors.softGreen}
          opacity={0.16}
        />
        <Path d={linePath} stroke={colors.softGreen} strokeWidth={2} fill="none" />
        <Path
          d={`M${selected.x} ${selected.y}V${height - 8}`}
          stroke={localColors.tooltipBackground}
          strokeWidth={1}
          strokeDasharray="3 3"
        />
        <Circle cx={selected.x} cy={selected.y} r={4} fill={localColors.tooltipBackground} />
      </Svg>
      <View style={[styles.tooltip, { left: selected.x - 20 }]}>
        <Text style={styles.tooltipText}>+2.5%</Text>
      </View>
      <View style={styles.chartLabels}>
        {CHART_DAYS.map((day) => (
          <Text
            key={day}
            style={[styles.chartLabel, day === SELECTED_DAY && styles.chartLabelActive]}
          >
            {day}
          </Text>
        ))}
      </View>
    </View>
  );
}

export function ActivityScreen() {
  const { patientId } = useAuthSession();
  const [timeframe, setTimeframe] = useState<Timeframe>('D');
  const [status, setStatus] = useState<StatusTab>('In progress');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [tasksError, setTasksError] = useState<string | null>(null);
  const [calendarDate, setCalendarDate] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    scheduleApi
      .listTasks(patientId, STATUS_TAB_TO_API[status])
      .then((result) => {
        if (!cancelled) setTasks(result);
      })
      .catch((err) => {
        if (!cancelled) {
          setTasksError(err instanceof ApiError ? err.message : 'Failed to load tasks');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [patientId, status]);

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.name}>Elsa</Text>
            <Text style={styles.date}>Thursday, 18 July</Text>
          </View>
          <Pressable hitSlop={8} accessibilityLabel="Menu">
            <MenuGridIcon />
          </Pressable>
        </View>

        <View style={styles.statsHeader}>
          <Text style={styles.sectionTitle}>Stats</Text>
          <View style={styles.timeframeRow}>
            {(['D', 'M', 'Y'] as Timeframe[]).map((item) => (
              <Pressable key={item} onPress={() => setTimeframe(item)}>
                <Text
                  style={[
                    styles.timeframe,
                    timeframe === item && styles.timeframeActive,
                  ]}
                >
                  {item}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <StatsChart />

        <View style={styles.streakCard}>
          <View style={styles.streakText}>
            <Text style={styles.streakLabel}>Streak</Text>
            <Text style={styles.streakValue}>2 days</Text>
            <Text style={styles.streakHint}>Your current streak</Text>
          </View>
          <Image
            source={require('../../assets/images/activity/streak-trumpet-illustration.png')}
            style={styles.streakImage}
            resizeMode="contain"
          />
        </View>

        <View style={styles.calendarStrip}>
          {WEEK.map((item) => {
            const active = item.date === SELECTED_DAY;
            return (
              <Pressable
                key={item.day}
                style={[styles.dayCell, active && styles.dayCellActive]}
                onPress={() => setCalendarDate(item.iso)}
                accessibilityLabel={`Open calendar for ${item.iso}`}
              >
                <Text style={[styles.dayName, active && styles.dayTextActive]}>{item.day}</Text>
                <Text style={[styles.dayDate, active && styles.dayTextActive]}>{item.date}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.statusTabs}>
          {(['In progress', 'Completed', 'All Due'] as StatusTab[]).map((item) => {
            const active = status === item;
            return (
              <Pressable
                key={item}
                style={[styles.statusTab, active && styles.statusTabActive]}
                onPress={() => setStatus(item)}
              >
                <Text style={[styles.statusTabText, active && styles.statusTabTextActive]}>
                  {item}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.habitList}>
          {tasksError ? <Text style={styles.tasksError}>{tasksError}</Text> : null}
          {!tasksError && tasks.length === 0 ? (
            <Text style={styles.tasksEmpty}>No tasks in this view</Text>
          ) : null}
          {tasks.map((task) => (
            <Pressable
              key={task.task_id}
              style={styles.habitCard}
              onPress={() => {
                const next = task.status === 'completed' ? 'in_progress' : 'completed';
                scheduleApi
                  .updateTask(task.task_id, {
                    status: next,
                    progress_pct: next === 'completed' ? 100 : task.progress_pct,
                  })
                  .then((updated) =>
                    setTasks((prev) =>
                      prev.map((t) => (t.task_id === updated.task_id ? updated : t)),
                    ),
                  )
                  .catch(() => undefined);
              }}
            >
              <HabitIcon kind={iconForCategory(task.category)} />
              <View style={styles.habitText}>
                <Text style={styles.habitTitle}>{task.title}</Text>
                <Text style={styles.habitCategory}>{task.category ?? task.status}</Text>
              </View>
              <ProgressRing progress={task.progress_pct} />
            </Pressable>
          ))}
        </View>
      </ScrollView>

      <CalendarModal
        visible={calendarDate != null}
        patientId={patientId}
        date={calendarDate ?? ''}
        onClose={() => setCalendarDate(null)}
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
    paddingTop: spacing.sm,
    paddingBottom: 100,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  name: {
    ...typography.title,
    color: localColors.textPrimary,
  },
  date: {
    ...typography.body,
    color: localColors.textSecondary,
    marginTop: 4,
  },
  statsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  sectionTitle: {
    ...typography.title,
    color: localColors.textPrimary,
  },
  timeframeRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  timeframe: {
    ...typography.bodySemibold,
    color: localColors.textTertiary,
  },
  timeframeActive: {
    color: colors.softGreen,
  },
  chartBlock: {
    position: 'relative',
    marginTop: spacing.sm,
  },
  tooltip: {
    position: 'absolute',
    top: 0,
    backgroundColor: localColors.tooltipBackground,
    borderRadius: 10,
    paddingHorizontal: spacing.xs,
    paddingVertical: 4,
  },
  tooltipText: {
    ...typography.captionSemibold,
    color: localColors.tooltipText,
  },
  chartLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  chartLabel: {
    ...typography.caption,
    color: localColors.textTertiary,
  },
  chartLabelActive: {
    ...typography.captionSemibold,
    color: localColors.textPrimary,
  },
  streakCard: {
    backgroundColor: colors.softGreen,
    borderRadius: 24,
    paddingVertical: spacing.md,
    paddingLeft: spacing.md,
    paddingRight: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
  },
  streakText: {
    gap: 4,
  },
  streakLabel: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    opacity: 0.85,
  },
  streakValue: {
    fontSize: 28,
    fontWeight: '700',
    lineHeight: 34,
    color: colors.textPrimary,
  },
  streakHint: {
    ...typography.body,
    color: colors.textPrimary,
    opacity: 0.85,
  },
  streakImage: {
    width: 92,
    height: 68,
  },
  calendarStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.lg + spacing.sm,
  },
  dayCell: {
    width: 44,
    height: 64,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  dayCellActive: {
    backgroundColor: localColors.card,
  },
  dayName: {
    ...typography.captionMedium,
    color: localColors.textTertiary,
  },
  dayDate: {
    ...typography.bodySemibold,
    color: localColors.textSecondary,
  },
  dayTextActive: {
    color: localColors.textPrimary,
  },
  statusTabs: {
    flexDirection: 'row',
    backgroundColor: localColors.trackBackground,
    borderRadius: 24,
    padding: 4,
    gap: 4,
    marginTop: spacing.xs,
  },
  statusTab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 20,
  },
  statusTabActive: {
    backgroundColor: localColors.card,
  },
  statusTabText: {
    ...typography.captionSemibold,
    color: localColors.textTertiary,
  },
  statusTabTextActive: {
    color: localColors.textPrimary,
  },
  habitList: {
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  tasksError: {
    ...typography.body,
    color: '#D9534F',
  },
  tasksEmpty: {
    ...typography.body,
    color: localColors.textTertiary,
  },
  habitCard: {
    backgroundColor: localColors.card,
    borderRadius: 20,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  habitIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  habitText: {
    flex: 1,
    gap: 2,
  },
  habitTitle: {
    ...typography.bodySemibold,
    color: localColors.textPrimary,
  },
  habitCategory: {
    ...typography.caption,
    color: localColors.textSecondary,
  },
  ringWrap: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringText: {
    position: 'absolute',
    ...typography.captionSemibold,
    color: localColors.textPrimary,
  },
});
