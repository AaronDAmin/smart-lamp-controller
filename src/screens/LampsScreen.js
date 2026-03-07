import React from 'react';
import {FlatList, StyleSheet, Text, View} from 'react-native';
import LampCard from '../components/LampCard';
import {useLamps} from '../context/LampContext';
import {colors} from '../theme/colors';

const LampsScreen = () => {
  const {lamps, toggleLamp} = useLamps();

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Lampes</Text>
      <FlatList
        data={lamps}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({item}) => (
          <LampCard lamp={item} onToggle={() => toggleLamp(item.id)} />
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: 16,
  },
  header: {
    color: colors.text,
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 12,
  },
  list: {
    paddingBottom: 18,
  },
});

export default LampsScreen;
