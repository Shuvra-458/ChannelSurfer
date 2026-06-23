import React, { useState, useEffect, useRef } from 'react';
import { FaUser, FaTimes, FaCamera, FaEdit, FaSignOutAlt, FaWhatsapp, FaCheckCircle, FaSpinner, FaUpload } from 'react-icons/fa';
import { useAuth } from '../../hooks/useAuth';
import { api } from '../../api/client';
import toast from 'react-hot-toast';

const Profile = ({ onClose }) => {
  const { user, logout, setUser } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [profilePic, setProfilePic] = useState('');
  const [status, setStatus] = useState('Available');
  const [about, setAbout] = useState('Hey there! I am using ChannelSurfer');
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [uploadingPic, setUploadingPic] = useState(false);
  const fileInputRef = useRef(null);

  const statusOptions = ['Available', 'Busy', 'Away', 'Do Not Disturb'];

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const response = await api.get('/profile');
      const profileData = response.data;
      setUsername(profileData.username || user?.username || '');
      setProfilePic(profileData.profile_pic || '');
      setLoading(false);
    } catch (error) {
      console.error('Failed to fetch profile:', error);
      setUsername(user?.username || '');
      setLoading(false);
    }
  };

  const getInitials = (name) => {
    if (!name) return '?';
    return name
      .split(' ')
      .map(word => word[0])
      .toUpperCase()
      .slice(0, 2);
  };

  const getStatusColor = (status) => {
    switch(status) {
      case 'Available': return 'text-green-500';
      case 'Busy': return 'text-red-500';
      case 'Away': return 'text-yellow-500';
      case 'Do Not Disturb': return 'text-red-700';
      default: return 'text-green-500';
    }
  };

  const getStatusDot = (status) => {
    switch(status) {
      case 'Available': return '🟢';
      case 'Busy': return '🔴';
      case 'Away': return '🟡';
      case 'Do Not Disturb': return '⛔';
      default: return '🟢';
    }
  };

  const handleProfilePicUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    // Validate file type
    const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      toast.error('Please upload a valid image (JPEG, PNG, GIF, WEBP)');
      return;
    }

    // Validate file size (5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size should be less than 5MB');
      return;
    }

    const formData = new FormData();
    formData.append('profile_pic', file);

    try {
      setUploadingPic(true);
      const response = await api.post('/profile/picture', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      const profilePicUrl = response.data.url;
      setProfilePic(profilePicUrl);
      
      // Update user in localStorage
      const updatedUser = { ...user, profile_pic: profilePicUrl };
      localStorage.setItem('user', JSON.stringify(updatedUser));
      setUser(updatedUser);
      
      toast.success('Profile picture updated successfully!');
    } catch (error) {
      console.error('Upload failed:', error);
      toast.error(error.response?.data?.error || 'Failed to upload profile picture');
    } finally {
      setUploadingPic(false);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleUpdateProfile = async () => {
    if (password && password !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    if (password && password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }

    try {
      setUpdating(true);
      const updateData = {};
      if (username && username !== user?.username) {
        updateData.username = username;
      }
      if (password) {
        updateData.password = password;
      }

      if (Object.keys(updateData).length === 0) {
        toast.info('No changes to update');
        setIsEditing(false);
        setUpdating(false);
        return;
      }

      const response = await api.put('/profile', updateData);
      
      // Update user in localStorage and context
      const updatedUser = response.data.user;
      // Preserve profile picture
      if (profilePic) {
        updatedUser.profile_pic = profilePic;
      }
      localStorage.setItem('user', JSON.stringify(updatedUser));
      setUser(updatedUser);
      
      toast.success('Profile updated successfully!');
      setIsEditing(false);
      setPassword('');
      setConfirmPassword('');
    } catch (error) {
      console.error('Update failed:', error);
      toast.error(error.response?.data?.error || 'Failed to update profile');
    } finally {
      setUpdating(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    if (onClose) onClose();
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50">
        <div className="bg-whatsapp-sidebar rounded-lg p-8">
          <div className="flex items-center justify-center space-x-3">
            <FaSpinner className="text-whatsapp-green text-3xl animate-spin" />
            <span className="text-whatsapp-text">Loading profile...</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4">
      <div className="bg-whatsapp-sidebar rounded-lg shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto animate-fade-in">
        {/* Header */}
        <div className="bg-whatsapp-header p-4 rounded-t-lg flex items-center justify-between sticky top-0 z-10">
          <h2 className="text-xl font-semibold text-whatsapp-text">Profile</h2>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-[#2A3942] transition-colors"
          >
            <FaTimes className="text-whatsapp-text" />
          </button>
        </div>

        {/* Avatar Section with Upload */}
        <div className="flex flex-col items-center p-6 border-b border-[#2A3942] bg-gradient-to-b from-whatsapp-green/5 to-transparent">
          <div className="relative group">
            {profilePic ? (
              <img 
                src={profilePic} 
                alt="Profile" 
                className="w-28 h-28 rounded-full object-cover shadow-lg"
              />
            ) : (
              <div className="w-28 h-28 rounded-full bg-whatsapp-green flex items-center justify-center text-white text-4xl font-bold shadow-lg">
                {getInitials(username || user?.username)}
              </div>
            )}
            <label 
              htmlFor="profilePicInput"
              className={`absolute bottom-0 right-0 bg-whatsapp-green p-2.5 rounded-full hover:bg-whatsapp-green-hover transition-all transform hover:scale-105 shadow-lg cursor-pointer ${
                uploadingPic ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            >
              {uploadingPic ? (
                <FaSpinner className="text-white text-sm animate-spin" />
              ) : (
                <FaCamera className="text-white text-sm" />
              )}
            </label>
            <input
              ref={fileInputRef}
              id="profilePicInput"
              type="file"
              accept="image/*"
              onChange={handleProfilePicUpload}
              className="hidden"
              disabled={uploadingPic}
            />
          </div>
          <h3 className="text-whatsapp-text font-semibold text-xl mt-4">
            {username || user?.username || 'User'}
          </h3>
          <div className="flex items-center mt-1">
            <span className={`${getStatusColor(status)} mr-2 text-lg`}>
              {getStatusDot(status)}
            </span>
            <p className="text-sm text-whatsapp-text-secondary">{status}</p>
          </div>
          {uploadingPic && (
            <p className="text-xs text-whatsapp-text-secondary mt-2">Uploading...</p>
          )}
          <button
            onClick={() => fileInputRef.current?.click()}
            className="mt-2 text-xs text-whatsapp-green hover:underline"
          >
            <FaUpload className="inline mr-1" />
            Change Profile Picture
          </button>
        </div>

        {/* User Info */}
        <div className="p-6 space-y-5">
          {/* Username */}
          <div>
            <label className="text-xs text-whatsapp-text-secondary font-medium uppercase tracking-wider flex items-center">
              <FaUser className="mr-2" /> Username
            </label>
            <div className="mt-1">
              {isEditing ? (
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-whatsapp-input text-whatsapp-text rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-whatsapp-green transition-all"
                  placeholder="Enter username"
                />
              ) : (
                <p className="text-whatsapp-text text-lg font-medium">{username || user?.username || 'Not set'}</p>
              )}
            </div>
          </div>

          {/* Password Change (only in edit mode) */}
          {isEditing && (
            <>
              <div>
                <label className="text-xs text-whatsapp-text-secondary font-medium uppercase tracking-wider">
                  New Password (optional)
                </label>
                <div className="mt-1">
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-whatsapp-input text-whatsapp-text rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-whatsapp-green transition-all"
                    placeholder="Enter new password (min 6 chars)"
                    minLength="6"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs text-whatsapp-text-secondary font-medium uppercase tracking-wider">
                  Confirm Password
                </label>
                <div className="mt-1">
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full bg-whatsapp-input text-whatsapp-text rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-whatsapp-green transition-all"
                    placeholder="Confirm new password"
                  />
                </div>
              </div>
            </>
          )}

          {/* Status */}
          <div>
            <label className="text-xs text-whatsapp-text-secondary font-medium uppercase tracking-wider flex items-center">
              <span className="mr-2">●</span> Status
            </label>
            <div className="mt-1">
              {isEditing ? (
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full bg-whatsapp-input text-whatsapp-text rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-whatsapp-green transition-all"
                >
                  {statusOptions.map(opt => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              ) : (
                <div className="flex items-center">
                  <span className={`${getStatusColor(status)} mr-2 text-xl`}>
                    {getStatusDot(status)}
                  </span>
                  <span className="text-whatsapp-text text-lg font-medium">{status}</span>
                </div>
              )}
            </div>
          </div>

          {/* About */}
          <div>
            <label className="text-xs text-whatsapp-text-secondary font-medium uppercase tracking-wider">
              About
            </label>
            <div className="mt-1">
              {isEditing ? (
                <textarea
                  value={about}
                  onChange={(e) => setAbout(e.target.value)}
                  rows="3"
                  className="w-full bg-whatsapp-input text-whatsapp-text rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-whatsapp-green transition-all resize-none"
                  placeholder="Write something about yourself..."
                />
              ) : (
                <p className="text-whatsapp-text text-base leading-relaxed">{about}</p>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex space-x-3 pt-2">
            {isEditing ? (
              <>
                <button
                  onClick={() => {
                    setIsEditing(false);
                    setPassword('');
                    setConfirmPassword('');
                  }}
                  className="flex-1 px-4 py-2.5 border border-[#2A3942] text-whatsapp-text rounded-lg hover:bg-[#2A3942] transition-colors font-medium"
                  disabled={updating}
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpdateProfile}
                  disabled={updating}
                  className="flex-1 bg-whatsapp-green hover:bg-whatsapp-green-hover text-white font-semibold py-2.5 px-4 rounded-lg transition-all transform hover:scale-105 disabled:opacity-50 disabled:hover:scale-100 flex items-center justify-center"
                >
                  {updating ? (
                    <FaSpinner className="animate-spin" />
                  ) : (
                    <>
                      <FaCheckCircle className="mr-2" />
                      Save Changes
                    </>
                  )}
                </button>
              </>
            ) : (
              <button
                onClick={() => setIsEditing(true)}
                className="w-full bg-whatsapp-green hover:bg-whatsapp-green-hover text-white font-semibold py-2.5 px-4 rounded-lg transition-all transform hover:scale-105 flex items-center justify-center"
              >
                <FaEdit className="mr-2" />
                Edit Profile
              </button>
            )}
          </div>

          {/* Divider */}
          <div className="border-t border-[#2A3942] pt-4">
            {/* Logout Button */}
            <button
              onClick={handleLogout}
              className="w-full bg-red-500 hover:bg-red-600 text-white font-semibold py-2.5 px-4 rounded-lg transition-all transform hover:scale-105 flex items-center justify-center"
            >
              <FaSignOutAlt className="mr-2" />
              Logout
            </button>
          </div>

          {/* App Info */}
          <div className="text-center pt-2">
            <p className="text-xs text-whatsapp-text-secondary">
              <FaWhatsapp className="inline-block mr-1 text-whatsapp-green" />
              ChannelSurfer v1.0.0
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
