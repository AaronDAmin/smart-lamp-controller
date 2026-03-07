import React, {useMemo, useRef, useState} from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Svg, {Circle, Line, Rect, Text as SvgText} from 'react-native-svg';
import {PanGestureHandler, State, TapGestureHandler} from 'react-native-gesture-handler';
import {useLamps} from '../context/LampContext';

const GRID_SIZE = 28;
const LAMP_TOUCH_SIZE = 46;
const MIN_ROOM_SIZE = 48;
const BASE_PLAN_WIDTH = 1400;
const BASE_PLAN_HEIGHT = 1000;

const FloorPlanScreen = () => {
  const {width, height} = useWindowDimensions();
  const {
    isReady,
    lamps,
    rooms,
    addLamp,
    moveLamp,
    toggleLamp,
    removeLamp,
    addRoom,
    updateRoom,
    removeRoom,
  } = useLamps();

  const canvasWidth = BASE_PLAN_WIDTH;
  const canvasHeight = BASE_PLAN_HEIGHT;
  const [selectedLampId, setSelectedLampId] = useState(null);
  const [selectedRoomId, setSelectedRoomId] = useState(null);
  const [drawMode, setDrawMode] = useState(false);
  const [placeLampMode, setPlaceLampMode] = useState(false);
  const [editLampMode, setEditLampMode] = useState(true);
  const [editRoomMode, setEditRoomMode] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [roomDraft, setRoomDraft] = useState(null);

  const dragStartRef = useRef({});
  const roomDragStartRef = useRef(null);
  const roomResizeStartRef = useRef(null);

  const scaledCanvasWidth = canvasWidth * zoom;
  const scaledCanvasHeight = canvasHeight * zoom;
  const viewportWidth = width - 8;
  const viewportHeight = Math.max(420, Math.min(height * 0.72, 760));
  const selectedLamp = lamps.find((item) => item.id === selectedLampId) || null;
  const selectedRoom = rooms.find((item) => item.id === selectedRoomId) || null;

  const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

  const draftRect = useMemo(() => {
    if (!roomDraft) {
      return null;
    }
    return {
      x: Math.min(roomDraft.startX, roomDraft.endX),
      y: Math.min(roomDraft.startY, roomDraft.endY),
      width: Math.abs(roomDraft.endX - roomDraft.startX),
      height: Math.abs(roomDraft.endY - roomDraft.startY),
    };
  }, [roomDraft]);

  const handleAddLampAt = (x, y) => {
    const id = `lamp${Date.now()}`;
    const lamp = {
      id,
      name: `Lampe ${lamps.length + 1}`,
      isOn: false,
      powerW: 11,
      dailyKwh: 0,
      x: clamp(x, 18, canvasWidth - 18),
      y: clamp(y, 18, canvasHeight - 18),
    };
    addLamp(lamp);
    setSelectedLampId(id);
    setPlaceLampMode(false);
  };

  const onCanvasTap = ({nativeEvent}) => {
    const logicalX = nativeEvent.x / zoom;
    const logicalY = nativeEvent.y / zoom;
    if (placeLampMode) {
      handleAddLampAt(logicalX, logicalY);
      return;
    }
    setSelectedLampId(null);
    setSelectedRoomId(null);
  };

  const onDrawGestureEvent = ({nativeEvent}) => {
    if (!drawMode) {
      return;
    }
    const x = nativeEvent.x / zoom;
    const y = nativeEvent.y / zoom;
    setRoomDraft((prev) => (prev ? {...prev, endX: x, endY: y} : null));
  };

  const onDrawStateChange = ({nativeEvent}) => {
    if (!drawMode) {
      return;
    }
    const x = nativeEvent.x / zoom;
    const y = nativeEvent.y / zoom;

    if (nativeEvent.state === State.BEGAN) {
      setRoomDraft({startX: x, startY: y, endX: x, endY: y});
    }

    if (nativeEvent.oldState === State.ACTIVE) {
      setRoomDraft((draft) => {
        if (!draft) {
          return null;
        }
        const newRoom = {
          id: `room${Date.now()}`,
          name: `Piece ${rooms.length + 1}`,
          x: Math.min(draft.startX, draft.endX),
          y: Math.min(draft.startY, draft.endY),
          width: Math.abs(draft.endX - draft.startX),
          height: Math.abs(draft.endY - draft.startY),
        };
        if (newRoom.width >= MIN_ROOM_SIZE && newRoom.height >= MIN_ROOM_SIZE) {
          addRoom(newRoom);
        }
        return null;
      });
      setDrawMode(false);
    }
  };

  const onLampDragStateChange = (lampId) => ({nativeEvent}) => {
    if (!editLampMode) {
      return;
    }
    const lamp = lamps.find((item) => item.id === lampId);
    if (!lamp) {
      return;
    }
    if (nativeEvent.state === State.BEGAN) {
      dragStartRef.current[lampId] = {x: lamp.x, y: lamp.y};
    }
    if (nativeEvent.oldState === State.ACTIVE) {
      delete dragStartRef.current[lampId];
    }
  };

  const onLampDrag = (lampId) => ({nativeEvent}) => {
    if (!editLampMode) {
      return;
    }
    const start = dragStartRef.current[lampId];
    if (!start) {
      return;
    }
    moveLamp(
      lampId,
      clamp(start.x + nativeEvent.translationX / zoom, 18, canvasWidth - 18),
      clamp(start.y + nativeEvent.translationY / zoom, 18, canvasHeight - 18),
    );
  };

  const onRoomMoveStateChange = ({nativeEvent}) => {
    if (!editRoomMode || !selectedRoom) {
      return;
    }
    if (nativeEvent.state === State.BEGAN) {
      roomDragStartRef.current = {x: selectedRoom.x, y: selectedRoom.y};
    }
    if (nativeEvent.oldState === State.ACTIVE) {
      roomDragStartRef.current = null;
    }
  };

  const onRoomMoveGesture = ({nativeEvent}) => {
    if (!editRoomMode || !selectedRoom || !roomDragStartRef.current) {
      return;
    }
    updateRoom(selectedRoom.id, {
      x: clamp(roomDragStartRef.current.x + nativeEvent.translationX / zoom, 0, canvasWidth - selectedRoom.width),
      y: clamp(roomDragStartRef.current.y + nativeEvent.translationY / zoom, 0, canvasHeight - selectedRoom.height),
    });
  };

  const onRoomResizeStateChange = ({nativeEvent}) => {
    if (!editRoomMode || !selectedRoom) {
      return;
    }
    if (nativeEvent.state === State.BEGAN) {
      roomResizeStartRef.current = {width: selectedRoom.width, height: selectedRoom.height};
    }
    if (nativeEvent.oldState === State.ACTIVE) {
      roomResizeStartRef.current = null;
    }
  };

  const onRoomResizeGesture = ({nativeEvent}) => {
    if (!editRoomMode || !selectedRoom || !roomResizeStartRef.current) {
      return;
    }
    updateRoom(selectedRoom.id, {
      width: clamp(roomResizeStartRef.current.width + nativeEvent.translationX / zoom, MIN_ROOM_SIZE, canvasWidth - selectedRoom.x),
      height: clamp(roomResizeStartRef.current.height + nativeEvent.translationY / zoom, MIN_ROOM_SIZE, canvasHeight - selectedRoom.y),
    });
  };

  if (!isReady) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color="#00C853" size="large" />
        <Text style={styles.loadingText}>Chargement du plan...</Text>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.toolbar}>
        <Pressable
          style={[styles.toolBtn, drawMode && styles.toolBtnActive]}
          onPress={() => {
            setDrawMode((prev) => !prev);
            setPlaceLampMode(false);
            setEditRoomMode(false);
          }}>
          <Text style={styles.toolText}>Ajouter Mur</Text>
        </Pressable>
        <Pressable
          style={[styles.toolBtn, placeLampMode && styles.toolBtnActive]}
          onPress={() => {
            setPlaceLampMode((prev) => !prev);
            setDrawMode(false);
            setEditRoomMode(false);
          }}>
          <Text style={styles.toolText}>Ajouter Lampe</Text>
        </Pressable>
        <Pressable
          style={[styles.toolBtn, editLampMode && styles.toolBtnActive]}
          onPress={() => setEditLampMode((prev) => !prev)}>
          <Text style={styles.toolText}>{editLampMode ? 'Edit Lamp ON' : 'Modifier Lampes'}</Text>
        </Pressable>
        <Pressable
          style={[styles.toolBtn, editRoomMode && styles.toolBtnActive]}
          onPress={() => {
            setEditRoomMode((prev) => !prev);
            setDrawMode(false);
            setPlaceLampMode(false);
          }}>
          <Text style={styles.toolText}>{editRoomMode ? 'Edit Mur ON' : 'Modifier Mur'}</Text>
        </Pressable>
        <Pressable
          style={[styles.toolBtn, selectedRoom && styles.toolBtnDanger]}
          onPress={() => {
            if (selectedRoom) {
              removeRoom(selectedRoom.id);
              setSelectedRoomId(null);
            }
          }}>
          <Text style={styles.toolText}>Supprimer Mur</Text>
        </Pressable>
      </View>

      <View style={styles.zoomRow}>
        <Pressable style={styles.zoomBtn} onPress={() => setZoom((z) => clamp(z - 0.1, 0.4, 2.5))}>
          <Text style={styles.zoomText}>-</Text>
        </Pressable>
        <Text style={styles.zoomLabel}>Zoom {Math.round(zoom * 100)}%</Text>
        <Pressable style={styles.zoomBtn} onPress={() => setZoom((z) => clamp(z + 0.1, 0.4, 2.5))}>
          <Text style={styles.zoomText}>+</Text>
        </Pressable>
        <Pressable style={styles.zoomBtn} onPress={() => setZoom(1)}>
          <Text style={styles.zoomResetText}>1x</Text>
        </Pressable>
      </View>

      <View style={[styles.canvasFrame, {width: viewportWidth, height: viewportHeight}]}>
        <ScrollView horizontal showsHorizontalScrollIndicator>
          <ScrollView showsVerticalScrollIndicator>
            <View style={{width: scaledCanvasWidth, height: scaledCanvasHeight}}>
              <PanGestureHandler onGestureEvent={onDrawGestureEvent} onHandlerStateChange={onDrawStateChange}>
                <View style={{width: scaledCanvasWidth, height: scaledCanvasHeight}}>
                  <TapGestureHandler onActivated={onCanvasTap}>
                    <View style={{width: scaledCanvasWidth, height: scaledCanvasHeight}}>
                      <Svg width={scaledCanvasWidth} height={scaledCanvasHeight}>
                        {Array.from({length: Math.floor(canvasWidth / GRID_SIZE) + 1}).map((_, i) => (
                          <Line key={`v-${i}`} x1={i * GRID_SIZE * zoom} y1={0} x2={i * GRID_SIZE * zoom} y2={scaledCanvasHeight} stroke="#1E1E1E" />
                        ))}
                        {Array.from({length: Math.floor(canvasHeight / GRID_SIZE) + 1}).map((_, i) => (
                          <Line key={`h-${i}`} x1={0} y1={i * GRID_SIZE * zoom} x2={scaledCanvasWidth} y2={i * GRID_SIZE * zoom} stroke="#1E1E1E" />
                        ))}

                        {rooms.map((room) => (
                          <React.Fragment key={room.id}>
                            <Rect
                              x={room.x * zoom}
                              y={room.y * zoom}
                              width={room.width * zoom}
                              height={room.height * zoom}
                              fill="rgba(255,255,255,0.03)"
                              stroke={selectedRoomId === room.id ? '#FF5B5B' : '#D8DDE6'}
                              strokeWidth={3}
                              onPress={() => setSelectedRoomId(room.id)}
                            />
                            <SvgText
                              x={(room.x + 10) * zoom}
                              y={(room.y + 24) * zoom}
                              fill="#FFFFFF"
                              fontSize={Math.max(10, 14 * zoom)}
                              fontWeight="700"
                              onPress={() => setSelectedRoomId(room.id)}>
                              {room.name}
                            </SvgText>
                          </React.Fragment>
                        ))}

                        {draftRect ? (
                          <Rect
                            x={draftRect.x * zoom}
                            y={draftRect.y * zoom}
                            width={draftRect.width * zoom}
                            height={draftRect.height * zoom}
                            fill="rgba(0,200,83,0.10)"
                            stroke="#00C853"
                            strokeDasharray="5 4"
                            strokeWidth={2}
                          />
                        ) : null}

                        {lamps.map((lamp) => (
                          <React.Fragment key={`svg-${lamp.id}`}>
                            <Circle
                              cx={lamp.x * zoom}
                              cy={lamp.y * zoom}
                              r={(lamp.isOn ? 20 : 17) * zoom}
                              fill={lamp.isOn ? 'rgba(0,200,83,0.25)' : 'rgba(128,128,128,0.20)'}
                            />
                            <Circle
                              cx={lamp.x * zoom}
                              cy={lamp.y * zoom}
                              r={15 * zoom}
                              fill={lamp.isOn ? '#00C853' : '#7A7A7A'}
                              stroke="#E4E7EC"
                              strokeWidth={1}
                            />
                          </React.Fragment>
                        ))}
                      </Svg>

                      {lamps.map((lamp) => (
                        <PanGestureHandler
                          key={`gesture-${lamp.id}`}
                          onGestureEvent={onLampDrag(lamp.id)}
                          onHandlerStateChange={onLampDragStateChange(lamp.id)}>
                          <View
                            style={[
                              styles.lampTouchOverlay,
                              {
                                left: lamp.x * zoom - (LAMP_TOUCH_SIZE * zoom) / 2,
                                top: lamp.y * zoom - (LAMP_TOUCH_SIZE * zoom) / 2,
                                width: LAMP_TOUCH_SIZE * zoom,
                                height: LAMP_TOUCH_SIZE * zoom,
                              },
                            ]}>
                            <Pressable style={StyleSheet.absoluteFill} onPress={() => setSelectedLampId(lamp.id)} />
                          </View>
                        </PanGestureHandler>
                      ))}

                      {editRoomMode && selectedRoom ? (
                        <>
                          <PanGestureHandler onGestureEvent={onRoomMoveGesture} onHandlerStateChange={onRoomMoveStateChange}>
                            <View
                              style={[
                                styles.roomMoveOverlay,
                                {
                                  left: selectedRoom.x * zoom,
                                  top: selectedRoom.y * zoom,
                                  width: selectedRoom.width * zoom,
                                  height: selectedRoom.height * zoom,
                                },
                              ]}
                            />
                          </PanGestureHandler>
                          <PanGestureHandler onGestureEvent={onRoomResizeGesture} onHandlerStateChange={onRoomResizeStateChange}>
                            <View
                              style={[
                                styles.roomResizeHandle,
                                {
                                  left: (selectedRoom.x + selectedRoom.width) * zoom - 11,
                                  top: (selectedRoom.y + selectedRoom.height) * zoom - 11,
                                },
                              ]}
                            />
                          </PanGestureHandler>
                        </>
                      ) : null}
                    </View>
                  </TapGestureHandler>
                </View>
              </PanGestureHandler>
            </View>
          </ScrollView>
        </ScrollView>
      </View>

      <Modal visible={!!selectedLamp} transparent animationType="fade">
        <Pressable style={styles.modalBackdrop} onPress={() => setSelectedLampId(null)}>
          {selectedLamp ? (
            <Pressable style={styles.popup} onPress={() => {}}>
              <Text style={styles.popupTitle}>{selectedLamp.name}</Text>
              <Text style={styles.popupLine}>
                Etat: <Text style={{color: selectedLamp.isOn ? '#00C853' : '#A0A0A0', fontWeight: '700'}}>
                  {selectedLamp.isOn ? 'ON' : 'OFF'}
                </Text>
              </Text>
              <Text style={styles.popupLine}>Puissance: {selectedLamp.powerW ?? 12} W</Text>
              <Text style={styles.popupLine}>Conso: {(selectedLamp.dailyKwh ?? 0).toFixed(1)} kWh</Text>
              <Pressable style={styles.toggleBtn} onPress={() => toggleLamp(selectedLamp.id)}>
                <Text style={styles.toggleBtnText}>{selectedLamp.isOn ? 'Eteindre' : 'Allumer'}</Text>
              </Pressable>
              <Pressable
                style={styles.deleteLampBtn}
                onPress={() => {
                  removeLamp(selectedLamp.id);
                  setSelectedLampId(null);
                }}>
                <Text style={styles.deleteLampBtnText}>Supprimer Lampe</Text>
              </Pressable>
            </Pressable>
          ) : null}
        </Pressable>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: '#121212',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  loadingText: {
    color: '#FFFFFF',
  },
  screen: {
    flex: 1,
    backgroundColor: '#121212',
    paddingHorizontal: 8,
    paddingTop: 12,
  },
  toolbar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
  },
  toolBtn: {
    minWidth: 96,
    backgroundColor: '#1A1A1A',
    borderColor: '#2E2E2E',
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  toolBtnActive: {
    borderColor: '#00C853',
  },
  toolBtnDanger: {
    borderColor: '#FF5B5B',
  },
  toolText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 12,
  },
  zoomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 10,
  },
  zoomBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#1A1A1A',
    borderWidth: 1,
    borderColor: '#2E2E2E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomText: {color: '#FFFFFF', fontSize: 18, fontWeight: '700'},
  zoomResetText: {color: '#FFFFFF', fontSize: 12, fontWeight: '700'},
  zoomLabel: {color: '#C8CDD6', fontSize: 12},
  canvasFrame: {
    alignSelf: 'center',
    backgroundColor: '#101010',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#2A2A2A',
    overflow: 'hidden',
  },
  roomMoveOverlay: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: '#00C853',
    borderStyle: 'dashed',
    backgroundColor: 'rgba(0, 200, 83, 0.08)',
  },
  roomResizeHandle: {
    position: 'absolute',
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#00C853',
    borderWidth: 2,
    borderColor: '#0B2813',
  },
  lampTouchOverlay: {
    position: 'absolute',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  popup: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#1B1B1B',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#2A2A2A',
    padding: 16,
  },
  popupTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 10,
  },
  popupLine: {
    color: '#E8E8E8',
    fontSize: 16,
    marginBottom: 4,
  },
  toggleBtn: {
    marginTop: 12,
    backgroundColor: '#00C853',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  toggleBtnText: {
    color: '#0E1B11',
    fontSize: 16,
    fontWeight: '800',
  },
  deleteLampBtn: {
    marginTop: 10,
    backgroundColor: '#2C0F11',
    borderColor: '#FF5B5B',
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  deleteLampBtnText: {
    color: '#FF8F8F',
    fontSize: 14,
    fontWeight: '700',
  },
});

export default FloorPlanScreen;
