import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

import { ApiError, communicationApi } from '../api';
import type { Contact } from '../api';
import { colors } from '../constants/colors';
import { spacing } from '../constants/spacing';
import { typography } from '../constants/typography';
import { useAuthSession } from '../hooks/useAuthSession';

/**
 * This screen's Figma design uses a light, standalone card palette that
 * differs from the app's global dark-green theme. These tokens aren't part
 * of the shared palette (`src/constants/colors.ts`), so they're kept local
 * to this file per design.
 */
const localColors = {
  background: '#EDF3E8',
  banner: '#1A1A1A',
  bannerLabel: '#A0A0A0',
  avatar: '#E8A060',
  avatarFace: '#1A1A1A',
  timelineLine: '#E5E0D8',
  dot: '#E8A060',
  dotRingCenter: '#FAF8F5',
  card: '#F3EDE4',
  cardTitleActive: '#C4A484',
  cardTitleInactive: '#9A9590',
  cardBody: '#2C2C2C',
} as const;

const ENTRIES = [
  {
    id: 'today',
    title: '✨ Today',
    body: 'Adjusting to new surroundings and seeking comfort in little things.',
    active: true,
  },
  {
    id: 'jul23',
    title: 'July 23rd',
    body: 'A busy workday with deadlines and small moments of progress.',
    active: false,
  },
  {
    id: 'jul22',
    title: 'July 22nd',
    body: 'Excitement and nerves for the new chapter ahead.',
    active: false,
  },
] as const;

const PHONE_ICON_PATH =
  'M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z';

function PhoneIcon({ rotation }: { rotation: number }) {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
      <G rotation={rotation} origin="12, 12">
        <Path d={PHONE_ICON_PATH} fill={colors.textOnButton} />
      </G>
    </Svg>
  );
}

function LiviaAvatar() {
  return (
    <Svg width={36} height={36} viewBox="0 0 36 36">
      <Circle cx={18} cy={18} r={18} fill={localColors.avatar} />
      <Circle cx={13} cy={16} r={1.6} fill={localColors.avatarFace} />
      <Circle cx={23} cy={16} r={1.6} fill={localColors.avatarFace} />
      <Rect x={14} y={22} width={8} height={2} rx={1} fill={localColors.avatarFace} />
    </Svg>
  );
}

function TimelineDot({ active }: { active: boolean }) {
  if (active) {
    return (
      <Svg width={16} height={16} viewBox="0 0 16 16">
        <Circle
          cx={8}
          cy={8}
          r={6}
          fill={localColors.dotRingCenter}
          stroke={localColors.dot}
          strokeWidth={2.5}
        />
      </Svg>
    );
  }
  return (
    <Svg width={12} height={12} viewBox="0 0 12 12">
      <Circle cx={6} cy={6} r={6} fill={localColors.dot} />
    </Svg>
  );
}

