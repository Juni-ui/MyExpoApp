import { StyleSheet, View } from 'react-native';

import type { TabKey } from './TabBar/types';

type AnimatedTabContentProps = {
  tabKey: TabKey;
  children: React.ReactNode;
};

/**
 * Renders the active tab's content with no transition — switching tabs is
 * instant, per design direction (no slide/fade animation between tabs).
 */
export function AnimatedTabContent({ tabKey, children }: AnimatedTabContentProps) {
  return (
    <View key={tabKey} style={styles.container}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
});
