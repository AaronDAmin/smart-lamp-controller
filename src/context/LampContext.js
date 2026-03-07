import React, {createContext, useCallback, useContext, useEffect, useMemo, useState} from 'react';
import {toggleLampOnEsp32} from '../services/esp32Api';
import {
  deleteLampById,
  deleteRoomById,
  enqueuePendingCommand,
  getLamps,
  getRooms,
  getSetting,
  initDatabase,
  listPendingCommands,
  markCommandFailure,
  markCommandSuccess,
  setSetting,
  upsertLamp,
  upsertRoom,
} from '../services/localDb';

const LampContext = createContext(null);

export const LampProvider = ({children}) => {
  const [isReady, setIsReady] = useState(false);
  const [lamps, setLamps] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [baseUrl, setBaseUrlState] = useState('http://192.168.1.100');

  const syncPendingCommands = useCallback(async (urlOverride) => {
    const targetBaseUrl = urlOverride || baseUrl;
    if (!targetBaseUrl) {
      return;
    }
    const pending = await listPendingCommands();
    for (const cmd of pending) {
      try {
        await toggleLampOnEsp32(targetBaseUrl, cmd.lamp_id, !!cmd.target_state);
        await markCommandSuccess(cmd.id);
      } catch (error) {
        await markCommandFailure(cmd.id, error?.message);
      }
    }
  }, [baseUrl]);

  useEffect(() => {
    let mounted = true;
    const boot = async () => {
      await initDatabase();
      const [storedLamps, storedRooms, storedBaseUrl] = await Promise.all([
        getLamps(),
        getRooms(),
        getSetting('esp32_base_url'),
      ]);
      if (!mounted) {
        return;
      }
      setLamps(storedLamps);
      setRooms(storedRooms);
      setBaseUrlState(storedBaseUrl || 'http://192.168.1.100');
      setIsReady(true);

      await syncPendingCommands(storedBaseUrl || 'http://192.168.1.100');
    };

    boot();
    return () => {
      mounted = false;
    };
  }, []);

  const setBaseUrl = useCallback(async (nextBaseUrl) => {
    setBaseUrlState(nextBaseUrl);
    await setSetting('esp32_base_url', nextBaseUrl);
    await syncPendingCommands(nextBaseUrl);
  }, [syncPendingCommands]);

  const toggleLamp = useCallback(async (lampId) => {
    const lamp = lamps.find((item) => item.id === lampId);
    if (!lamp) {
      return;
    }
    const nextState = !lamp.isOn;
    const updatedLamp = {...lamp, isOn: nextState};

    setLamps((prev) =>
      prev.map((item) => (item.id === lampId ? updatedLamp : item)),
    );
    await upsertLamp(updatedLamp);

    try {
      await toggleLampOnEsp32(baseUrl, lampId, nextState);
      await syncPendingCommands(baseUrl);
    } catch (error) {
      await enqueuePendingCommand(lampId, nextState, error?.message);
    }
  }, [lamps, baseUrl, syncPendingCommands]);

  const moveLamp = useCallback(async (lampId, x, y) => {
    let movedLamp = null;
    setLamps((prev) =>
      prev.map((lamp) => {
        if (lamp.id !== lampId) {
          return lamp;
        }
        movedLamp = {...lamp, x, y};
        return movedLamp;
      }),
    );
    if (movedLamp) {
      await upsertLamp(movedLamp);
    }
  }, []);

  const addLamp = useCallback(async (newLamp) => {
    const lamp = {
      powerW: 12,
      dailyKwh: 0,
      ...newLamp,
    };
    setLamps((prev) => [...prev, lamp]);
    await upsertLamp(lamp);
  }, []);

  const updateLamp = useCallback(async (lampId, patch) => {
    let updatedLamp = null;
    setLamps((prev) =>
      prev.map((lamp) => {
        if (lamp.id !== lampId) {
          return lamp;
        }
        updatedLamp = {...lamp, ...patch};
        return updatedLamp;
      }),
    );
    if (updatedLamp) {
      await upsertLamp(updatedLamp);
    }
  }, []);

  const removeLamp = useCallback(async (lampId) => {
    setLamps((prev) => prev.filter((lamp) => lamp.id !== lampId));
    await deleteLampById(lampId);
  }, []);

  const addRoom = useCallback(async (room) => {
    setRooms((prev) => [...prev, room]);
    await upsertRoom(room);
  }, []);

  const updateRoom = useCallback(async (roomId, patch) => {
    let updatedRoom = null;
    setRooms((prev) =>
      prev.map((room) => {
        if (room.id !== roomId) {
          return room;
        }
        updatedRoom = {...room, ...patch};
        return updatedRoom;
      }),
    );
    if (updatedRoom) {
      await upsertRoom(updatedRoom);
    }
  }, []);

  const removeRoom = useCallback(async (roomId) => {
    setRooms((prev) => prev.filter((room) => room.id !== roomId));
    await deleteRoomById(roomId);
  }, []);

  const stats = useMemo(() => {
    const total = lamps.length;
    const active = lamps.filter((lamp) => lamp.isOn).length;
    const totalEnergy = lamps.reduce((sum, lamp) => sum + (lamp.dailyKwh || 0), 0);
    return {total, active, totalEnergy};
  }, [lamps]);

  const value = useMemo(
    () => ({
      isReady,
      lamps,
      rooms,
      stats,
      baseUrl,
      setBaseUrl,
      toggleLamp,
      moveLamp,
      addLamp,
      updateLamp,
      removeLamp,
      addRoom,
      updateRoom,
      removeRoom,
      syncPendingCommands,
    }),
    [
      isReady,
      lamps,
      rooms,
      stats,
      baseUrl,
      setBaseUrl,
      toggleLamp,
      moveLamp,
      addLamp,
      updateLamp,
      removeLamp,
      addRoom,
      updateRoom,
      removeRoom,
      syncPendingCommands,
    ],
  );

  return <LampContext.Provider value={value}>{children}</LampContext.Provider>;
};

export const useLamps = () => {
  const context = useContext(LampContext);
  if (!context) {
    throw new Error('useLamps must be used inside LampProvider');
  }
  return context;
};
