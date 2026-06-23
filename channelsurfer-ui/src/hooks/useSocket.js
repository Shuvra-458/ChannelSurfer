import { useEffect, useRef, useState, useCallback } from 'react';
import { WS_URL } from '../api/client';
import toast from 'react-hot-toast';

export const useSocket = () => {
  const ws = useRef(null);
  const [isConnected, setIsConnected] = useState(false);
  const [messages, setMessages] = useState([]);
  const [typingUsers, setTypingUsers] = useState({});
  const reconnectAttempts = useRef(0);
  const maxReconnectAttempts = 5;
  const messageCallbacks = useRef([]);

  const connect = useCallback(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      console.log('No token available, skipping WebSocket connection');
      return;
    }

    try {
      console.log('Connecting to WebSocket...');
      ws.current = new WebSocket(`${WS_URL}?token=${token}`);

      ws.current.onopen = () => {
        console.log('WebSocket connected successfully');
        setIsConnected(true);
        reconnectAttempts.current = 0;
        toast.success('Connected to chat server');
      };

      ws.current.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          console.log('WebSocket message received:', data);
          
          // Handle different message types
          switch(data.type) {
            case 'message':
              // Notify all registered callbacks
              messageCallbacks.current.forEach(callback => {
                if (callback) callback(data);
              });
              setMessages(prev => [...prev, data]);
              break;
            case 'typing':
              setTypingUsers(prev => ({
                ...prev,
                [data.user_id]: data.is_typing
              }));
              break;
            case 'room_created':
              toast.success(`New room created: ${data.room_name}`);
              break;
            case 'user_joined':
              toast.info(`${data.username} joined the room`);
              break;
            case 'user_left':
              toast.info(`${data.username} left the room`);
              break;
            default:
              console.log('Unknown message type:', data.type);
          }
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };

      ws.current.onclose = (event) => {
        console.log('WebSocket disconnected:', event.code, event.reason);
        setIsConnected(false);
        
        // Attempt to reconnect
        if (reconnectAttempts.current < maxReconnectAttempts) {
          reconnectAttempts.current++;
          const delay = Math.min(1000 * Math.pow(2, reconnectAttempts.current), 30000);
          console.log(`Reconnecting in ${delay}ms (attempt ${reconnectAttempts.current})`);
          setTimeout(connect, delay);
        } else {
          toast.error('Could not reconnect to chat server');
        }
      };

      ws.current.onerror = (error) => {
        console.error('WebSocket error:', error);
        toast.error('Connection error');
      };
    } catch (error) {
      console.error('WebSocket connection failed:', error);
    }
  }, []);

  useEffect(() => {
    connect();
    
    return () => {
      if (ws.current) {
        ws.current.close();
      }
    };
  }, [connect]);

  const sendMessage = useCallback((message) => {
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify(message));
      return true;
    } else {
      console.warn('WebSocket not connected, message not sent');
      return false;
    }
  }, []);

  const sendTyping = useCallback((chatId, isTyping) => {
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({
        type: 'typing',
        chat_id: chatId,
        is_typing: isTyping
      }));
    }
  }, []);

  const joinRoom = useCallback((roomId) => {
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({
        type: 'join_room',
        room_id: roomId
      }));
    }
  }, []);

  const leaveRoom = useCallback((roomId) => {
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({
        type: 'leave_room',
        room_id: roomId
      }));
    }
  }, []);

  const onMessage = useCallback((callback) => {
    if (callback) {
      messageCallbacks.current.push(callback);
    } else {
      messageCallbacks.current = [];
    }
    // Return cleanup function
    return () => {
      messageCallbacks.current = messageCallbacks.current.filter(cb => cb !== callback);
    };
  }, []);

  return { 
    isConnected, 
    messages, 
    sendMessage, 
    sendTyping,
    joinRoom,
    leaveRoom,
    typingUsers,
    onMessage
  };
};
