import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {colors} from '../theme/colors';

const LampCard = ({lamp, onToggle}) => {
  return (
    <View style={styles.card}>
      <View style={styles.left}>
        <Ionicons
          name="bulb"
          size={24}
          color={lamp.isOn ? colors.primary : '#D2D7DE'}
        />
        <View>
          <Text style={styles.name}>{lamp.name}</Text>
          <Text style={styles.meta}>Conso : {lamp.dailyKwh.toFixed(1)} kWh</Text>
        </View>
      </View>

      <View style={styles.right}>
        <Text style={[styles.status, lamp.isOn ? styles.on : styles.off]}>
          {lamp.isOn ? 'ON' : 'OFF'}
        </Text>
        <Pressable
          style={[styles.button, !lamp.isOn && styles.buttonMuted]}
          onPress={onToggle}>
          <Text style={styles.buttonText}>{lamp.isOn ? 'Eteindre' : 'Allumer'}</Text>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  name: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '700',
  },
  meta: {
    color: colors.mutedText,
    marginTop: 4,
    fontSize: 15,
  },
  right: {
    alignItems: 'flex-end',
    gap: 8,
  },
  status: {
    fontWeight: '900',
    fontSize: 24,
  },
  on: {
    color: colors.primary,
  },
  off: {
    color: colors.mutedText,
  },
  button: {
    backgroundColor: colors.primaryDark,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  buttonMuted: {
    backgroundColor: '#607D8B',
  },
  buttonText: {
    color: '#F7FFF9',
    fontWeight: '700',
    fontSize: 12,
  },
});

export default LampCard;
