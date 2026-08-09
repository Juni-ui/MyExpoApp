import { Pressable, StyleSheet, View } from 'react-native';

import { colors } from '../../constants/colors';
import { TabIcon } from './TabIcon';
import type { TabKey } from './types';

type TabBarItemProps = {
  tabKey: TabKey;
  label: string;
  active: boolean;
  onPress: (key: TabKey) => void;
};

export function TabBarItem({ tabKey, label, active, onPress }: TabBarItemProps) {
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      onPress={() => onPress(tabKey)}
      style={styles.item}
    >
      <View style={[styles.iconWrap, active && styles.iconWrapActive]}>
        <TabIcon name={tabKey} active={active} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  item: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapActive: {
    backgroundColor: colors.tabIndicator,
  },
});
