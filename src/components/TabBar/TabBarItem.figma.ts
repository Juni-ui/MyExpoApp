// url=https://www.figma.com/design/{fileKey}/MyExpoApp?node-id={nodeId}
// source=src/components/TabBar/TabBarItem.tsx
// component=TabBarItem
//
// Replace {fileKey} and {nodeId} with your published TabBarItem component in Figma,
// then run Code Connect publish. Designers will see live React Native snippets in Dev Mode.
import figma from 'figma';

const instance = figma.selectedInstance;

const tabKey = instance.getEnum('Tab', {
  Home: 'home',
  Activity: 'activity',
  Schedule: 'schedule',
  Profile: 'profile',
});
const label = instance.getString('Label');
const active = instance.getBoolean('Active');

export default {
  example: figma.code`
    <TabBarItem
      tabKey="${tabKey}"
      label="${label}"
      active={${active}}
      onPress={() => {}}
    />
  `,
  imports: ['import { TabBarItem } from "@/components/TabBar/TabBarItem"'],
  id: 'tab-bar-item',
  metadata: { nestable: true },
};
