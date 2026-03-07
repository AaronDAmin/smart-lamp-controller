import React from 'react';
import {Circle, G} from 'react-native-svg';
import {colors} from '../theme/colors';

const LampIcon = ({x, y, isOn, onPress, onLongPress}) => {
  return (
    <G>
      <Circle
        cx={x}
        cy={y}
        r={17}
        fill={isOn ? colors.primary : '#D2D7DE'}
        stroke="#EDEFF2"
        strokeWidth={1}
        onPress={onPress}
        onLongPress={onLongPress}
      />
      <Circle cx={x} cy={y + 18} r={3} fill={isOn ? colors.primaryDark : colors.offLamp} />
    </G>
  );
};

export default LampIcon;
