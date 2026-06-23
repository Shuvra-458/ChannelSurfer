import { api } from './client';

// Auth endpoints
export const auth = {
  register: (data) => api.post('/register', data),
  login: (data) => api.post('/login', data),
  logout: () => api.post('/logout'),
};

// Message endpoints
export const messages = {
  get: (params) => api.get('/messages', { params }),
  send: (data) => api.post('/messages', data),
  uploadMedia: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

// Room endpoints
export const rooms = {
  getAll: () => api.get('/rooms'),
  create: (data) => api.post('/rooms', data),
  join: (roomId) => api.post(`/rooms/${roomId}/join`),
  leave: (roomId) => api.post(`/rooms/${roomId}/leave`),
};
