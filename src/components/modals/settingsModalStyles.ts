import { StyleSheet } from 'react-native';

import { spacing } from '../../constants/spacing';
import { typography } from '../../constants/typography';

/** Shared look for the Settings sub-page modals (Insulin/Activity/Meal/Time/Equipment). */
export const settingsModalStyles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: spacing.page,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    maxHeight: '85%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  title: { ...typography.title, color: '#1A1A1A' },
  closeText: { ...typography.bodySemibold, color: '#6B9E4E' },
  spinner: { marginVertical: spacing.md },
  error: { color: '#D9534F', marginBottom: spacing.sm },
  empty: { ...typography.body, color: '#B7B7A5', marginBottom: spacing.sm },
  listItem: {
    borderWidth: 1,
    borderColor: '#EEEEEE',
    borderRadius: 14,
    padding: spacing.sm,
    marginBottom: spacing.xs,
  },
  listItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  listItemTitle: { ...typography.bodySemibold, color: '#1A1A1A' },
  listItemSubtitle: { ...typography.caption, color: '#8A8A7C', marginTop: 2 },
  linkDanger: { ...typography.captionSemibold, color: '#D9534F' },
  sectionDivider: {
    height: 1,
    backgroundColor: '#EEEEEE',
    marginVertical: spacing.sm,
  },
  formTitle: { ...typography.bodySemibold, color: '#1A1A1A', marginBottom: spacing.xs },
  fieldRow: { flexDirection: 'row', gap: spacing.xs, marginBottom: spacing.xs },
  input: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    paddingHorizontal: spacing.sm,
    paddingVertical: 10,
    ...typography.body,
    color: '#1A1A1A',
    flex: 1,
  },
  submitButton: {
    backgroundColor: '#6B9E4E',
    borderRadius: 16,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  submitText: { ...typography.bodySemibold, color: '#FFFFFF' },
  actionButton: {
    backgroundColor: '#4A90C8',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
  },
  actionButtonText: { ...typography.captionSemibold, color: '#FFFFFF' },
});
