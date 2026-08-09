import Svg, { Path } from 'react-native-svg';

import { colors } from '../../constants/colors';
import { TAB_ICON_PATHS } from './iconPaths';
import type { TabKey } from './types';

type TabIconProps = {
  name: TabKey;
  active: boolean;
  size?: number;
};

// Maps app tab keys to the Figma icon component names (node 90:2/90:5/90:8/90:11).
const ICON_KEY: Record<TabKey, keyof typeof TAB_ICON_PATHS> = {
  home: 'home',
  activity: 'archive',
  schedule: 'chat',
  profile: 'user',
};

export function TabIcon({ name, active, size = 28 }: TabIconProps) {
  const fill = active ? colors.tabIconActive : colors.tabIconInactive;

  return (
    <Svg width={size} height={size} viewBox="0 0 37 37" fill="none">
      <Path d={TAB_ICON_PATHS[ICON_KEY[name]]} fill={fill} />
    </Svg>
  );
}
