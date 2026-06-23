import React from 'react';
import { FaCheck, FaCheckDouble } from 'react-icons/fa';
import { formatTime } from '../../utils/dateFormatter';

const MessageBubble = ({ message, isOwn }) => {
  const hasMedia = message.media_url && message.media_url.length > 0;

  return (
    <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
      <div className={isOwn ? 'chat-bubble-sent' : 'chat-bubble-received'}>
        {hasMedia && (
          <div className="mb-2">
            {message.media_url.match(/\.(jpeg|jpg|gif|png)$/) ? (
              <img 
                src={message.media_url} 
                alt="Media" 
                className="rounded-lg max-w-full max-h-60 object-cover"
              />
            ) : (
              <a 
                href={message.media_url} 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-whatsapp-green hover:underline"
              >
                📎 Attachment
              </a>
            )}
          </div>
        )}
        
        <p className="text-whatsapp-text whitespace-pre-wrap break-words">
          {message.content}
        </p>
        
        <div className="flex items-center justify-end space-x-1 mt-1">
          <span className="text-xs text-whatsapp-text-secondary">
            {formatTime(message.created_at)}
          </span>
          {isOwn && (
            <span className="text-xs">
              {message.status === 'read' ? (
                <FaCheckDouble className="text-whatsapp-green" />
              ) : message.status === 'delivered' ? (
                <FaCheckDouble className="text-whatsapp-text-secondary" />
              ) : message.status === 'sending' ? (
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
};

export default MessageBubble;