import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import 'dayjs/locale/en';

dayjs.extend(relativeTime);
dayjs.locale('en');

export const formatTime = (timestamp) => {
  const date = dayjs(timestamp);
  const now = dayjs();
  
  if (date.isSame(now, 'day')) {
    return date.format('HH:mm');
  } else if (date.isSame(now.subtract(1, 'day'), 'day')) {
    return 'Yesterday';
  } else if (date.isSame(now, 'week')) {
    return date.format('dddd');
  } else {
    return date.format('DD/MM/YYYY');
  }
};

export const formatMessageTime = (timestamp) => {
  return dayjs(timestamp).format('HH:mm');
};

export const getLastSeen = (timestamp) => {
  return dayjs(timestamp).fromNow();
};