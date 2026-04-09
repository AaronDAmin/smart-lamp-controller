/**
 * Sends lamp control commands to ESP32 using simple HTTP GET endpoints:
 * GET /lamp1/on
 * GET /lamp1/off
 */
export const toggleLampOnEsp32 = async (baseUrl, lampId, turnOn) => {
  const endpoint = `${baseUrl}/${lampId}/${turnOn ? 'on' : 'off'}`;
  const response = await fetch(endpoint, {method: 'GET'});
  if (!response.ok) {
    throw new Error(`ESP32 request failed: ${response.status}`);
  }
  return true;
};

const fetchJson = async (url) => {
  const response = await fetch(url, {method: 'GET'});
  if (!response.ok) {
    throw new Error(`ESP32 request failed: ${response.status}`);
  }
  return response.json();
};

export const getAutoStatusFromEsp32 = async (baseUrl) => {
  return fetchJson(`${baseUrl}/auto/status`);
};

export const setAutoEnabledOnEsp32 = async (baseUrl, enabled) => {
  const endpoint = `${baseUrl}/auto/${enabled ? 'on' : 'off'}`;
  return fetchJson(endpoint);
};

export const setAutoConfigOnEsp32 = async (baseUrl, {start, end, threshold}) => {
  const endpoint =
    `${baseUrl}/auto/config?start=${encodeURIComponent(start)}` +
    `&end=${encodeURIComponent(end)}` +
    `&threshold=${encodeURIComponent(threshold)}`;
  return fetchJson(endpoint);
};
