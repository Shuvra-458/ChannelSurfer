import React, { useState, useRef, useEffect } from 'react';
import { FaPaperclip, FaSmile, FaMicrophone } from 'react-icons/fa';
import EmojiPicker from 'emoji-picker-react';
import { useDropzone } from 'react-dropzone';
import { messages } from '../../api/endpoints';
import toast from 'react-hot-toast';

const MessageInput = ({ onSend, onTyping, showEmojiPicker, setShowEmojiPicker }) => {
  const [message, setMessage] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSend = () => {
    if (message.trim()) {
      onSend(message);
      setMessage('');
      setShowEmojiPicker(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleEmojiClick = (emojiData) => {
    setMessage(prev => prev + emojiData.emoji);
  };

  const onDrop = async (acceptedFiles) => {
    const file = acceptedFiles[0];
    if (file) {
      try {
        const response = await messages.uploadMedia(file);
        const mediaUrl = response.data.url;
        // Send as media message
        onSend('📎 Shared a file', mediaUrl);
        toast.success('Media uploaded successfully');
      } catch (error) {
        toast.error('Failed to upload media');
      }
    }
  };

  const { getRootProps, getInputProps } = useDropzone({
    onDrop,
    maxSize: 10 * 1024 * 1024, // 10MB
    multiple: false,
  });

  const handleTyping = (e) => {
    setMessage(e.target.value);
    onTyping(true);
    clearTimeout(window.typingTimeout);
    window.typingTimeout = setTimeout(() => {
      onTyping(false);
    }, 1000);
  };

  return (
    <div className="flex items-center p-3 bg-whatsapp-header">
      <button
        {...getRootProps()}
        className="p-2 rounded-full hover:bg-[#2A3942] transition-colors"
      >
        <input {...getInputProps()} />
        <FaPaperclip className="text-whatsapp-text-secondary text-xl" />
      </button>

      <button
        onClick={() => setShowEmojiPicker(!showEmojiPicker)}
        className="p-2 rounded-full hover:bg-[#2A3942] transition-colors"
      >
        <FaSmile className="text-whatsapp-text-secondary text-xl" />
      </button>

      <div className="flex-1 mx-2 relative">
        <textarea
          ref={inputRef}
          value={message}
          onChange={handleTyping}
          onKeyPress={handleKeyPress}
          placeholder="Type a message"
          className="w-full bg-whatsapp-input text-whatsapp-text placeholder-whatsapp-text-secondary rounded-lg px-4 py-2 focus:outline-none resize-none"
          rows="1"
          style={{ minHeight: '42px', maxHeight: '120px' }}
        />
        
        {showEmojiPicker && (
          <div className="absolute bottom-full mb-2 right-0">
            <EmojiPicker onEmojiClick={handleEmojiClick} />
          </div>
        )}
      </div>

      <button
        onClick={message.trim() ? handleSend : () => setIsRecording(!isRecording)}
        className={`p-2 rounded-full transition-colors ${
          message.trim() 
            ? 'bg-whatsapp-green hover:bg-whatsapp-green-hover' 
            : 'hover:bg-[#2A3942]'
        }`}
      >
        {message.trim() ? (
          <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
            <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
          </svg>
        ) : (
          <FaMicrophone className="text-whatsapp-text-secondary text-xl" />
        )}
      </button>
    </div>
  );
};

export default MessageInput;