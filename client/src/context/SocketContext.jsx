import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from '../hooks/useAuth';

const SocketContext = createContext();

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState(new Set());

  useEffect(() => {
    if (!user?.id) {
      return;
    }

    let cancelled = false;
    const newSocket = io(import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000', {
      auth: (cb) => {
        cb({ token: localStorage.getItem('accessToken') });
      },
    });

    Promise.resolve().then(() => {
      if (!cancelled) {
        setSocket(newSocket);
      }
    });

    newSocket.on('connect', () => {
      setSocket(newSocket);
      setIsConnected(true);
    });

    newSocket.on('disconnect', () => {
      setIsConnected(false);
    });

    newSocket.on('user_online', (userId) => {
      setOnlineUsers(prev => {
        const next = new Set(prev);
        next.add(userId);
        return next;
      });
    });

    newSocket.on('user_offline', (userId) => {
      setOnlineUsers(prev => {
        const next = new Set(prev);
        next.delete(userId);
        return next;
      });
    });

    newSocket.on('online_statuses', (statuses) => {
      setOnlineUsers(prev => {
        const next = new Set(prev);
        Object.keys(statuses).forEach(id => {
          if (statuses[id]) next.add(id);
          else next.delete(id);
        });
        return next;
      });
    });

    return () => {
      cancelled = true;
      newSocket.close();
      setSocket(null);
      setIsConnected(false);
      setOnlineUsers(new Set());
    };
  }, [user?.id]);

  return (
    <SocketContext.Provider value={{ socket, onlineUsers, isConnected }}>
      {children}
    </SocketContext.Provider>
  );
};
