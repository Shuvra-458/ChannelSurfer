import React, { useState } from 'react';
import { FaTimes } from 'react-icons/fa';
import { rooms } from '../../api/endpoints';
import { useChatStore } from '../../store/chatSlice';
import toast from 'react-hot-toast';

const CreateRoom = ({ onClose }) => {
  const [roomName, setRoomName] = useState('');
  const [loading, setLoading] = useState(false);
  const { addRoom } = useChatStore();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (roomName.length < 3) {
      toast.error('Room name must be at least 3 characters');
      return;
    }

    setLoading(true);
    try {
      const response = await rooms.create({ name: roomName });
      const newRoom = response.data.room;
      addRoom(newRoom);
      toast.success(`Room "${roomName}" created successfully!`);
      onClose();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to create room');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-whatsapp-sidebar rounded-lg shadow-xl w-full max-w-md">
        <div className="flex items-center justify-between p-4 border-b border-[#2A3942]">
          <h2 className="text-xl font-semibold text-whatsapp-text">Create New Room</h2>
          <button
            onClick={onClose}
            className="p-1 rounded-full hover:bg-[#2A3942] transition-colors"
          >
            <FaTimes className="text-whatsapp-text" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          <div className="mb-6">
            <label className="block text-whatsapp-text-secondary text-sm font-medium mb-2">
              Room Name
            </label>
            <input
              type="text"
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              className="input-field w-full"
              placeholder="Enter room name (min 3 characters)"
              required
              minLength="3"
              autoFocus
            />
          </div>

          <div className="flex space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-[#2A3942] text-whatsapp-text rounded-lg hover:bg-[#2A3942] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-whatsapp-green hover:bg-whatsapp-green-hover text-white font-semibold py-2 px-4 rounded-lg transition-colors disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Create Room'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateRoom;