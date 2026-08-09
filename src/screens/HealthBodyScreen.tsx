import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { AddRecordModal } from '../components/modals/AddRecordModal';
import { PatientDetailModal } from '../components/modals/PatientDetailModal';
import { spacing } from '../constants/spacing';
import { typography } from '../constants/typography';
import { useAuthSession } from '../hooks/useAuthSession';

/**
 * This screen uses a light "content" theme lifted directly from the Figma
 * design (node 83:2), which differs from the app-wide dark Morandi palette
 * in `colors.ts`. These hex values are scoped to this file only.
 */
const HOME_COLORS = {
  gradientTop: '#F2F7EF',
  gradientBottom: '#E5EDE0',
  textDark: '#1A2417',
  textDarkStrong: '#1A1A1A',
  textMuted: '#888888',
  glassBg: 'rgba(255,255,255,0.55)',
  glassBorder: 'rgba(255,255,255,0.8)',
  addRing: '#6B9E4E',
  plusStroke: '#222222',
  oxygenRed: '#D9534F',
  heartGreen: '#6B9E4E',
  clockGreen: '#4A7A3C',
  glucoseIconBg: '#E0F2E0',
  statBarBg: '#222222',
  statLabel: 'rgba(255,255,255,0.7)',
  avatarHead: '#D4A574',
  avatarBody: '#C4956A',
  avatarFeature: '#333333',
} as const;

const HR_BAR_HEIGHTS = [20, 35, 28, 42, 30, 45, 38, 25, 40, 32, 48, 36];
const HR_BAR_COLORS = [
  '#A5D6A7',
  '#81C784',
  '#66BB6A',
  '#4CAF50',
  '#43A047',
  '#388E3C',
  '#A5D6A7',
  '#81C784',
  '#66BB6A',
  '#4CAF50',
  '#43A047',
  '#388E3C',
];

