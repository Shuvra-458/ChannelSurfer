import { create } from 'zustand';

export const useChatStore = create((set, get) => ({
  rooms: [],
  currentRoom: null,
  messages: {},
  isLoading: false,
  error: null,

  setRooms: (rooms) => set({ rooms }),
  
  addRoom: (room) => set((state) => ({
    rooms: [...state.rooms, room]
  })),

  setCurrentRoom: (room) => set({ currentRoom: room }),
  
  setMessages: (roomId, messages) => set((state) => ({
    messages: {
      ...state.messages,
      [roomId]: messages
    }
  })),

  addMessage: (roomId, message) => set((state) => {
    const existingMessages = state.messages[roomId] || [];
    // Check for duplicates
    const exists = existingMessages.some(m => m.id === message.id);
    if (exists) return state;
    
    return {
      messages: {
        ...state.messages,
        [roomId]: [...existingMessages, message]
      }
    };
  }),

  clearMessages: (roomId) => set((state) => ({
    messages: {
      ...state.messages,
      [roomId]: []
    }
  })),

  setLoading: (loading) => set({ isLoading: loading }),
  setError: (error) => set({ error }),
  
  clearChats: () => set({
    rooms: [],
    currentRoom: null,
    messages: {},
    error: null
  })
}));
