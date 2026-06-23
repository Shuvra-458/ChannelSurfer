import React from 'react';
import MessageBubble from './MessageBubble';

const MessageList = ({ messages, currentUserId }) => {
  if (messages.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-whatsapp-text-secondary">
        <p>No messages yet. Start the conversation!</p>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      {messages.map((message, index) => {
        const isOwn = message.sender_id === currentUserId;
        const showDate = index === 0 || 
          new Date(message.created_at).getDate() !== new Date(messages[index - 1].created_at).getDate();
        
        return (
          <React.Fragment key={message.id || index}>
            {showDate && (
              <div className="flex justify-center my-4">
                <span className="text-xs bg-[#1F2C33] text-whatsapp-text-secondary px-3 py-1 rounded-full">
                  {new Date(message.created_at).toLocaleDateString('en-US', { 
                    weekday: 'long', 
                    month: 'long', 
                    day: 'numeric' 
                  })}
                </span>
              </div>
            )}
            <MessageBubble message={message} isOwn={isOwn} />
          </React.Fragment>
        );
      })}
    </div>
  );
};

export default MessageList;