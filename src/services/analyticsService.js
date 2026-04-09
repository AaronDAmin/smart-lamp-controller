import {
  countUnsyncedAnalyticsEvents,
  getAnalyticsDebugSnapshot,
  getAnalyticsLastSuccessAt,
  getOrCreateDeviceId,
  getUnsyncedAnalyticsEvents,
  insertAnalyticsEvent,
  markAnalyticsEventsFailed,
  markAnalyticsEventsSynced,
  setAnalyticsSyncAttempt,
  setAnalyticsSyncSuccess,
} from './localDb';

const ANALYTICS_ENDPOINT = 'https://analytics.wappnet.cc/v1/analytics/events/batch';
const BATCH_SIZE = 100;
const DAILY_SYNC_MS = 24 * 60 * 60 * 1000;

let isFlushing = false;

const shouldDailySync = (lastSuccessAt) => {
  if (!lastSuccessAt) {
    return true;
  }
  const last = new Date(lastSuccessAt).getTime();
  if (Number.isNaN(last)) {
    return true;
  }
  return Date.now() - last >= DAILY_SYNC_MS;
};

const postBatch = async (deviceId, events, debugInfo) => {
  const body = {
    device_id: deviceId,
    schema_version: 1,
    sent_at: new Date().toISOString(),
    debug: debugInfo,
    events: events.map((event) => ({
      id: event.id,
      type: event.eventType,
      created_at: event.createdAt,
      payload: event.payload,
    })),
  };

  const response = await fetch(ANALYTICS_ENDPOINT, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(`analytics_upload_failed_${response.status}`);
  }
};

export const flushAnalyticsIfNeeded = async ({force = false} = {}) => {
  if (isFlushing) {
    return;
  }
  isFlushing = true;
  try {
    const unsyncedCount = await countUnsyncedAnalyticsEvents();
    if (unsyncedCount === 0) {
      return;
    }

    const lastSuccessAt = await getAnalyticsLastSuccessAt();
    const dueByCount = unsyncedCount >= BATCH_SIZE;
    const dueByTime = shouldDailySync(lastSuccessAt);
    const triggerReason = force
      ? 'force'
      : dueByCount
      ? 'threshold_100'
      : dueByTime
      ? 'daily'
      : 'skip';

    if (!force && !dueByCount && !dueByTime) {
      return;
    }

    const deviceId = await getOrCreateDeviceId();
    await setAnalyticsSyncAttempt();

    let remaining = unsyncedCount;
    while (remaining > 0) {
      const batch = await getUnsyncedAnalyticsEvents(BATCH_SIZE);
      if (batch.length === 0) {
        break;
      }
      const snapshot = await getAnalyticsDebugSnapshot();
      const debugInfo = {
        trigger_reason: triggerReason,
        batch_size: batch.length,
        unsynced_before_batch: remaining,
        snapshot,
      };
      try {
        await postBatch(deviceId, batch, debugInfo);
        await markAnalyticsEventsSynced(batch.map((e) => e.id));
        await setAnalyticsSyncSuccess();
      } catch (error) {
        await markAnalyticsEventsFailed(batch.map((e) => e.id), error?.message);
        await insertAnalyticsEvent('analytics_sync_failure', {
          trigger_reason: triggerReason,
          batch_size: batch.length,
          unsynced_before_batch: remaining,
          endpoint: ANALYTICS_ENDPOINT,
          error: error?.message || 'upload_failed',
        });
        break;
      }
      remaining -= batch.length;
    }
  } finally {
    isFlushing = false;
  }
};

export const trackAnalyticsEvent = async (eventType, payload = {}) => {
  await insertAnalyticsEvent(eventType, {
    ...payload,
    tracked_at: new Date().toISOString(),
  });
  await flushAnalyticsIfNeeded();
};
