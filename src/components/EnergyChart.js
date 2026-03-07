import React, {useMemo} from 'react';
import {StyleSheet, Text, View, useWindowDimensions} from 'react-native';
import Svg, {Line, Polyline, Rect, Text as SvgText} from 'react-native-svg';
import {colors} from '../theme/colors';

const BAR_CHART_HEIGHT = 180;
const LINE_CHART_HEIGHT = 160;

const EnergyChart = ({lampData, dailyData}) => {
  const {width} = useWindowDimensions();
  const chartWidth = Math.max(250, width - 64);
  const maxBar = useMemo(() => Math.max(...lampData.map((item) => item.value), 1), [lampData]);
  const maxLine = useMemo(() => Math.max(...dailyData.map((item) => item.value), 1), [dailyData]);
  const barGap = 10;
  const barWidth = chartWidth / Math.max(lampData.length, 1) - barGap;

  const linePoints = dailyData
    .map((item, index) => {
      const x = dailyData.length === 1 ? chartWidth / 2 : (index * chartWidth) / (dailyData.length - 1);
      const y = LINE_CHART_HEIGHT - 20 - (item.value / maxLine) * (LINE_CHART_HEIGHT - 45);
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Conso Aujourd'hui</Text>
      <Svg width={chartWidth} height={BAR_CHART_HEIGHT} style={styles.svg}>
        <Line x1="0" y1={BAR_CHART_HEIGHT - 24} x2={chartWidth} y2={BAR_CHART_HEIGHT - 24} stroke={colors.border} />
        {lampData.map((item, index) => {
          const barHeight = (item.value / maxBar) * (BAR_CHART_HEIGHT - 60);
          const x = index * (barWidth + barGap) + 4;
          const y = BAR_CHART_HEIGHT - 24 - barHeight;
          return (
            <React.Fragment key={item.id || `lamp-bar-${index}`}>
              <Rect x={x} y={y} width={barWidth} height={barHeight} rx={4} fill={colors.primaryDark} />
              <SvgText x={x + barWidth / 2} y={BAR_CHART_HEIGHT - 8} fill={colors.mutedText} fontSize="10" textAnchor="middle">
                {item.label}
              </SvgText>
            </React.Fragment>
          );
        })}
      </Svg>

      <Text style={[styles.title, styles.marginTop]}>Historique Journalier</Text>
      <Svg width={chartWidth} height={LINE_CHART_HEIGHT} style={styles.svg}>
        <Line x1="0" y1={LINE_CHART_HEIGHT - 24} x2={chartWidth} y2={LINE_CHART_HEIGHT - 24} stroke={colors.border} />
        <Polyline fill="none" stroke={colors.primary} strokeWidth="3" points={linePoints} />
        {dailyData.map((item, index) => {
          const x = dailyData.length === 1 ? chartWidth / 2 : (index * chartWidth) / (dailyData.length - 1);
          return (
            <SvgText key={`daily-${item.label}-${index}`} x={x} y={LINE_CHART_HEIGHT - 8} fill={colors.mutedText} fontSize="10" textAnchor="middle">
              {item.label}
            </SvgText>
          );
        })}
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  title: {
    color: colors.text,
    fontWeight: '700',
    marginBottom: 8,
    fontSize: 16,
  },
  marginTop: {
    marginTop: 16,
  },
  svg: {
    alignSelf: 'center',
  },
});

export default EnergyChart;
