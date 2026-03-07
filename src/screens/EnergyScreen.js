import React, {useMemo} from 'react';
import {ScrollView, StyleSheet, Text, View} from 'react-native';
import EnergyChart from '../components/EnergyChart';
import {useLamps} from '../context/LampContext';
import {colors} from '../theme/colors';

const EnergyScreen = () => {
  const {lamps} = useLamps();

  const lampData = useMemo(
    () =>
      lamps.map((lamp) => ({
        id: lamp.id,
        label: lamp.name.split(' ')[0],
        value: lamp.dailyKwh,
      })),
    [lamps],
  );

  // Example 7-day history; in production this would come from persistence/backend.
  const dailyData = [
    {label: 'Mon', value: 3.2},
    {label: 'Tue', value: 2.8},
    {label: 'Wed', value: 4.0},
    {label: 'Thu', value: 3.7},
    {label: 'Fri', value: 4.5},
    {label: 'Sat', value: 3.9},
    {label: 'Sun', value: 3.1},
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.header}>Consommation</Text>
      <EnergyChart lampData={lampData} dailyData={dailyData} />
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statTitle}>Total Aujourd'hui</Text>
          <Text style={styles.statValue}>5.4 <Text style={styles.statUnit}>kWh</Text></Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statTitle}>Ce Mois</Text>
          <Text style={styles.statValue}>132 <Text style={styles.statUnit}>kWh</Text></Text>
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
    paddingBottom: 28,
  },
  header: {
    color: colors.text,
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 12,
  },
  statsRow: {
    marginTop: 12,
    flexDirection: 'row',
    gap: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.card2,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
  },
  statTitle: {
    color: colors.mutedText,
    fontWeight: '600',
  },
  statValue: {
    color: colors.text,
    fontSize: 28,
    marginTop: 6,
    fontWeight: '800',
  },
  statUnit: {
    color: colors.mutedText,
    fontSize: 16,
    fontWeight: '600',
  },
});

export default EnergyScreen;
