import React, { useState } from 'react';
import { FaSearch, FaPlus, FaWhatsapp, FaSignOutAlt } from 'react-icons/fa';
import { useAuth } from '../../hooks/useAuth';
import { useChatStore } from '../../store/chatSlice';
import ChatItem from './ChatItem';
import CreateRoom from '../rooms/CreateRoom';
import toast from 'react-hot-toast';

const Sidebar = ({ onChatSelect, selectedChat }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateRoom, setShowCreateRoom] = useState(false);
  const { logout } = useAuth();
  const { rooms, chats } = useChatStore();

  const filteredChats = chats.filter(chat =>
    chat.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleLogout = async () => {
    try {
      await auth.logout();
      logout();
      toast.success('Logged out successfully');
    } catch (error) {
      toast.error('Logout failed');
    }
  };

  return (
    <div className="flex flex-col h-full bg-whatsapp-sidebar">
      {/* Header */}
      <div className="flex items-center justify-between p-4 bg-whatsapp-header">
        <div className="flex items-center space-x-2">
          <FaWhatsapp className="text-whatsapp-green text-2xl" />
          <h1 className="text-xl font-semibold text-whatsapp-text">ChannelSurfer</h1>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowCreateRoom(true)}
            className="p-2 rounded-full hover:bg-[#2A3942] transition-colors"
          >
            <FaPlus className="text-whatsapp-text" />
          </button>
          <button
            onClick={handleLogout}
            className="p-2 rounded-full hover:bg-[#2A3942] transition-colors"
          >
            <FaSignOutAlt className="text-whatsapp-text" />
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="p-3">
        <div className="relative">
          <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-whatsapp-text-secondary" />
          <input
            type="text"
            placeholder="Search or start new chat"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-whatsapp-input text-whatsapp-text placeholder-whatsapp-text-secondary rounded-lg pl-10 pr-4 py-2 focus:outline-none"
          />
        </div>
      </div>

      {/* Chat List */}
      <div className="flex-1 overflow-y-auto">
        {filteredChats.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-whatsapp-text-secondary p-4">
            <p className="text-center">No chats available</p>
            <p className="text-sm">Create or join a room to start chatting</p>
          </div>
        ) : (
          filteredChats.map((chat) => (
            <ChatItem
              key={chat.id}
              chat={chat}
              isSelected={selectedChat?.id === chat.id}
              onClick={() => onChatSelect(chat)}
            />
          ))
        )}
      </div>

      {/* Create Room Modal */}
      {showCreateRoom && (
        <CreateRoom onClose={() => setShowCreateRoom(false)} />
      )}
    </div>
  );
};

export default Sidebar;