import { BASE_URL } from '../config/api';

// Simple ping to detect server availability without backend changes
// Tries /actuator/health with a short timeout; if missing but server responds (any status), we treat as up.
export const pingServer = async (timeoutMs = 5000): Promise<boolean> => {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const resp = await fetch(`${BASE_URL}/actuator/health`, {
      method: 'GET',
      signal: controller.signal,
    });

    // If server responds (even 404), it's reachable
    return true;
  } catch (err) {
    // Network error, timeout, or server unreachable
    return false;
  } finally {
    clearTimeout(id);
  }
};


