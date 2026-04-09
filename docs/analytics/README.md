# Analytics API — SmartLight Home

The app collects anonymous usage events (lamp toggles, room changes, errors) and uploads them in batches to a configurable HTTP endpoint.

## Endpoint

```
POST https://analytics.wappnet.cc/v1/analytics/events/batch
Content-Type: application/json
```

Replace the endpoint in `src/services/analyticsService.js` to use your own server.

## Batch Schema

See [`analytics-batch-v1.schema.json`](analytics-batch-v1.schema.json) for the full JSON Schema (draft 2020-12).

### Top-level fields

| Field | Type | Description |
|-------|------|-------------|
| `device_id` | string | Unique device identifier (generated on first launch) |
| `schema_version` | integer | Always `1` |
| `sent_at` | ISO 8601 datetime | When the batch was sent |
| `debug` | object | Diagnostic info about the sync |
| `events` | array | List of events (1–1000 per batch) |

### Event fields

| Field | Type | Description |
|-------|------|-------------|
| `id` | string | Unique event ID (`evt_<timestamp>_<random>`) |
| `type` | string | Snake_case event name (e.g. `lamp_toggled`) |
| `created_at` | ISO 8601 datetime | When the event was recorded locally |
| `payload` | object | Event-specific data |

## Tracked Event Types

| Event | Payload fields |
|-------|---------------|
| `lamp_toggled` | `lamp_id`, `state_from`, `state_to`, `source` |
| `lamp_added` | `lamp_id`, `x`, `y` |
| `lamp_removed` | `lamp_id` |
| `lamp_toggle_queued` | `lamp_id`, `target_state`, `error` |
| `pending_command_synced` | `lamp_id`, `target_state` |
| `pending_command_failed` | `lamp_id`, `target_state`, `error` |
| `room_added` | `room_id`, `x`, `y`, `width`, `height` |
| `room_removed` | `room_id` |
| `esp32_base_url_updated` | `base_url` |
| `auto_mode_toggled` | `auto_enabled`, `source` |
| `auto_config_updated` | `start_hour`, `end_hour`, `darkness_threshold` |
| `settings_base_url_saved` | `base_url` |
| `analytics_sync_failure` | `trigger_reason`, `batch_size`, `error` |

## Upload Triggers

Batches are uploaded when:
- The local queue reaches **100 unsynced events**
- **24 hours** have passed since the last successful upload
- Forced on app boot (`force: true`)

Failed batches increment a retry counter but are not automatically retried — they will be included in the next triggered batch.

## Examples

- [`example-batch-request.json`](example-batch-request.json) — sample POST body
- [`example-success-response.json`](example-success-response.json) — expected 2xx response
- [`example-error-responses.json`](example-error-responses.json) — error response examples
