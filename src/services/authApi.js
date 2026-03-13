import axios from 'axios';

const API_BASE = (typeof import.meta !== 'undefined' ? import.meta.env.VITE_API_BASE_URL : undefined) || process.env.REACT_APP_API_BASE_URL || 'https://communication.edulab.in';
const API_URL = `${API_BASE}/api/api/dashboard`;

export const login = async (email, password) => {
  const response = await axios.post(`${API_URL}/login`, { email, password });
  return response.data;
};

export const register = async (name, email, password) => {
  const response = await axios.post(`${API_URL}/register`, { name, email, password });
  return response.data;
};

export const logout = async (refreshToken) => {
  await axios.post(`${API_URL}/logout`, { refreshToken });
};
