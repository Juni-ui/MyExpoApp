import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '../../constants/colors';
import { spacing } from '../../constants/spacing';
import { TabBarItem } from './TabBarItem';
import type { TabItem, TabKey } from './types';

const TABS: TabItem[] = [
  { key: 'home', label: 'Home' },
  { key: 'activity', label: 'Activity' },
  { key: 'schedule', label: 'Schedule' },
  { key: 'profile', label: 'Profile' },
];

type TabBarProps = {
  activeTab: TabKey;
  onTabChange: (tab: TabKey) => void;
};

export function TabBar({ activeTab, onTabChange }: TabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.wrapper, { paddingBottom: Math.max(insets.bottom, spacing.xs) }]}>
      <View style={styles.bar}>
        {TABS.map((tab) => (
          <TabBarItem
            key={tab.key}
            tabKey={tab.key}
            label={tab.label}
            active={activeTab === tab.key}
            onPress={onTabChange}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: spacing.page,
    right: spacing.page,
    bottom: 0,
    alignItems: 'center',
  },
  bar: {
    width: '100%',
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.tabBarBackground,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 47,
    gap: 34,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 6,
  },
});
