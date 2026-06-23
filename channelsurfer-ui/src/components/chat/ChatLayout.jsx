import React, { useState, useEffect, useRef, useCallback } from 'react';
import { FaWhatsapp, FaPlus, FaUser, FaUsers, FaSignOutAlt, FaCheck, FaCheckDouble, FaUserCircle } from 'react-icons/fa';
import toast from 'react-hot-toast';
import { rooms, messages } from '../../api/endpoints';
import { useSocket } from '../../hooks/useSocket';
import { useAuth } from '../../hooks/useAuth';
import { useChatStore } from '../../store/chatSlice';
import Profile from '../profile/Profile';
import dayjs from 'dayjs';

const ChatLayout = () => {
  const { logout, user } = useAuth();
  const { 
    rooms: chatRooms, 
    currentRoom, 
    messages: chatMessages,
    setRooms,
    setCurrentRoom,
    setMessages,
    addMessage,
    isLoading,
    setLoading 
  } = useChatStore();
  
  const [showCreateRoom, setShowCreateRoom] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [messageInput, setMessageInput] = useState('');
  const [newRoomName, setNewRoomName] = useState('');
  const [typingUsers, setTypingUsers] = useState({});
  const messagesEndRef = useRef(null);
  const { isConnected, sendMessage, sendTyping, joinRoom, onMessage } = useSocket();

  // Load rooms on mount
  useEffect(() => {
    loadRooms();
  }, []);

  // Scroll to bottom when messages change
  useEffect(() => {
    scrollToBottom();
  }, [chatMessages, currentRoom]);

  // Listen for WebSocket messages
  useEffect(() => {
    const handleNewMessage = (data) => {
      if (data.type === 'message' && currentRoom && data.chat_id === currentRoom.id) {
        addMessage(currentRoom.id, {
          id: data.id || Date.now(),
          content: data.content,
          sender_id: data.sender_id,
          created_at: data.created_at || new Date().toISOString(),
          status: 'delivered'
        });
        toast.info(`New message from ${data.sender_username || 'Unknown'}`);
      }
    };

    if (onMessage) {
      onMessage(handleNewMessage);
    }

    return () => {
      if (onMessage) {
        onMessage(null);
      }
    };
  }, [currentRoom, addMessage, onMessage]);

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const loadRooms = async () => {
    try {
      setLoading(true);
      const response = await rooms.getAll();
      console.log('Rooms loaded:', response.data);
      setRooms(response.data);
      
      if (response.data.length > 0 && !currentRoom) {
        setCurrentRoom(response.data[0]);
        loadMessages(response.data[0].id);
      }
    } catch (error) {
      console.error('Failed to load rooms:', error);
      toast.error('Failed to load rooms');
    } finally {
      setLoading(false);
    }
  };

  const loadMessages = async (roomId) => {
    try {
      const response = await messages.get({ id: roomId, type: 'group' });
      console.log('Messages loaded:', response.data);
      setMessages(roomId, response.data);
    } catch (error) {
      console.error('Failed to load messages:', error);
      toast.error('Failed to load messages');
    }
  };

  const handleRoomSelect = (room) => {
    setCurrentRoom(room);
    loadMessages(room.id);
    joinRoom(room.id);
  };

  const handleCreateRoom = async () => {
    if (!newRoomName || newRoomName.length < 3) {
      toast.error('Room name must be at least 3 characters');
      return;
    }

    try {
      const response = await rooms.create({ name: newRoomName });
      const newRoom = response.data.room;
      setRooms([...chatRooms, newRoom]);
      setShowCreateRoom(false);
      setNewRoomName('');
      toast.success(`Room "${newRoomName}" created!`);
      
      setCurrentRoom(newRoom);
      setMessages(newRoom.id, []);
      joinRoom(newRoom.id);
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to create room');
    }
  };

  const handleJoinRoom = async (roomId) => {
    try {
      await rooms.join(roomId);
      toast.success('Joined room successfully!');
      loadRooms();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to join room');
    }
  };

  const handleLeaveRoom = async (roomId) => {
    try {
      await rooms.leave(roomId);
      toast.success('Left room successfully');
      loadRooms();
      if (currentRoom?.id === roomId) {
        setCurrentRoom(null);
      }
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to leave room');
    }
  };

  const handleSendMessage = async () => {
    if (!messageInput.trim()) {
      toast.error('Please enter a message');
      return;
    }
    
    if (!currentRoom) {
      toast.error('Select a chat first');
      return;
    }

    const messageContent = messageInput.trim();
    const messageData = {
      type: 'message',
      chat_type: 'group',
      chat_id: currentRoom.id,
      content: messageContent,
      media_url: '',
      sender_id: parseInt(localStorage.getItem('userId') || '1'),
      created_at: new Date().toISOString()
    };

    try {
      const tempId = Date.now();
      const optimisticMessage = {
        id: tempId,
        content: messageContent,
        sender_id: messageData.sender_id,
        created_at: new Date().toISOString(),
        status: 'sending'
      };
      addMessage(currentRoom.id, optimisticMessage);
      setMessageInput('');
      scrollToBottom();

      const wsSent = sendMessage(messageData);
      
      if (wsSent) {
        console.log('Message sent via WebSocket');
      } else {
        const response = await messages.send(messageData);
        console.log('Message sent via REST:', response.data);
        const messages = chatMessages[currentRoom.id] || [];
        const updatedMessages = messages.map(msg => 
          msg.id === tempId ? { ...msg, id: response.data.id, status: 'sent' } : msg
        );
        setMessages(currentRoom.id, updatedMessages);
      }
    } catch (error) {
      console.error('Failed to send message:', error);
      toast.error('Failed to send message');
      const messages = chatMessages[currentRoom.id] || [];
      const updatedMessages = messages.filter(msg => msg.id !== tempId);
      setMessages(currentRoom.id, updatedMessages);
    }
  };

  const handleTyping = (isTyping) => {
    if (currentRoom) {
      sendTyping(currentRoom.id, isTyping);
    }
  };

  const formatMessageTime = (timestamp) => {
    if (!timestamp) return 'Invalid Date';
    try {
      return dayjs(timestamp).format('h:mm A');
    } catch (error) {
      return 'Invalid Date';
    }
  };

  const currentUserId = parseInt(localStorage.getItem('userId') || '1');

  // Get user initials for avatar
  const getUserInitials = (username) => {
    if (!username) return '?';
    return username.charAt(0).toUpperCase();
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-whatsapp-bg">
        <div className="text-whatsapp-text">Loading chats...</div>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-screen bg-whatsapp-bg">
      {/* Sidebar */}
      <div className="w-[400px] bg-whatsapp-sidebar border-r border-[#2A3942] flex flex-col">
        <div className="p-4 bg-whatsapp-header flex justify-between items-center">
          <div className="flex items-center space-x-3">
            {/* Profile Avatar Button */}
            <button 
              onClick={() => setShowProfile(true)}
              className="w-10 h-10 rounded-full bg-whatsapp-green hover:bg-whatsapp-green-hover flex items-center justify-center text-white font-bold transition-colors overflow-hidden"
              title="View Profile"
            >
              {user?.profile_pic ? (
                <img 
                  src={user.profile_pic} 
                  alt="Profile" 
                  className="w-full h-full object-cover"
                />
              ) : (
                getUserInitials(user?.username)
              )}
            </button>
            <div>
              <h1 className="text-xl font-semibold text-whatsapp-text">ChannelSurfer</h1>
              <p className="text-xs text-whatsapp-text-secondary">
                {isConnected ? '🟢 Online' : '🔴 Offline'}
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <button 
              onClick={() => setShowCreateRoom(true)}
              className="p-2 rounded-full hover:bg-[#2A3942] transition-colors"
              title="Create Room"
            >
              <FaPlus className="text-whatsapp-text" />
            </button>
            <button 
              onClick={() => setShowProfile(true)}
              className="p-2 rounded-full hover:bg-[#2A3942] transition-colors"
              title="Profile"
            >
              <FaUserCircle className="text-whatsapp-text text-xl" />
            </button>
          </div>
        </div>
        
        <div className="p-3">
          <input
            type="text"
            placeholder="Search chats"
            className="w-full bg-whatsapp-input text-whatsapp-text placeholder-whatsapp-text-secondary rounded-lg px-4 py-2 focus:outline-none focus:ring-1 focus:ring-whatsapp-green"
          />
        </div>
        
        <div className="flex-1 overflow-y-auto">
          {chatRooms.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-whatsapp-text-secondary p-4">
              <p>No rooms available</p>
              <p className="text-sm mt-1">Click the + button to create a room</p>
            </div>
          ) : (
            chatRooms.map(room => (
              <div 
                key={room.id} 
                className={`p-3 hover:bg-[#2A3942] cursor-pointer flex items-center justify-between transition-colors ${
                  currentRoom?.id === room.id ? 'bg-[#2A3942]' : ''
                }`}
              >
                <div 
                  className="flex items-center flex-1"
                  onClick={() => handleRoomSelect(room)}
                >
                  <div className="w-10 h-10 rounded-full bg-whatsapp-green flex items-center justify-center text-white font-bold">
                    <FaUsers />
                  </div>
                  <div className="ml-3 flex-1">
                    <h3 className="text-whatsapp-text">{room.name}</h3>
                    <p className="text-sm text-whatsapp-text-secondary">
                      {room.members?.length || 0} members
                    </p>
                  </div>
                </div>
                <div className="flex space-x-1">
                  <button
                    onClick={() => handleJoinRoom(room.id)}
                    className="text-xs bg-whatsapp-green hover:bg-whatsapp-green-hover text-white px-2 py-1 rounded"
                  >
                    Join
                  </button>
                  <button
                    onClick={() => handleLeaveRoom(room.id)}
                    className="text-xs bg-red-500 hover:bg-red-600 text-white px-2 py-1 rounded"
                  >
                    Leave
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
      
      {/* Chat Window */}
      <div className="flex-1 flex flex-col bg-whatsapp-chatbg">
        {currentRoom ? (
          <>
            <div className="p-4 bg-whatsapp-header flex items-center justify-between border-b border-[#2A3942]">
              <div className="flex items-center">
                <div className="w-10 h-10 rounded-full bg-whatsapp-green flex items-center justify-center text-white font-bold">
                  <FaUsers />
                </div>
                <div className="ml-3">
                  <h2 className="text-whatsapp-text font-semibold">{currentRoom.name}</h2>
                  <p className="text-xs text-whatsapp-text-secondary">
                    {isConnected ? '🟢 Online' : '🔴 Offline'} • {currentRoom.members?.length || 0} members
                  </p>
                </div>
              </div>
              <button
                onClick={() => handleLeaveRoom(currentRoom.id)}
                className="text-sm bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded"
              >
                Leave Room
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {(chatMessages[currentRoom.id] || []).length > 0 ? (
                chatMessages[currentRoom.id].map((msg, idx) => {
                  const isOwn = msg.sender_id === currentUserId;
                  return (
                    <div 
                      key={msg.id || idx} 
                      className={`mb-3 flex ${isOwn ? 'justify-end' : 'justify-start'} message-enter`}
                    >
                      <div className={`max-w-[70%] px-4 py-2 rounded-lg ${
                        isOwn 
                          ? 'bg-whatsapp-bubble text-whatsapp-text' 
                          : 'bg-whatsapp-bubble-received text-whatsapp-text'
                      }`}>
                        <p className="break-words">{msg.content}</p>
                        <div className="flex items-center justify-end space-x-1 mt-1">
                          <span className="text-xs text-whatsapp-text-secondary">
                            {formatMessageTime(msg.created_at)}
                          </span>
                          {isOwn && (
                            <span className="text-xs">
                              {msg.status === 'read' ? (
                                <FaCheckDouble className="text-whatsapp-green" />
                              ) : msg.status === 'delivered' || msg.status === 'sent' ? (
                                <FaCheckDouble className="text-whatsapp-text-secondary" />
                              ) : msg.status === 'sending' ? (
                                <span className="text-whatsapp-text-secondary">✓</span>
                              ) : (
                                <FaCheck className="text-whatsapp-text-secondary" />
                              )}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="flex items-center justify-center h-full text-whatsapp-text-secondary">
                  <div className="text-center">
                    <p>💬 No messages yet</p>
                    <p className="text-sm mt-1">Start the conversation!</p>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="p-4 bg-whatsapp-header border-t border-[#2A3942]">
              <div className="flex items-center">
                <input
                  type="text"
                  value={messageInput}
                  onChange={(e) => {
                    setMessageInput(e.target.value);
                    handleTyping(true);
                    clearTimeout(window.typingTimeout);
                    window.typingTimeout = setTimeout(() => handleTyping(false), 1000);
                  }}
                  onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                  placeholder={isConnected ? "Type a message" : "Connecting..."}
                  className="flex-1 bg-whatsapp-input text-whatsapp-text placeholder-whatsapp-text-secondary rounded-lg px-4 py-2 focus:outline-none focus:ring-1 focus:ring-whatsapp-green"
                  disabled={!isConnected}
                />
                <button 
                  onClick={handleSendMessage}
                  className="ml-2 p-2 bg-whatsapp-green hover:bg-whatsapp-green-hover rounded-lg transition-colors disabled:opacity-50"
                  disabled={!messageInput.trim() || !isConnected}
                >
                  <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
                  </svg>
                </button>
              </div>
              <div className="mt-1 flex justify-between">
                <span className="text-xs text-whatsapp-text-secondary">
                  {isConnected ? '✅ Connected' : '⏳ Connecting...'}
                </span>
                <span className="text-xs text-whatsapp-text-secondary">
                  {chatMessages[currentRoom.id]?.length || 0} messages
                </span>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <FaWhatsapp className="text-whatsapp-green text-6xl mx-auto mb-4" />
              <h2 className="text-2xl font-light text-whatsapp-text">ChannelSurfer</h2>
              <p className="text-whatsapp-text-secondary">Select a room to start messaging</p>
              <button 
                onClick={() => setShowCreateRoom(true)}
                className="mt-4 bg-whatsapp-green hover:bg-whatsapp-green-hover text-white font-semibold py-2 px-6 rounded-lg transition-colors"
              >
                Create a Room
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Create Room Modal */}
      {showCreateRoom && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-whatsapp-sidebar rounded-lg shadow-xl w-full max-w-md">
            <div className="p-4 border-b border-[#2A3942]">
              <h2 className="text-xl font-semibold text-whatsapp-text">Create New Room</h2>
              <p className="text-sm text-whatsapp-text-secondary">Public rooms are visible to all users</p>
            </div>
            <div className="p-6">
              <input
                type="text"
                value={newRoomName}
                onChange={(e) => setNewRoomName(e.target.value)}
                placeholder="Enter room name (min 3 characters)"
                className="w-full bg-whatsapp-input text-whatsapp-text placeholder-whatsapp-text-secondary rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-whatsapp-green"
                onKeyPress={(e) => e.key === 'Enter' && handleCreateRoom()}
                autoFocus
              />
              <div className="flex space-x-3 mt-4">
                <button
                  onClick={() => {
                    setShowCreateRoom(false);
                    setNewRoomName('');
                  }}
                  className="flex-1 px-4 py-2 border border-[#2A3942] text-whatsapp-text rounded-lg hover:bg-[#2A3942] transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateRoom}
                  className="flex-1 bg-whatsapp-green hover:bg-whatsapp-green-hover text-white font-semibold py-2 px-4 rounded-lg transition-colors"
                >
                  Create Room
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Profile Modal */}
      {showProfile && (
        <Profile onClose={() => setShowProfile(false)} />
      )}
    </div>
  );
};

export default ChatLayout;
