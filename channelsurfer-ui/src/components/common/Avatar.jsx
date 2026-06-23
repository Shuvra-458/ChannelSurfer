import React from 'react';

const Avatar = ({ name, size = 'md', imageUrl }) => {
  const getInitials = (name) => {
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const getSize = () => {
    switch (size) {
      case 'sm': return 'w-8 h-8 text-sm';
      case 'md': return 'w-12 h-12 text-base';
      case 'lg': return 'w-16 h-16 text-xl';
      default: return 'w-12 h-12 text-base';
    }
  };

  const getColor = (name) => {
    const colors = [
      '#00A884', '#25D366', '#128C7E', '#075E54',
      '#34B7F1', '#1CB5E0', '#28A7E9', '#53BDEA',
      '#E8A13D', '#F39C12', '#E67E22', '#D35400'
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  };

  const bgColor = getColor(name);

  return (
    <div
      className={`${getSize()} rounded-full flex items-center justify-center font-medium text-white flex-shrink-0`}
      style={{ backgroundColor: bgColor }}
    >
      {imageUrl ? (
        <img src={imageUrl} alt={name} className="w-full h-full rounded-full object-cover" />
      ) : (
        getInitials(name)
      )}
    </div>
  );
};

export default Avatar;