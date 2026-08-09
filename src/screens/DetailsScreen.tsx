import type { ReactNode } from 'react';
import { Fragment } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

import { colors } from '../constants/colors';

const CHART_DAYS = [
  { day: 14, working: 28, learning: 22 },
  { day: 15, working: 34, learning: 18 },
  { day: 16, working: 22, learning: 30 },
  { day: 17, working: 38, learning: 24 },
  { day: 18, working: 52, learning: 36 },
  { day: 19, working: 30, learning: 20 },
  { day: 20, working: 26, learning: 28 },
  { day: 21, working: 32, learning: 16 },
  { day: 22, working: 24, learning: 26 },
] as const;

const SELECTED_DAY = 18;

function BackIcon() {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
      <Path
        d="M15 6L9 12L15 18"
        stroke={colors.textPrimary}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function MenuIcon() {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
      <Circle cx={5} cy={12} r={1.5} fill={colors.textPrimary} />
      <Circle cx={12} cy={12} r={1.5} fill={colors.textPrimary} />
      <Circle cx={19} cy={12} r={1.5} fill={colors.textPrimary} />
    </Svg>
  );
}

function BriefcaseIcon() {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Path
        d="M8 7V6C8 4.89543 8.89543 4 10 4H14C15.1046 4 16 4.89543 16 6V7"
        stroke={colors.softGreen}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
      <Rect
        x={4}
        y={7}
        width={16}
        height={12}
        rx={2.5}
        stroke={colors.softGreen}
        strokeWidth={1.8}
      />
      <Path
        d="M4 12H20"
        stroke={colors.softGreen}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
      <Path
        d="M10 12V14"
        stroke={colors.softGreen}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function TrendLineChart() {
  return (
    <View style={styles.trendChart}>
      <Svg width="100%" height={72} viewBox="0 0 160 72" preserveAspectRatio="none">
        <Path
          d="M0 48 C20 44, 28 36, 48 40 S88 28, 108 32 S140 18, 160 24"
          stroke={colors.softGreen}
          strokeWidth={2.5}
          fill="none"
          strokeLinecap="round"
        />
        <Circle cx={108} cy={32} r={4} fill={colors.softGreen} />
      </Svg>
      <View style={styles.trendBadge}>
        <Text style={styles.trendBadgeText}>+2.5%</Text>
      </View>
    </View>
  );
}

function MonthlyBarChart() {
  const chartWidth = 300;
  const chartHeight = 120;
  const baseline = chartHeight / 2;
  const barWidth = 14;
  const gap = (chartWidth - barWidth * CHART_DAYS.length) / (CHART_DAYS.length + 1);

  return (
    <View style={styles.barChartContainer}>
      <Svg width="100%" height={chartHeight} viewBox={`0 0 ${chartWidth} ${chartHeight}`}>
        <Line
          x1={0}
          y1={baseline}
          x2={chartWidth}
          y2={baseline}
          stroke="#E5E7EB"
          strokeWidth={1}
        />
        {CHART_DAYS.map((item, index) => {
          const x = gap + index * (barWidth + gap);
          const workingHeight = item.working;
          const learningHeight = item.learning;

          return (
            <Fragment key={item.day}>
              <Rect
                x={x}
                y={baseline - workingHeight}
                width={barWidth}
                height={workingHeight}
                rx={barWidth / 2}
                fill={colors.softGreen}
              />
              <Rect
                x={x}
                y={baseline}
                width={barWidth}
                height={learningHeight}
                rx={barWidth / 2}
                fill={colors.deepGreen}
              />
            </Fragment>
          );
        })}
      </Svg>
      <View style={styles.barChartLabels}>
        {CHART_DAYS.map((item, index) => {
          const x = gap + index * (barWidth + gap) + barWidth / 2;
          const leftPercent = (x / chartWidth) * 100;

          return (
            <Text
              key={item.day}
              style={[
                styles.barChartLabel,
                { left: `${leftPercent}%` },
                item.day === SELECTED_DAY && styles.barChartLabelActive,
              ]}
            >
              {item.day}
            </Text>
          );
        })}
      </View>
    </View>
  );
}

function StatCard({ children, style }: { children: ReactNode; style?: object }) {
  return <View style={[styles.statCard, style]}>{children}</View>;
}

function TrendLabel({
  label,
  value,
  trend,
  trendColor,
}: {
  label: string;
  value: string;
  trend: string;
  trendColor: string;
}) {
  return (
    <StatCard>
      <View style={styles.statCardHeader}>
        <Text style={styles.statLabel}>{label}</Text>
        <Text style={[styles.statTrend, { color: trendColor }]}>{trend}</Text>
      </View>
      <Text style={styles.statValue}>{value}</Text>
    </StatCard>
  );
}

export function DetailsScreen() {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable style={styles.headerButton} hitSlop={8}>
          <BackIcon />
        </Pressable>
        <Text style={styles.headerTitle}>Details</Text>
        <Pressable style={styles.headerButton} hitSlop={8}>
          <MenuIcon />
        </Pressable>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.activityRow}>
          <View style={styles.activityIconWrap}>
            <BriefcaseIcon />
          </View>
          <View style={styles.activityText}>
            <Text style={styles.activityLabel}>Activity</Text>
            <Text style={styles.activityTitle}>Productive</Text>
          </View>
          <View style={styles.timePill}>
            <Text style={styles.timePillText}>7hrs 10min</Text>
          </View>
        </View>

        <View style={styles.statsGrid}>
          <StatCard style={styles.avgTimeCard}>
            <TrendLineChart />
            <Text style={styles.statLabel}>Avg Time</Text>
            <Text style={styles.statValueLarge}>6hrs 57min</Text>
          </StatCard>

          <View style={styles.statsColumn}>
            <TrendLabel
              label="Working"
              value="3hrs 20min"
              trend="+1.5%"
              trendColor={colors.cream}
            />
            <TrendLabel
              label="Learning"
              value="3hrs 50min"
              trend="-0.5%"
              trendColor={colors.textTertiary}
            />
          </View>
        </View>

        <View style={styles.chartCard}>
          <View style={styles.chartHeader}>
            <Text style={styles.chartMonth}>August</Text>
            <View style={styles.legend}>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, styles.legendDotWorking]} />
                <Text style={styles.legendText}>Working</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, styles.legendDotLearning]} />
                <Text style={styles.legendText}>Learning</Text>
              </View>
            </View>
          </View>
          <MonthlyBarChart />
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Pressable style={styles.shareButton}>
          <Text style={styles.shareButtonText}>Share</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  headerButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    gap: 16,
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  activityIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.backgroundSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityText: {
    flex: 1,
    marginLeft: 12,
  },
  activityLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 2,
  },
  activityTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  timePill: {
    backgroundColor: colors.card,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  timePillText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  statsColumn: {
    flex: 1,
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.cardMuted,
    borderRadius: 20,
    padding: 16,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  avgTimeCard: {
    flex: 1,
    justifyContent: 'space-between',
    minHeight: 168,
  },
  trendChart: {
    height: 72,
    marginBottom: 8,
    position: 'relative',
  },
  trendBadge: {
    position: 'absolute',
    top: 4,
    right: 24,
    backgroundColor: colors.textPrimary,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  trendBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  statCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  statLabel: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  statTrend: {
    fontSize: 13,
    fontWeight: '600',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  statValueLarge: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: 4,
  },
  chartCard: {
    backgroundColor: colors.cardMuted,
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  chartMonth: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  legend: {
    flexDirection: 'row',
    gap: 12,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendDotWorking: {
    backgroundColor: colors.softGreen,
  },
  legendDotLearning: {
    backgroundColor: colors.deepGreen,
  },
  legendText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  barChartContainer: {
    alignItems: 'center',
  },
  barChartLabels: {
    position: 'relative',
    width: '100%',
    height: 20,
    marginTop: 12,
  },
  barChartLabel: {
    position: 'absolute',
    transform: [{ translateX: -8 }],
    fontSize: 13,
    color: colors.textSecondary,
  },
  barChartLabelActive: {
    fontWeight: '700',
    color: colors.textPrimary,
  },
  footer: {
    paddingHorizontal: 20,
    paddingBottom: 8,
    paddingTop: 8,
  },
  shareButton: {
    backgroundColor: colors.softGreen,
    borderRadius: 28,
    paddingVertical: 16,
    alignItems: 'center',
  },
  shareButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
