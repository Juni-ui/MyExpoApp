import { ActivityScreen } from './ActivityScreen';
import { DetailsScreen } from './DetailsScreen';
import { HealthBodyScreen } from './HealthBodyScreen';
import { ProfileScreen } from './ProfileScreen';
import { TimelineScreen } from './TimelineScreen';

export {
  ActivityScreen,
  DetailsScreen,
  HealthBodyScreen,
  ProfileScreen,
  TimelineScreen,
};

export function HomeScreen() {
  return <HealthBodyScreen />;
}

export function ScheduleScreen() {
  return <TimelineScreen />;
}
