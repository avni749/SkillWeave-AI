import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from '../hooks/useAuth';

const SocketContext = createContext();

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState(new Set());
  const [activeConversations, setActiveConversations] = useState([]); // Or global notifications if needed

  useEffect(() => {
    if (user) {
      const token = localStorage.getItem('accessToken');
      
      const newSocket = io(import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000', {
        auth: { token }
      });

      setSocket(newSocket);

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
        newSocket.close();
      };
    } else {
      if (socket) {
        socket.close();
        setSocket(null);
      }
    }
  }, [user]);

  return (
    <SocketContext.Provider value={{ socket, onlineUsers }}>
      {children}
    </SocketContext.Provider>
  );
};
