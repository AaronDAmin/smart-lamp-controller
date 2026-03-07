import React from 'react';
import {Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {useLamps} from '../context/LampContext';
import {colors} from '../theme/colors';

const StatCard = ({title, value, suffix}) => (
  <View style={styles.statCard}>
    <Text style={styles.statTitle}>{title}</Text>
    <Text style={styles.statValue}>
      {value}
      {suffix ? <Text style={styles.statSuffix}> {suffix}</Text> : null}
    </Text>
  </View>
);

const HomeScreen = () => {
  const {lamps, stats, toggleLamp} = useLamps();

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.hello}>Bonjour, Utilisateur</Text>
      <Text style={styles.sub}>Maison: Maison Principale</Text>

      <View style={styles.card}>
        <View style={styles.headRow}>
          <Text style={styles.cardTitle}>Lampes Actives</Text>
          <Text style={styles.highlight}>{stats.active}</Text>
        </View>
        <Text style={styles.small}>{stats.total} lampes total</Text>
      </View>

      <View style={styles.row}>
        <StatCard title="Conso Aujourd'hui" value={stats.totalEnergy.toFixed(1)} suffix="kWh" />
        <StatCard title="Total Lampes" value={stats.total} />
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Controle Rapide</Text>
        <View style={styles.quickList}>
          {lamps.slice(0, 4).map((lamp) => (
            <Pressable
              key={lamp.id}
              style={[styles.quickItem, lamp.isOn && styles.quickItemOn]}
              onPress={() => toggleLamp(lamp.id)}>
              <View style={styles.quickLeft}>
                <Ionicons
                  name="bulb"
                  size={18}
                  color={lamp.isOn ? colors.primary : colors.offLamp}
                />
                <Text style={styles.quickName}>{lamp.name}</Text>
              </View>
              <Text style={[styles.state, lamp.isOn && styles.stateOn]}>
                {lamp.isOn ? 'ON' : 'OFF'}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 16,
    gap: 12,
    paddingBottom: 28,
  },
  hello: {
    color: colors.text,
    fontSize: 30,
    fontWeight: '800',
  },
  sub: {
    color: colors.mutedText,
    marginBottom: 4,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 8},
    shadowOpacity: 0.26,
    shadowRadius: 18,
    elevation: 5,
  },
  headRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTitle: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '700',
  },
  highlight: {
    color: colors.primary,
    fontWeight: '900',
    fontSize: 24,
  },
  small: {
    color: colors.mutedText,
    marginTop: 4,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.card2,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
  },
  statTitle: {
    color: colors.mutedText,
    fontSize: 13,
  },
  statValue: {
    color: colors.text,
    fontWeight: '800',
    fontSize: 28,
    marginTop: 8,
  },
  statSuffix: {
    color: colors.primary,
    fontWeight: '700',
    fontSize: 18,
  },
  quickList: {
    marginTop: 12,
    gap: 9,
  },
  quickItem: {
    backgroundColor: '#0B1322',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  quickItemOn: {
    borderColor: colors.primaryDark,
  },
  quickLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  quickName: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  state: {
    color: colors.mutedText,
    fontWeight: '800',
  },
  stateOn: {
    color: colors.primary,
  },
});

export default HomeScreen;
