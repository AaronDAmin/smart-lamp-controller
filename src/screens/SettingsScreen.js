import React, {useEffect, useState} from 'react';
import {Alert, Pressable, StyleSheet, Text, TextInput, View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {useLamps} from '../context/LampContext';
import {useAuth} from '../context/AuthContext';
import {colors} from '../theme/colors';

const SettingsScreen = () => {
  const {baseUrl, setBaseUrl} = useLamps();
  const {signOut} = useAuth();
  const [input, setInput] = useState(baseUrl);

  useEffect(() => {
    setInput(baseUrl);
  }, [baseUrl]);

  const saveUrl = async () => {
    if (!input.startsWith('http://') && !input.startsWith('https://')) {
      Alert.alert('URL invalide', 'Utilise ce format: http://192.168.1.100');
      return;
    }
    await setBaseUrl(input.trim());
    Alert.alert('Enregistre', 'Adresse ESP32 mise a jour.');
  };

  return (
    <View style={styles.container}>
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
          <Text style={styles.buttonText}>Se connecter</Text>
        </Pressable>

        <Pressable style={styles.logoutBtn} onPress={signOut}>
          <Text style={styles.logoutText}>Se deconnecter</Text>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: 18,
    justifyContent: 'center',
    gap: 16,
  },
  logoBlock: {
    alignItems: 'center',
    marginBottom: 4,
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
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    color: colors.text,
    backgroundColor: '#0C1526',
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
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
    fontSize: 15,
  },
  logoutBtn: {
    marginTop: 10,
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
