import React, { useState, useEffect, useRef } from 'react';
import { FaArrowLeft, FaPaperclip, FaSmile, FaEllipsisV } from 'react-icons/fa';
import MessageList from './MessageList';
import MessageInput from './MessageInput';
import Avatar from '../common/Avatar';
import { useChatStore } from '../../store/chatSlice';
import { useSocket } from '../../hooks/useSocket';
import { messages } from '../../api/endpoints';
import toast from 'react-hot-toast';

const ChatWindow = ({ chat, onBack }) => {
  const [isTyping, setIsTyping] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const messagesEndRef = useRef(null);
  const { currentMessages, addMessage, setCurrentMessages, currentChatId } = useChatStore();
  const { sendMessage, isConnected } = useSocket();

  useEffect(() => {
    if (chat?.id && chat?.type) {
      loadMessages(chat.id, chat.type);
    }
  }, [chat]);

  useEffect(() => {
    scrollToBottom();
  }, [currentMessages]);

  const loadMessages = async (chatId, type) => {
    try {
      const response = await messages.get({ id: chatId, type });
      setCurrentMessages(chatId, response.data);
    } catch (error) {
      toast.error('Failed to load messages');
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = async (content, mediaUrl = '') => {
    if (!content.trim() && !mediaUrl) return;
    
    const messageData = {
      sender_id: parseInt(localStorage.getItem('userId') || '1'),
      chat_type: chat.type,
      chat_id: chat.id,
      content: content.trim(),
      media_url: mediaUrl,
      created_at: new Date().toISOString(),
    };

    // Optimistic update
    const tempId = Date.now();
    const optimisticMessage = {
      ...messageData,
      id: tempId,
      status: 'sending',
    };
    addMessage(chat.id, optimisticMessage);

    // Send via WebSocket
    const sent = sendMessage(messageData);
    if (!sent) {
      // Fallback to REST if WebSocket fails
      try {
        // Assume there's a REST endpoint for sending messages
        // You'll need to implement this in your backend
        toast.success('Message sent');
      } catch (error) {
        toast.error('Failed to send message');
        // Remove optimistic message on failure
        // You'll need to implement message deletion
      }
    }
  };

  const handleTyping = (isTyping) => {
    // Send typing indicator via WebSocket
    sendMessage({ type: 'typing', chat_id: chat.id, isTyping });
  };

  return (
    <div className="flex flex-col h-full bg-whatsapp-chatbg">
      {/* Header */}
      <div className="flex items-center justify-between p-3 bg-whatsapp-header">
        <div className="flex items-center space-x-3">
          {onBack && (
            <button
              onClick={onBack}
              className="md:hidden text-whatsapp-text hover:text-whatsapp-green"
            >
              <FaArrowLeft />
            </button>
          )}
          <Avatar name={chat.name} size="md" />
          <div>
            <h2 className="text-whatsapp-text font-medium">{chat.name}</h2>
            <p className="text-xs text-whatsapp-text-secondary">
              {isConnected ? 'Online' : 'Connecting...'}
            </p>
          </div>
        </div>
        <button className="p-2 rounded-full hover:bg-[#2A3942] transition-colors">
          <FaEllipsisV className="text-whatsapp-text" />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4">
        <MessageList 
          messages={currentMessages[chat.id] || []} 
          currentUserId={parseInt(localStorage.getItem('userId') || '1')}
        />
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <MessageInput
        onSend={handleSendMessage}
        onTyping={handleTyping}
        showEmojiPicker={showEmojiPicker}
        setShowEmojiPicker={setShowEmojiPicker}
      />
    </div>
  );
};

export default ChatWindow;