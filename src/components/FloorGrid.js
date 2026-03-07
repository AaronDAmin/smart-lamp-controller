import React from 'react';
import {Line, Rect, Text as SvgText} from 'react-native-svg';

const FloorGrid = ({width, height, cell = 40, rooms = []}) => {
  const verticalLines = [];
  const horizontalLines = [];

  for (let x = 0; x <= width; x += cell) {
    verticalLines.push(
      <Line key={`v-${x}`} x1={x} y1={0} x2={x} y2={height} stroke="#1D2A43" />,
    );
  }

  for (let y = 0; y <= height; y += cell) {
    horizontalLines.push(
      <Line key={`h-${y}`} x1={0} y1={y} x2={width} y2={y} stroke="#1D2A43" />,
    );
  }

  return (
    <>
      {verticalLines}
      {horizontalLines}
      {rooms.map((room) => (
        <React.Fragment key={room.id}>
          <Rect
            x={room.x}
            y={room.y}
            width={room.width}
            height={room.height}
            fill="rgba(255, 255, 255, 0.04)"
            stroke="#C9D0DB"
            strokeWidth={5}
            rx={6}
          />
          <SvgText x={room.x + 10} y={room.y + 23} fill="#FFFFFF" fontSize={14} fontWeight="700">
            {room.name}
          </SvgText>
        </React.Fragment>
      ))}
    </>
  );
};

export default FloorGrid;
