import axios from 'axios';

// Get API base URL from environment variable, with fallback to localhost
const getApiBaseUrl = (): string => {
  // Vite uses import.meta.env for environment variables
  // Check for VITE_API_BASE_URL first, then fallback to localhost
  const envUrl = import.meta.env.VITE_API_BASE_URL;
  if (envUrl && typeof envUrl === 'string' && envUrl.trim()) {
    return envUrl.trim();
  }
  
  // Fallback to localhost for development
  return 'http://localhost:8082';
};

// Get admin credentials from environment variables, with fallback
const getAdminCredentials = (): { username: string; password: string } => {
  const username = import.meta.env.VITE_ADMIN_USERNAME || 'admin';
  const password = import.meta.env.VITE_ADMIN_PASSWORD || 'adminpassword';
  return { username, password };
};

const { username, password } = getAdminCredentials();
const apiClient = axios.create({
  baseURL: getApiBaseUrl(),
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Basic ' + btoa(`${username}:${password}`)
  },
});

export default apiClient;
