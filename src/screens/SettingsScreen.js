import React, {useEffect, useState} from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {useLamps} from '../context/LampContext';
import {useAuth} from '../context/AuthContext';
import {
  getAutoStatusFromEsp32,
  setAutoConfigOnEsp32,
  setAutoEnabledOnEsp32,
} from '../services/esp32Api';
import {trackAnalyticsEvent} from '../services/analyticsService';
import {colors} from '../theme/colors';

const SettingsScreen = () => {
  const {baseUrl, setBaseUrl} = useLamps();
  const {signOut} = useAuth();
  const [input, setInput] = useState(baseUrl);

  const [autoEnabled, setAutoEnabled] = useState(false);
  const [startHour, setStartHour] = useState('18');
  const [endHour, setEndHour] = useState('6');
  const [threshold, setThreshold] = useState('1800');
  const [statusText, setStatusText] = useState('Statut non charge');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setInput(baseUrl);
  }, [baseUrl]);

  const loadAutoStatus = async () => {
    setLoading(true);
    try {
      const status = await getAutoStatusFromEsp32(baseUrl);
      setAutoEnabled(!!status.auto);
      setStartHour(String(status.start ?? 18));
      setEndHour(String(status.end ?? 6));
      setThreshold(String(status.threshold ?? 1800));
      setStatusText(
        `Auto=${status.auto ? 'ON' : 'OFF'} | light=${status.light} | dark=${
          status.dark ? 'yes' : 'no'
        } | hour=${status.hour}`,
      );
    } catch (e) {
      setStatusText('Impossible de lire /auto/status');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAutoStatus();
  }, [baseUrl]);

  const saveUrl = async () => {
    if (!input.startsWith('http://') && !input.startsWith('https://')) {
      Alert.alert('URL invalide', 'Utilise ce format: http://192.168.1.100');
      return;
    }
    await setBaseUrl(input.trim());
    await trackAnalyticsEvent('settings_base_url_saved', {
      base_url: input.trim(),
    });
    Alert.alert('Enregistre', 'Adresse ESP32 mise a jour.');
  };

  const onToggleAuto = async (value) => {
    setAutoEnabled(value);
    try {
      await setAutoEnabledOnEsp32(baseUrl, value);
      await trackAnalyticsEvent('auto_mode_toggled', {
        auto_enabled: value,
        source: 'user',
      });
      await loadAutoStatus();
    } catch (e) {
      setAutoEnabled(!value);
      Alert.alert('Erreur', "Impossible d'activer/desactiver le mode auto.");
    }
  };

  const onApplyAutoConfig = async () => {
    const start = Number(startHour);
    const end = Number(endHour);
    const thr = Number(threshold);
    if (
      Number.isNaN(start) ||
      Number.isNaN(end) ||
      Number.isNaN(thr) ||
      start < 0 ||
      start > 23 ||
      end < 0 ||
      end > 23 ||
      thr < 0 ||
      thr > 4095
    ) {
      Alert.alert('Erreur', 'Valeurs invalides (start/end 0-23, threshold 0-4095).');
      return;
    }

    try {
      await setAutoConfigOnEsp32(baseUrl, {start, end, threshold: thr});
      await trackAnalyticsEvent('auto_config_updated', {
        start_hour: start,
        end_hour: end,
        darkness_threshold: thr,
      });
      await loadAutoStatus();
      Alert.alert('OK', 'Configuration auto appliquee.');
    } catch (e) {
      Alert.alert('Erreur', "Impossible d'appliquer la configuration auto.");
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.logoBlock}>
        <Ionicons name="bulb" size={50} color={colors.primary} />
        <Text style={styles.logoTitle}>SmartLight Home</Text>
      </View>

      <View style={styles.formCard}>
        <Text style={styles.label}>Adresse ESP32</Text>
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder="http://192.168.1.100"
          placeholderTextColor="#7A869C"
          style={styles.input}
          autoCapitalize="none"
        />
        <Pressable style={styles.button} onPress={saveUrl}>
          <Text style={styles.buttonText}>Sauver URL</Text>
        </Pressable>
      </View>

      <View style={styles.formCard}>
        <View style={styles.rowBetween}>
          <Text style={styles.label}>Mode Auto</Text>
          <Switch
            value={autoEnabled}
            onValueChange={onToggleAuto}
            thumbColor={autoEnabled ? colors.primary : '#BDBDBD'}
            trackColor={{false: '#424242', true: '#1B5E20'}}
          />
        </View>

        <Text style={styles.info}>{loading ? 'Chargement...' : statusText}</Text>

        <View style={styles.row}>
          <View style={styles.flex1}>
            <Text style={styles.smallLabel}>Start hour</Text>
            <TextInput
              value={startHour}
              onChangeText={setStartHour}
              keyboardType="number-pad"
              style={styles.input}
            />
          </View>
          <View style={styles.flex1}>
            <Text style={styles.smallLabel}>End hour</Text>
            <TextInput
              value={endHour}
              onChangeText={setEndHour}
              keyboardType="number-pad"
              style={styles.input}
            />
          </View>
        </View>

        <Text style={styles.smallLabel}>Darkness threshold (0-4095)</Text>
        <TextInput
          value={threshold}
          onChangeText={setThreshold}
          keyboardType="number-pad"
          style={styles.input}
        />

        <View style={styles.row}>
          <Pressable style={[styles.button, styles.flex1]} onPress={onApplyAutoConfig}>
            <Text style={styles.buttonText}>Appliquer Auto</Text>
          </Pressable>
          <Pressable style={[styles.buttonAlt, styles.flex1]} onPress={loadAutoStatus}>
            <Text style={styles.buttonAltText}>Rafraichir</Text>
          </Pressable>
        </View>
      </View>

      <Pressable style={styles.logoutBtn} onPress={signOut}>
        <Text style={styles.logoutText}>Se deconnecter</Text>
      </Pressable>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 18,
    gap: 14,
    paddingBottom: 32,
  },
  logoBlock: {
    alignItems: 'center',
    marginBottom: 2,
  },
  logoTitle: {
    color: colors.text,
    marginTop: 8,
    fontSize: 30,
    fontWeight: '800',
  },
  formCard: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 14,
  },
  label: {
    color: colors.text,
    marginBottom: 8,
    fontWeight: '700',
    fontSize: 15,
  },
  smallLabel: {
    color: colors.mutedText,
    marginBottom: 6,
    fontWeight: '600',
    fontSize: 12,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    color: colors.text,
    backgroundColor: '#0C1526',
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
  },
  info: {
    color: colors.mutedText,
    fontSize: 12,
    marginBottom: 10,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  flex1: {
    flex: 1,
  },
  button: {
    backgroundColor: colors.primaryDark,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
  },
  buttonText: {
    color: '#ECFFF2',
    fontWeight: '800',
    fontSize: 14,
  },
  buttonAlt: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
    backgroundColor: '#132036',
  },
  buttonAltText: {
    color: colors.text,
    fontWeight: '700',
    fontSize: 14,
  },
  logoutBtn: {
    borderWidth: 1,
    borderColor: '#FF5B5B',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: '#2C0F11',
  },
  logoutText: {
    color: '#FF9C9C',
    fontWeight: '800',
    fontSize: 14,
  },
});

export default SettingsScreen;
