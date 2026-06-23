import React from 'react';
import Avatar from '../common/Avatar';
import { formatTime } from '../../utils/dateFormatter';

const ChatItem = ({ chat, isSelected, onClick }) => {
  const lastMessage = chat.lastMessage || { content: 'No messages yet', timestamp: null };
  
  return (
    <div
      onClick={onClick}
      className={`flex items-center p-3 cursor-pointer transition-colors ${
        isSelected ? 'bg-[#2A3942]' : 'hover:bg-[#2A3942]'
      }`}
    >
      <Avatar name={chat.name} size="md" />
      
      <div className="flex-1 ml-3 min-w-0">
        <div className="flex justify-between items-center">
          <h3 className="text-whatsapp-text font-medium truncate">{chat.name}</h3>
          {lastMessage.timestamp && (
            <span className="text-xs text-whatsapp-text-secondary">
              {formatTime(lastMessage.timestamp)}
            </span>
          )}
        </div>
        <p className="text-sm text-whatsapp-text-secondary truncate">
          {lastMessage.content}
        </p>
      </div>
    </div>
  );
};

export default ChatItem;