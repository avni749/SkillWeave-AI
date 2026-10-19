import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, Users, Code2, MessageSquare, Sparkles, 
  User, LogOut, ChevronLeft, ChevronRight, Menu, Bell, 
  Check, X, FolderSync, Search, Sun, Moon, ArrowRight
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useSocket } from '../context/SocketContext';
import api from '../services/api';

const SkillWeaveLogo = ({ className = "w-8 h-8" }) => (
  <svg viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <path d="M8 12 L16 22 L24 12" stroke="var(--color-primary-500)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M8 20 L16 10 L24 20" stroke="var(--color-text-main)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const NotificationBell = () => {
  const [notifications, setNotifications] = useState([]);
  const [show, setShow] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const dropdownRef = useRef(null);
  const { socket } = useSocket();

  useEffect(() => {
    fetchNotifications();
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShow(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    
    if (socket) {
      socket.on('new_notification', (newNotif) => {
        setNotifications(prev => [newNotif, ...prev]);
        setUnreadCount(prev => prev + 1);
      });
    }
    
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      if (socket) {
        socket.off('new_notification');
      }
    };
  }, [socket]);

  const fetchNotifications = async () => {
    try {
      const { data } = await api.get('/notifications');
      setNotifications(data);
      setUnreadCount(data.filter(n => !n.isRead).length);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    }
  };

  const handleMarkAsRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Error marking as read:', error);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error('Error marking all as read:', error);
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button 
        onClick={() => setShow(!show)}
        className="relative p-2 text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] transition-colors rounded-full hover:bg-[var(--color-card-hover)]"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-[var(--color-error)] border-2 border-[var(--color-card)] rounded-full"></span>
        )}
      </button>

      {show && (
        <div className="absolute right-0 mt-2 w-80 bg-[var(--color-card)] border border-[var(--color-border)] rounded-xl shadow-lg overflow-hidden z-50">
          <div className="p-3 border-b border-[var(--color-border)] flex justify-between items-center bg-[var(--color-sidebar)]">
            <h3 className="font-semibold text-[var(--color-text-main)] text-sm">Notifications</h3>
            <div className="flex items-center gap-3">
              {unreadCount > 0 && (
                <button 
                  onClick={handleMarkAllAsRead}
                  className="text-xs text-[var(--color-primary-500)] hover:text-[var(--color-primary-400)] transition-colors"
                >
                  Mark all read
                </button>
              )}
            </div>
          </div>
          <div className="max-h-96 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-4 text-center text-sm text-[var(--color-text-muted)]">No notifications</div>
            ) : (
              notifications.map(notif => (
                <div key={notif.id} className={`p-3 border-b border-[var(--color-border)] flex gap-3 ${!notif.isRead ? 'bg-[var(--color-card-hover)]' : ''}`}>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm ${!notif.isRead ? 'text-[var(--color-text-main)] font-medium' : 'text-[var(--color-text-muted)]'}`}>
                      {notif.content}
                    </p>
                    <p className="text-[10px] text-[var(--color-text-light)] mt-1">
                      {new Date(notif.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  {!notif.isRead && (
                    <button onClick={() => handleMarkAsRead(notif.id)} className="text-[var(--color-primary-500)] hover:text-[var(--color-primary-400)] shrink-0">
                      <Check className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const Sidebar = ({ isOpen, setOpen, isMobile }) => {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    if (isMobile && isOpen) setOpen(false);
  }, [location.pathname]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Collaborations', path: '/collaborations', icon: FolderSync },
    { name: 'Feed', path: '/feed', icon: Users },
    { name: 'Developers', path: '/developers', icon: Code2 },
    { name: 'Match', path: '/collaborators', icon: Users },
    { name: 'Messages', path: '/messages', icon: MessageSquare },
    { name: 'AI Analyzer', path: '/ai-analyzer', icon: Sparkles },
  ];

  const accountItems = [
    { name: 'Profile', path: '/profile', icon: User },
  ];

  const isCollapsed = !isMobile && collapsed;
  
  const content = (
    <div className={`h-full bg-[var(--color-sidebar)] text-[var(--color-text-main)] border-r border-[var(--color-border)] flex flex-col transition-all duration-200 ${isCollapsed ? 'w-20' : 'w-[260px]'}`}>
      <div className="h-16 flex items-center px-5 justify-between shrink-0 border-b border-[var(--color-border)]/50">
        <Link to="/dashboard" className="flex items-center gap-3 overflow-hidden">
          <Code2 className="w-7 h-7 text-[var(--color-primary-500)] shrink-0" />
          {!isCollapsed && <span className="font-semibold text-lg whitespace-nowrap tracking-tight text-[var(--color-text-main)]">SkillWeave AI</span>}
        </Link>
        {!isMobile && (
          <button onClick={() => setCollapsed(!collapsed)} className="text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] p-1 rounded transition-colors">
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto py-6 px-4 flex flex-col gap-8">
        <div>
          {!isCollapsed && <h4 className="text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wider mb-3 px-3">Main</h4>}
          <div className="space-y-1">
            {navItems.map(item => {
              const active = location.pathname.startsWith(item.path);
              return (
                <Link
                  key={item.name}
                  to={item.path}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition-all duration-200 text-sm ${
                    active 
                      ? 'bg-[var(--color-card-hover)] text-[var(--color-primary-600)] font-semibold' 
                      : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-main)] hover:bg-[var(--color-card-hover)]/50'
                  }`}
                  title={isCollapsed ? item.name : undefined}
                >
                  <item.icon className={`w-5 h-5 shrink-0 ${active ? 'text-[var(--color-primary-500)]' : 'text-[var(--color-text-muted)]'}`} />
                  {!isCollapsed && <span>{item.name}</span>}
                </Link>
              );
            })}
          </div>
        </div>

        <div>
          {!isCollapsed && <h4 className="text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wider mb-3 px-3">Account</h4>}
          <div className="space-y-1">
            {accountItems.map(item => {
              const active = location.pathname.startsWith(item.path);
              return (
                <Link
                  key={item.name}
                  to={item.path}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition-all duration-200 text-sm ${
                    active 
                      ? 'bg-[var(--color-card-hover)] text-[var(--color-primary-600)] font-semibold' 
                      : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-main)] hover:bg-[var(--color-card-hover)]/50'
                  }`}
                  title={isCollapsed ? item.name : undefined}
                >
                  <item.icon className={`w-5 h-5 shrink-0 ${active ? 'text-[var(--color-primary-500)]' : 'text-[var(--color-text-muted)]'}`} />
                  {!isCollapsed && <span>{item.name}</span>}
                </Link>
              );
            })}
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-error)] hover:bg-[var(--color-error-bg)] transition-all duration-200 text-sm"
              title={isCollapsed ? 'Logout' : undefined}
            >
              <LogOut className="w-5 h-5 shrink-0 text-[var(--color-text-muted)] group-hover:text-[var(--color-error)]" />
              {!isCollapsed && <span>Logout</span>}
            </button>
          </div>
        </div>
      </div>

      {!isCollapsed && (
        <div className="p-4 border-t border-[var(--color-border)]/50 bg-[var(--color-sidebar)]">
          <div className="bg-[var(--color-card)] rounded-xl border border-[var(--color-border)] p-4 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 right-0 p-3 opacity-10">
              <Code2 className="w-16 h-16" />
            </div>
            <h4 className="font-semibold text-sm mb-1 text-[var(--color-text-main)]">Build. Collaborate. Grow.</h4>
            <p className="text-xs text-[var(--color-text-muted)] mb-4 leading-relaxed">Connect with developers and turn ideas into reality.</p>
            <Link to="/developers" className="text-xs font-semibold text-[var(--color-primary-500)] hover:text-[var(--color-primary-600)] flex items-center gap-1 transition-colors">
              Find Developers <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );

  if (isMobile) {
    return (
      <>
        {isOpen && (
          <div className="fixed inset-0 bg-black/30 z-40 backdrop-blur-sm transition-opacity" onClick={() => setOpen(false)} />
        )}
        <div className={`fixed inset-y-0 left-0 z-50 transform transition-transform duration-300 ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
          {content}
        </div>
      </>
    );
  }

  return <div className="sticky top-0 h-screen shrink-0">{content}</div>;
};