function ArrowIcon() {
  return (
    <Svg width={14} height={14} viewBox="0 0 24 24" fill="none">
      <Path
        d="M9 6L15 12L9 18"
        stroke={HOME_COLORS.textDark}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function PlusIcon() {
  return (
    <Svg width={16} height={16} viewBox="0 0 18 18" fill="none">
      <Path
        d="M9 3V15M3 9H15"
        stroke={HOME_COLORS.plusStroke}
        strokeWidth={2.5}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function OxygenIcon() {
  return (
    <Svg width={16} height={16} viewBox="0 0 16 16" fill="none">
      <Circle cx={8} cy={8} r={6} stroke={HOME_COLORS.oxygenRed} strokeWidth={1.5} />
      <Path
        d="M8 5V11M5 8H11"
        stroke={HOME_COLORS.oxygenRed}
        strokeWidth={1.5}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function HeartIcon() {
  return (
    <Svg width={16} height={16} viewBox="0 0 16 16" fill="none">
      <Path
        d="M8 13L3 8C2.33333 6 3 4.66667 5 4C7 4 8 5 8 7C8 5 9 4 11 4C13 4.66667 13.6667 6 13 8L8 13Z"
        fill={HOME_COLORS.heartGreen}
      />
    </Svg>
  );
}

function ClockIcon() {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={9} stroke={HOME_COLORS.clockGreen} strokeWidth={2} />
      <Path
        d="M12 7V12L15 15"
        stroke={HOME_COLORS.clockGreen}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function GlucoseWave() {
  return (
    <Svg width={50} height={36} viewBox="0 0 50 36" fill="none">
      <Path
        d="M2 28C8 28 8 8 14 8C20 8 20 22 26 18C32 14 38 26 44 20"
        stroke={HOME_COLORS.clockGreen}
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function Avatar() {
  return (
    <Svg width={40} height={40} viewBox="0 0 64 64">
      <Path
        d="M32 38C39.732 38 46 31.732 46 24C46 16.268 39.732 10 32 10C24.268 10 18 16.268 18 24C18 31.732 24.268 38 32 38Z"
        fill={HOME_COLORS.avatarHead}
      />
      <Path
        d="M32 66C43.0457 66 52 59.732 52 52C52 44.268 43.0457 38 32 38C20.9543 38 12 44.268 12 52C12 59.732 20.9543 66 32 66Z"
        fill={HOME_COLORS.avatarBody}
      />
      <Circle cx={26} cy={22} r={2} fill={HOME_COLORS.avatarFeature} />
      <Circle cx={38} cy={22} r={2} fill={HOME_COLORS.avatarFeature} />
      <Path
        d="M28 30C30.6667 32.6667 33.3333 32.6667 36 30"
        stroke={HOME_COLORS.avatarFeature}
        strokeWidth={1.5}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function OxygenCard() {
  return (
    <BlurView intensity={40} tint="light" style={[styles.glassCard, styles.oxygenCard]}>
      <View style={styles.iconBadgeWhite}>
        <OxygenIcon />
      </View>
      <View style={styles.oxygenTextCol}>
        <Text style={styles.cardLabel}>Oxygen</Text>
        <Text style={styles.oxygenValue}>99%</Text>
      </View>
    </BlurView>
  );
}

function HeartRateCard() {
  return (
    <BlurView intensity={40} tint="light" style={[styles.glassCard, styles.heartRateCard]}>
      <View style={styles.iconBadgeWhite}>
        <HeartIcon />
      </View>
      <Text style={styles.hrTitle}>Heart rate</Text>
      <Text style={styles.cardLabel}>Heart rate</Text>
      <View style={styles.hrBars}>
        {HR_BAR_HEIGHTS.map((height, index) => (
          <View
            key={index}
            style={[styles.hrBar, { height, backgroundColor: HR_BAR_COLORS[index] }]}
          />
        ))}
      </View>
    </BlurView>
  );
}

function BloodGlucoseCard() {
  return (
    <View style={styles.glucoseCard}>
      <View style={styles.glucoseIcon}>
        <ClockIcon />
      </View>
      <View style={styles.glucoseText}>
        <Text style={styles.glucoseTitle}>Blood Glucose</Text>
        <Text style={styles.glucoseValue}>184 mg/dL 15:25</Text>
      </View>
      <GlucoseWave />
    </View>
  );
}

function ProfileStatBar() {
  return (
    <View style={styles.statBar}>
      <View style={styles.statBlock}>
        <Text style={styles.statValue}>141.2</Text>
        <Text style={styles.statUnit}>lb</Text>
      </View>
      <View style={styles.avatarWrap}>
        <Avatar />
      </View>
      <View style={styles.statBlock}>
        <Text style={styles.statValue}>{'79"'}</Text>
        <Text style={styles.statUnit}>bpm</Text>
      </View>
    </View>
  );
}

export function HealthBodyScreen() {
  const { patientId } = useAuthSession();
  const [detailVisible, setDetailVisible] = useState(false);
  const [addVisible, setAddVisible] = useState(false);

  return (
    <LinearGradient
      colors={[HOME_COLORS.gradientTop, HOME_COLORS.gradientBottom]}
      start={{ x: 0.5, y: 0 }}
      end={{ x: 0.5, y: 1 }}
      style={styles.container}
    >
      <View style={styles.topBar}>
        <Pressable
          style={styles.nameRow}
          onPress={() => setDetailVisible(true)}
          accessibilityLabel="Open patient overview"
        >
          <Text style={styles.name}>Elsa</Text>
          <ArrowIcon />
        </Pressable>
        <Pressable
          style={styles.addButtonRing}
          hitSlop={8}
          accessibilityLabel="Add health record"
          onPress={() => setAddVisible(true)}
        >
          <View style={styles.addButtonInner}>
            <PlusIcon />
          </View>
        </Pressable>
      </View>

      <Image
        source={require('../../assets/images/home/skeleton-illustration.png')}
        style={styles.skeletonImage}
        resizeMode="contain"
      />

      <OxygenCard />
      <HeartRateCard />

      <View style={styles.bottomStack}>
        <BloodGlucoseCard />
        <ProfileStatBar />
      </View>

      <PatientDetailModal
        visible={detailVisible}
        patientId={patientId}
        onClose={() => setDetailVisible(false)}
      />
      <AddRecordModal
        visible={addVisible}
        patientId={patientId}
        onClose={() => setAddVisible(false)}
      />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.page,
    paddingTop: spacing.sm,
    zIndex: 3,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  name: {
    ...typography.title,
    color: HOME_COLORS.textDark,
  },
  addButtonRing: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: HOME_COLORS.addRing,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonInner: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  skeletonImage: {
    alignSelf: 'center',
    marginTop: spacing.xs,
    width: 179,
    height: 411,
  },
  glassCard: {
    position: 'absolute',
    borderRadius: 16,
    backgroundColor: HOME_COLORS.glassBg,
    borderWidth: 1,
    borderColor: HOME_COLORS.glassBorder,
    overflow: 'hidden',
    padding: spacing.sm,
    zIndex: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  oxygenCard: {
    left: spacing.page,
    top: 75,
    width: 100,
    height: 72,
    flexDirection: 'row',
    alignItems: 'center',
  },
  oxygenTextCol: {
    marginLeft: spacing.xs,
  },
  iconBadgeWhite: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardLabel: {
    ...typography.caption,
    color: HOME_COLORS.textMuted,
  },
  oxygenValue: {
    fontSize: 22,
    fontWeight: '700',
    color: HOME_COLORS.textDarkStrong,
    marginTop: 2,
  },
  heartRateCard: {
    left: spacing.page,
    top: 165,
    width: 130,
    height: 140,
  },
  hrTitle: {
    ...typography.bodySemibold,
    color: HOME_COLORS.textDarkStrong,
    marginTop: spacing.xs,
  },
  hrBars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 3,
    height: 50,
    marginTop: spacing.xs,
  },
  hrBar: {
    width: 6,
    borderRadius: 2,
  },
  bottomStack: {
    position: 'absolute',
    left: spacing.page,
    right: spacing.page,
    bottom: 88,
    gap: spacing.card,
  },
  glucoseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  glucoseIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: HOME_COLORS.glucoseIconBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glucoseText: {
    flex: 1,
    gap: 2,
  },
  glucoseTitle: {
    ...typography.bodyMedium,
    color: HOME_COLORS.textDark,
  },
  glucoseValue: {
    ...typography.bodySemibold,
    color: HOME_COLORS.textDark,
  },
  statBar: {
    backgroundColor: HOME_COLORS.statBarBg,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    borderBottomLeftRadius: 44,
    borderBottomRightRadius: 44,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statBlock: {
    alignItems: 'center',
    minWidth: 64,
  },
  statValue: {
    fontSize: 28,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  statUnit: {
    ...typography.body,
    color: HOME_COLORS.statLabel,
    marginTop: 2,
  },
  avatarWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
