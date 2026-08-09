import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { ApiError, settingsApi } from '../../api';
import type { Device, DeviceType } from '../../api';
import { settingsModalStyles as s } from './settingsModalStyles';

type Props = { visible: boolean; patientId: string; onClose: () => void };

const DEVICE_TYPES: DeviceType[] = ['cgm', 'smartwatch', 'insulin_pen', 'pump', 'glucometer', 'other'];

/**
 * Settings → Equipment.
 * Backed by GET /devices/{patient_id}, POST /devices/connect,
 * POST /devices/{id}/sync, DELETE /devices/{id}.
 */
export function EquipmentModal({ visible, patientId, onClose }: Props) {
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [deviceType, setDeviceType] = useState<DeviceType>('smartwatch');
  const [deviceName, setDeviceName] = useState('');

  function reload() {
    setLoading(true);
    settingsApi
      .listDevices(patientId)
      .then(setDevices)
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load devices'))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    if (visible) reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, patientId]);

  async function handleConnect() {
    if (!deviceName.trim()) {
      setError('Device name is required');
      return;
    }
    try {
      await settingsApi.connectDevice({ patient_id: patientId, device_type: deviceType, device_name: deviceName });
      setDeviceName('');
      reload();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to connect device');
    }
  }

  async function handleSync(deviceId: string) {
    try {
      await settingsApi.syncDevice(deviceId);
      reload();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to sync device');
    }
  }

  async function handleRemove(deviceId: string) {
    try {
      await settingsApi.removeDevice(deviceId);
      reload();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to remove device');
    }
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={s.backdrop}>
        <View style={s.sheet}>
          <View style={s.header}>
            <Text style={s.title}>Equipment</Text>
            <Pressable onPress={onClose} hitSlop={12}>
              <Text style={s.closeText}>Close</Text>
            </Pressable>
          </View>

          {loading ? <ActivityIndicator style={s.spinner} /> : null}
          {error ? <Text style={s.error}>{error}</Text> : null}

          <ScrollView showsVerticalScrollIndicator={false}>
            {devices.length === 0 && !loading ? <Text style={s.empty}>No devices linked yet</Text> : null}
            {devices.map((device) => (
              <View key={device.id} style={s.listItem}>
                <View style={s.listItemRow}>
                  <View>
                    <Text style={s.listItemTitle}>{device.device_name}</Text>
                    <Text style={s.listItemSubtitle}>
                      {device.device_type} · {device.connection_status}
                      {device.last_sync_time ? ` · synced ${device.last_sync_time.slice(11, 16)}` : ''}
                    </Text>
                  </View>
                  <Pressable onPress={() => handleRemove(device.id)}>
                    <Text style={s.linkDanger}>Remove</Text>
                  </Pressable>
                </View>
                <Pressable style={[s.actionButton, { marginTop: 8, alignSelf: 'flex-start' }]} onPress={() => handleSync(device.id)}>
                  <Text style={s.actionButtonText}>Sync now</Text>
                </Pressable>
              </View>
            ))}

            <View style={s.sectionDivider} />
            <Text style={s.formTitle}>Connect a new device</Text>
            <View style={s.fieldRow}>
              <TextInput style={s.input} placeholder="Device name" value={deviceName} onChangeText={setDeviceName} />
            </View>
            <View style={[s.fieldRow, { flexWrap: 'wrap' }]}>
              {DEVICE_TYPES.map((type) => (
                <Pressable
                  key={type}
                  style={[s.actionButton, deviceType === type ? undefined : { backgroundColor: '#D8ECF8' }]}
                  onPress={() => setDeviceType(type)}
                >
                  <Text style={s.actionButtonText}>{type}</Text>
                </Pressable>
              ))}
            </View>
            <Pressable style={s.submitButton} onPress={handleConnect}>
              <Text style={s.submitText}>Connect device</Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