const TopBar = ({ setSidebarOpen, darkMode, toggleTheme }) => {
  const { user } = useAuth();
  
  return (
    <div className="h-16 bg-[var(--color-sidebar)] border-b border-[var(--color-border)] sticky top-0 z-30 flex items-center justify-between px-4 sm:px-8 shadow-sm">
      <div className="flex items-center gap-4 flex-1">
        <button 
          onClick={() => setSidebarOpen(true)}
          className="md:hidden text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] p-2 -ml-2 rounded-lg transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>
        
        <div className="hidden sm:flex items-center bg-[var(--color-base)] border border-[var(--color-border)] rounded-lg px-3 py-2 w-full max-w-[580px] focus-within:border-[var(--color-primary-400)] focus-within:ring-1 focus-within:ring-[var(--color-primary-400)] transition-all">
          <Search className="w-4 h-4 text-[var(--color-text-muted)] mr-2 shrink-0" />
          <input 
            type="text" 
            placeholder="Search developers, posts, or projects..." 
            className="bg-transparent border-none outline-none w-full text-sm text-[var(--color-text-main)] placeholder-[var(--color-text-light)]"
          />
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-4 ml-4">
        <button 
          onClick={toggleTheme}
          className="p-2 text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] transition-colors rounded-full hover:bg-[var(--color-card-hover)]"
          title="Toggle theme"
        >
          {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>
        
        <NotificationBell />
        
        <div className="h-6 w-px bg-[var(--color-border)] mx-1 hidden sm:block"></div>
        
        <Link to="/profile" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
          <div className="hidden sm:block text-right mr-1">
            <div className="text-sm font-semibold text-[var(--color-text-main)] leading-none">{user?.name}</div>
            <div className="text-[11px] text-[var(--color-text-muted)] mt-1">{user?.profile?.targetRole || 'Developer'}</div>
          </div>
          <div className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-semibold shrink-0 overflow-hidden bg-[var(--color-primary-100)] text-[var(--color-primary-600)] border border-[var(--color-border)] shadow-sm">
            {user?.profile?.profilePicture ? (
              <img src={user.profile.profilePicture} alt="Profile" className="h-full w-full object-cover" />
            ) : (
              user?.name?.charAt(0) || 'U'
            )}
          </div>
        </Link>
      </div>
    </div>
  );
};

const AppLayout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    
    // Initialize theme
    const saved = localStorage.getItem('theme');
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (saved === 'dark' || (!saved && prefersDark)) {
      document.documentElement.classList.add('dark');
      setDarkMode(true);
    } else {
      document.documentElement.classList.remove('dark');
      setDarkMode(false);
    }
    
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const toggleTheme = () => {
    if (darkMode) {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
      setDarkMode(false);
    } else {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
      setDarkMode(true);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--color-base)] text-[var(--color-text-main)] flex">
      <Sidebar isOpen={sidebarOpen} setOpen={setSidebarOpen} isMobile={isMobile} />
      <div className="flex-1 flex flex-col min-w-0">
        <TopBar setSidebarOpen={setSidebarOpen} darkMode={darkMode} toggleTheme={toggleTheme} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-x-hidden">
          <div key={location.pathname} className="animate-fade-in-up max-w-[1440px] mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default AppLayout;
