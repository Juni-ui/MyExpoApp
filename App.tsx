import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { AnimatedTabContent } from './src/components/AnimatedTabContent';
import { TabBar, type TabKey } from './src/components/TabBar';
import { colors } from './src/constants/colors';
import {
  ActivityScreen,
  HomeScreen,
  ProfileScreen,
  ScheduleScreen,
} from './src/screens';

const TAB_SCREENS: Record<TabKey, () => React.JSX.Element> = {
  home: HomeScreen,
  activity: ActivityScreen,
  schedule: ScheduleScreen,
  profile: ProfileScreen,
};

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('home');

  const handleTabChange = useCallback((tab: TabKey) => {
    setActiveTab((current) => (current === tab ? current : tab));
  }, []);

  const ActiveScreen = TAB_SCREENS[activeTab];

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <StatusBar style="light" />
        <View style={styles.content}>
          <AnimatedTabContent tabKey={activeTab}>
            <ActiveScreen />
          </AnimatedTabContent>
          <TabBar activeTab={activeTab} onTabChange={handleTabChange} />
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    overflow: 'hidden',
    position: 'relative',
  },
});