function BellIcon() {
  return (
    <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
      <Path
        d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"
        stroke={colors.textOnButton}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M13.73 21a2 2 0 0 1-3.46 0"
        stroke={colors.textOnButton}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

type CallBannerProps = {
  onAccept: () => void;
  onDecline: () => void;
};

function CallBanner({ onAccept, onDecline }: CallBannerProps) {
  return (
    <View style={styles.banner}>
      <View style={styles.callerInfo}>
        <LiviaAvatar />
        <View>
          <Text style={styles.bannerLabel}>AI Voice Call</Text>
          <Text style={styles.bannerName}>Livia</Text>
        </View>
      </View>
      <View style={styles.callActions}>
        <Pressable style={styles.declineButton} accessibilityLabel="Decline call" onPress={onDecline}>
          <PhoneIcon rotation={135} />
        </Pressable>
        <Pressable style={styles.acceptButton} accessibilityLabel="Accept call" onPress={onAccept}>
          <PhoneIcon rotation={0} />
        </Pressable>
      </View>
    </View>
  );
}

function ContactRow({
  contact,
  onCall,
  onRemind,
}: {
  contact: Contact;
  onCall: (contact: Contact) => void;
  onRemind: (contact: Contact) => void;
}) {
  return (
    <View style={styles.contactRow}>
      <View style={styles.contactInfo}>
        <Text style={styles.contactName}>{contact.name}</Text>
        <Text style={styles.contactMeta}>
          {contact.relationship} · {contact.phone ?? 'no phone on file'}
        </Text>
      </View>
      <View style={styles.contactActions}>
        <Pressable
          style={styles.contactButton}
          accessibilityLabel={`Call ${contact.name}`}
          onPress={() => onCall(contact)}
        >
          <PhoneIcon rotation={0} />
        </Pressable>
        <Pressable
          style={[styles.contactButton, styles.contactButtonAlt]}
          accessibilityLabel={`Send reminder to ${contact.name}`}
          onPress={() => onRemind(contact)}
        >
          <BellIcon />
        </Pressable>
      </View>
    </View>
  );
}

export function TimelineScreen() {
  const { user, patientId } = useAuthSession();
  const [contacts, setContacts] = useState<Contact[]>([]);

  useEffect(() => {
    let cancelled = false;
    communicationApi
      .listContacts(patientId)
      .then((result) => {
        if (!cancelled) setContacts(result);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [patientId]);

  async function handleAcceptCall() {
    if (!user) return;
    try {
      const call = await communicationApi.startCall({
        caller_id: user.id,
        patient_id: patientId,
        phone_number: '+4598765432',
      });
      Alert.alert('Call started', `Dialing via ${call.dial_url} (status: ${call.status})`);
    } catch (err) {
      Alert.alert('Call failed', err instanceof ApiError ? err.message : 'Please try again');
    }
  }

  function handleDeclineCall() {
    Alert.alert('Call declined');
  }

  async function handleCallContact(contact: Contact) {
    if (!user || !contact.phone) return;
    try {
      const call = await communicationApi.startCall({
        caller_id: user.id,
        patient_id: patientId,
        phone_number: contact.phone,
      });
      Alert.alert('Call started', `Dialing ${contact.name} (${call.dial_url})`);
    } catch (err) {
      Alert.alert('Call failed', err instanceof ApiError ? err.message : 'Please try again');
    }
  }

  async function handleRemindContact(contact: Contact) {
    try {
      await communicationApi.sendNotification({
        receiver_id: contact.user_id,
        type: 'app',
        message: `Reminder from Elsa's care team`,
        patient_id: patientId,
      });
      Alert.alert('Reminder sent', `${contact.name} has been notified.`);
    } catch (err) {
      Alert.alert('Failed to send', err instanceof ApiError ? err.message : 'Please try again');
    }
  }

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <CallBanner onAccept={handleAcceptCall} onDecline={handleDeclineCall} />

        {contacts.length > 0 ? (
          <View style={styles.contactsSection}>
            <Text style={styles.contactsTitle}>Contacts</Text>
            {contacts.map((contact) => (
              <ContactRow
                key={contact.user_id}
                contact={contact}
                onCall={handleCallContact}
                onRemind={handleRemindContact}
              />
            ))}
          </View>
        ) : null}

        <View style={styles.timeline}>
          <View style={styles.timelineLine} />
          {ENTRIES.map((entry) => (
            <View key={entry.id} style={styles.entryRow}>
              <View style={styles.dotColumn}>
                <TimelineDot active={entry.active} />
              </View>
              <View style={styles.card}>
                <Text style={[styles.cardTitle, entry.active && styles.cardTitleActive]}>
                  {entry.title}
                </Text>
                <Text style={styles.cardBody}>{entry.body}</Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: localColors.background,
  },
  scrollContent: {
    paddingHorizontal: spacing.page,
    paddingTop: spacing.xs,
    paddingBottom: 100,
    gap: spacing.module,
  },
  banner: {
    backgroundColor: localColors.banner,
    borderRadius: 28,
    paddingHorizontal: spacing.sm,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  callerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  bannerLabel: {
    ...typography.caption,
    color: localColors.bannerLabel,
  },
  bannerName: {
    ...typography.bodySemibold,
    fontWeight: '700',
    color: colors.textOnButton,
  },
  callActions: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  declineButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.decline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  acceptButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.accept,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactsSection: {
    gap: spacing.xs,
  },
  contactsTitle: {
    ...typography.bodySemibold,
    color: localColors.cardBody,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: localColors.card,
    borderRadius: 16,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  contactInfo: {
    flex: 1,
  },
  contactName: {
    ...typography.bodySemibold,
    color: localColors.cardBody,
  },
  contactMeta: {
    ...typography.caption,
    color: localColors.cardTitleInactive,
    marginTop: 2,
  },
  contactActions: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  contactButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.accept,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactButtonAlt: {
    backgroundColor: '#4A90C8',
  },
  timeline: {
    position: 'relative',
    gap: spacing.sm,
  },
  timelineLine: {
    position: 'absolute',
    left: 7,
    top: 12,
    bottom: 12,
    width: 2,
    backgroundColor: localColors.timelineLine,
  },
  entryRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  dotColumn: {
    width: 16,
    alignItems: 'center',
    marginTop: 18,
  },
  card: {
    flex: 1,
    backgroundColor: localColors.card,
    borderRadius: 20,
    padding: spacing.md,
    gap: spacing.xs,
  },
  cardTitle: {
    ...typography.bodySemibold,
    color: localColors.cardTitleInactive,
  },
  cardTitleActive: {
    color: localColors.cardTitleActive,
  },
  cardBody: {
    ...typography.body,
    color: localColors.cardBody,
  },
});
