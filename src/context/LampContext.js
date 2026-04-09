import React, {createContext, useCallback, useContext, useEffect, useMemo, useState} from 'react';
import {toggleLampOnEsp32} from '../services/esp32Api';
import {flushAnalyticsIfNeeded, trackAnalyticsEvent} from '../services/analyticsService';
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
        await trackAnalyticsEvent('pending_command_synced', {
          lamp_id: cmd.lamp_id,
          target_state: !!cmd.target_state,
        });
      } catch (error) {
        await markCommandFailure(cmd.id, error?.message);
        await trackAnalyticsEvent('pending_command_failed', {
          lamp_id: cmd.lamp_id,
          target_state: !!cmd.target_state,
          error: error?.message || 'unknown_error',
        });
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
      await flushAnalyticsIfNeeded({force: true});
    };

    boot();
    return () => {
      mounted = false;
    };
  }, []);

  const setBaseUrl = useCallback(async (nextBaseUrl) => {
    setBaseUrlState(nextBaseUrl);
    await setSetting('esp32_base_url', nextBaseUrl);
    await trackAnalyticsEvent('esp32_base_url_updated', {
      base_url: nextBaseUrl,
    });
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
    await trackAnalyticsEvent('lamp_toggled', {
      lamp_id: lampId,
      state_from: lamp.isOn,
      state_to: nextState,
      source: 'user',
    });

    try {
      await toggleLampOnEsp32(baseUrl, lampId, nextState);
      await syncPendingCommands(baseUrl);
    } catch (error) {
      await enqueuePendingCommand(lampId, nextState, error?.message);
      await trackAnalyticsEvent('lamp_toggle_queued', {
        lamp_id: lampId,
        target_state: nextState,
        error: error?.message || 'network_error',
      });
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
    await trackAnalyticsEvent('lamp_added', {
      lamp_id: lamp.id,
      x: lamp.x,
      y: lamp.y,
    });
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
    await trackAnalyticsEvent('lamp_removed', {
      lamp_id: lampId,
    });
  }, []);

  const addRoom = useCallback(async (room) => {
    setRooms((prev) => [...prev, room]);
    await upsertRoom(room);
    await trackAnalyticsEvent('room_added', {
      room_id: room.id,
      x: room.x,
      y: room.y,
      width: room.width,
      height: room.height,
    });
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
    await trackAnalyticsEvent('room_removed', {
      room_id: roomId,
    });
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
