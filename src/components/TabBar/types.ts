export type TabKey = 'home' | 'activity' | 'schedule' | 'profile';

export const TAB_KEYS: TabKey[] = ['home', 'activity', 'schedule', 'profile'];

export type TabItem = {
  key: TabKey;
  label: string;
};
