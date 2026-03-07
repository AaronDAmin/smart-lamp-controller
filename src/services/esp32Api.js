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
