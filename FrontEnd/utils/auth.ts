import AsyncStorage from '@react-native-async-storage/async-storage';

const TOKEN_KEY = 'auth_token';
const USER_KEY = 'user_data';

export interface UserData {
  id: number;
  username: string;
  email?: string;
  role?: string;
  [key: string]: any;
}

// Store token
export const storeToken = async (token: string) => {
  await AsyncStorage.setItem(TOKEN_KEY, token);
};

// Retrieve token
export const getToken = async (): Promise<string | null> => {
  return await AsyncStorage.getItem(TOKEN_KEY);
};

// Check if user is authenticated
export const isAuthenticated = async (): Promise<boolean> => {
  const token = await getToken();
  return !!token;
};

// Remove token (logout)
export const clearToken = async () => {
  await AsyncStorage.removeItem(TOKEN_KEY);
};

export const removeToken = clearToken;

// Store user data
export const storeUserData = async (user: UserData) => {
  await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
};

// Retrieve user data
export const getUserData = async (): Promise<UserData | null> => {
  const data = await AsyncStorage.getItem(USER_KEY);
  return data ? JSON.parse(data) : null;
};

// Clear user data (logout)
export const clearUserData = async () => {
  await AsyncStorage.removeItem(USER_KEY);
};

// Perform a fetch with Authorization header from stored JWT
export const authenticatedFetch = async (
  url: string,
  init: RequestInit = {}
): Promise<Response> => {
  const token = await getToken();
  const headers = new Headers(init.headers || {});

  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  return fetch(url, { ...init, headers });
};
