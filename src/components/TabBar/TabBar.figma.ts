// url=https://www.figma.com/design/{fileKey}/MyExpoApp?node-id={nodeId}
// source=src/components/TabBar/TabBar.tsx
// component=TabBar
//
// Maps the curved notch tab bar + center FAB to the React Native implementation.
// Pair with TabBarItem.figma.ts so Dev Mode shows the full navigation stack.
import figma from 'figma';

const instance = figma.selectedInstance;

const activeTab = instance.getEnum('Active Tab', {
  Home: 'home',
  Activity: 'activity',
  Schedule: 'schedule',
  Profile: 'profile',
});

export default {
  example: figma.code`
    <TabBar
      activeTab="${activeTab}"
      onTabChange={() => {}}
    />
  `,
  imports: ['import { TabBar } from "@/components/TabBar/TabBar"'],
  id: 'tab-bar',
  metadata: { nestable: false },
};
