import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  House,
  Newspaper,
  UsersThree,
  PuzzlePiece,
  Handshake,
  ChatsCircle,
  Scan,
  UserCircle,
  SignOut,
  CaretLeft,
  CaretRight,
  List,
  Bell,
  Check,
  MagnifyingGlass,
  Sun,
  Moon,
  X,
} from '@phosphor-icons/react';
import { useAuth } from '../hooks/useAuth';
import Logo from './Logo';
import { useSocket } from '../context/SocketContext';
import api from '../services/api';

const NotificationBell = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [show, setShow] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const dropdownRef = useRef(null);
  const { socket } = useSocket();

  const fetchNotifications = async () => {
    try {
      const { data } = await api.get('/notifications');
      const list = Array.isArray(data) ? data : [];
      setNotifications(list);
      setUnreadCount(list.filter((n) => !n.isRead).length);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShow(false);
      }
    };
    const handleEscape = (event) => {
      if (event.key === 'Escape') setShow(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);

    if (socket) {
      const handleNewNotif = (newNotif) => {
        setNotifications((prev) => [newNotif, ...prev]);
        setUnreadCount((prev) => prev + 1);
      };
      socket.on('new_notification', handleNewNotif);

      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
        document.removeEventListener('keydown', handleEscape);
        socket.off('new_notification', handleNewNotif);
      };
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [socket]);

  const handleMarkAsRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Error marking as read:', error);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error('Error marking all as read:', error);
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setShow((prev) => !prev)}
        aria-label="Notifications"
        aria-expanded={show}
        className="relative p-2 text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] transition-colors rounded-lg hover:bg-[var(--color-card-hover)]"
      >
        <Bell size={19} weight="regular" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[var(--color-accent-400)] rounded-full ring-2 ring-[var(--color-sidebar)]" />
        )}
      </button>

      {show && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-[var(--color-card)] border border-[var(--color-border-strong)] rounded-xl shadow-lg overflow-hidden z-50">
          <div className="px-4 py-3 border-b border-[var(--color-border)] flex justify-between items-center bg-[var(--color-sidebar)]">
            <h3 className="font-semibold text-[var(--color-text-main)] text-sm">
              Notifications
              {unreadCount > 0 && (
                <span className="ml-2 px-1.5 py-0.5 rounded-full text-[11px] font-mono bg-[var(--color-accent-tint)] text-[var(--color-accent-400)]">
                  {unreadCount}
                </span>
              )}
            </h3>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllAsRead}
                className="text-xs font-medium text-[var(--color-primary-500)] hover:text-[var(--color-primary-400)] transition-colors"
              >
                Mark all read
              </button>
            )}
          </div>
          <div className="max-h-96 overflow-y-auto divide-y divide-[var(--color-border)]">
            {loading ? (
              <div className="p-4 space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="space-y-1.5 animate-pulse">
                    <div className="h-3.5 w-4/5 rounded bg-[var(--color-card-hover)]" />
                    <div className="h-2.5 w-1/3 rounded bg-[var(--color-card-hover)]" />
                  </div>
                ))}
              </div>
            ) : notifications.length === 0 ? (
              <div className="p-6 text-center text-sm text-[var(--color-text-muted)]">
                You are all caught up.
              </div>
            ) : (
              notifications.map((notif) => (
                <div
                  key={notif.id}
                  className={`p-3.5 flex gap-3 ${
                    !notif.isRead ? 'bg-[var(--color-card-hover)]/70' : ''
                  }`}
                >
                  <div className="flex-1 min-w-0">
                    <p
                      className={`text-sm leading-snug ${
                        !notif.isRead
                          ? 'text-[var(--color-text-main)] font-medium'
                          : 'text-[var(--color-text-muted)]'
                      }`}
                    >
                      {notif.content}
                    </p>
                    <p className="text-[11px] font-mono text-[var(--color-text-light)] mt-1">
                      {new Date(notif.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  {!notif.isRead && (
                    <button
                      type="button"
                      onClick={() => handleMarkAsRead(notif.id)}
                      aria-label="Mark notification as read"
                      className="text-[var(--color-primary-500)] hover:text-[var(--color-primary-400)] shrink-0 self-start p-1 rounded hover:bg-[var(--color-base)]"
                    >
                      <Check size={16} weight="regular" />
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

const Sidebar = ({ isOpen, setOpen, isMobile, collapsed, onToggleCollapse }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (isMobile && isOpen) setOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: House },
    { name: 'Feed', path: '/feed', icon: Newspaper },
    { name: 'Developers', path: '/developers', icon: UsersThree },
    { name: 'Match', path: '/collaborators', icon: PuzzlePiece },
    { name: 'Collaborations', path: '/collaborations', icon: Handshake },
    { name: 'Messages', path: '/messages', icon: ChatsCircle },
    { name: 'AI Analyzer', path: '/ai-analyzer', icon: Scan },
  ];

  const isCollapsed = !isMobile && collapsed;
  const profileActive = location.pathname.startsWith('/profile');

  const content = (
    <aside
      className={`h-full bg-[var(--color-sidebar)] text-[var(--color-text-main)] border-r border-[var(--color-border)] flex flex-col transition-[width] duration-200 ${
        isCollapsed ? 'w-[72px]' : 'w-[240px]'
      }`}
    >
      <div
        className={`h-16 flex items-center shrink-0 ${
          isCollapsed ? 'px-2 justify-center' : 'px-5 justify-between'
        }`}
      >
        <Link
          to="/dashboard"
          className="flex items-center overflow-hidden"
          title="SkillWeave AI"
        >
          <Logo showText={!isCollapsed} size="sm" />
        </Link>
        {isMobile ? (
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close navigation menu"
            className="text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] p-1.5 rounded-lg hover:bg-[var(--color-card-hover)] transition-colors"
          >
            <X size={18} weight="regular" />
          </button>
        ) : (
          !isCollapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] p-1.5 rounded-lg hover:bg-[var(--color-card-hover)] transition-colors"
            >
              <CaretLeft size={16} weight="regular" />
            </button>
          )
        )}
      </div>

      <nav className="flex-1 overflow-y-auto py-3 px-3 space-y-1" aria-label="Main navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = location.pathname.startsWith(item.path);
          return (
            <Link
              key={item.name}
              to={item.path}
              className={`flex items-center gap-3 ${
                isCollapsed ? 'justify-center px-2' : 'px-3.5'
              } py-2.5 rounded-lg text-sm transition-colors ${
                active
                  ? 'bg-[var(--color-card-hover)] text-[var(--color-primary-500)] font-semibold'
                  : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] hover:bg-[var(--color-card-hover)]/60 font-medium'
              }`}
              title={isCollapsed ? item.name : undefined}
              aria-label={isCollapsed ? item.name : undefined}
            >
              <Icon size={19} weight={active ? 'fill' : 'regular'} className="shrink-0" />
              {!isCollapsed && <span>{item.name}</span>}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-[var(--color-border)] p-3 space-y-1">
        {isCollapsed && !isMobile && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="w-full flex justify-center p-2 rounded-lg text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] hover:bg-[var(--color-card-hover)] transition-colors mb-1"
          >
            <CaretRight size={16} weight="regular" />
          </button>
        )}

        <Link
          to="/profile"
          className={`flex items-center gap-3 ${
            isCollapsed ? 'justify-center px-2' : 'px-3.5'
          } py-2 rounded-lg text-sm transition-colors ${
            profileActive
              ? 'bg-[var(--color-card-hover)] text-[var(--color-primary-500)] font-semibold'
              : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] hover:bg-[var(--color-card-hover)]/60 font-medium'
          }`}
          title={isCollapsed ? 'Profile' : undefined}
          aria-label={isCollapsed ? 'Profile' : undefined}
        >
          <UserCircle
            size={19}
            weight={profileActive ? 'fill' : 'regular'}
            className="shrink-0"
          />
          {!isCollapsed && <span>Profile</span>}
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          className={`w-full flex items-center gap-3 ${
            isCollapsed ? 'justify-center px-2' : 'px-3.5'
          } py-2 rounded-lg font-medium text-[var(--color-text-muted)] hover:text-[var(--color-error)] hover:bg-[var(--color-error-bg)] transition-colors text-sm`}
          title={isCollapsed ? 'Log out' : undefined}
          aria-label={isCollapsed ? 'Log out' : undefined}
        >
          <SignOut size={19} weight="regular" className="shrink-0" />
          {!isCollapsed && <span>Log out</span>}
        </button>

        <Link
          to="/profile"
          className={`mt-2 pt-3 border-t border-[var(--color-border)] flex items-center ${
            isCollapsed ? 'justify-center px-1' : 'gap-3 px-2'
          } py-1.5 rounded-lg hover:bg-[var(--color-card-hover)] transition-colors`}
          title={user?.name || 'Developer'}
        >
          <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 overflow-hidden bg-[var(--color-primary-500)] text-white">
            {user?.profile?.profilePicture ? (
              <img
                src={user.profile.profilePicture}
                alt={user?.name || 'Profile'}
                className="h-full w-full object-cover"
              />
            ) : (
              user?.name?.charAt(0)?.toUpperCase() || 'U'
            )}
          </div>
          {!isCollapsed && (
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[var(--color-text-main)] truncate leading-tight">
                {user?.name || 'Developer'}
              </p>
              <p className="text-xs text-[var(--color-text-muted)] truncate mt-0.5">
                {user?.profile?.targetRole || 'Developer'}
              </p>
            </div>
          )}
        </Link>
      </div>
    </aside>
  );

  if (isMobile) {
    return (
      <>
        {isOpen && (
          <div
            className="fixed inset-0 bg-black/50 z-40 transition-opacity"
            onClick={() => setOpen(false)}
          />
        )}
        <div
          className={`fixed inset-y-0 left-0 z-50 transform transition-transform duration-200 ${
            isOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {content}
        </div>
      </>
    );
  }

  return <div className="sticky top-0 h-screen shrink-0">{content}</div>;
};

const TopBar = ({ setSidebarOpen, darkMode, toggleTheme }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');

  const handleGlobalSearch = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (trimmed) {
      navigate(`/developers?name=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/developers');
    }
  };

  return (
    <header className="h-16 bg-[var(--color-topbar)] border-b border-[var(--color-border)] sticky top-0 z-30 flex items-center justify-between px-4 sm:px-6 lg:px-8">
      <div className="flex items-center gap-2.5 flex-1">
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          aria-label="Open navigation menu"
          className="md:hidden text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] p-2 -ml-2 rounded-lg hover:bg-[var(--color-card-hover)] transition-colors"
        >
          <List size={20} weight="regular" />
        </button>

        <form
          onSubmit={handleGlobalSearch}
          className="hidden sm:flex items-center bg-[var(--color-input-bg)] border border-[var(--color-input-border)] rounded-lg px-3 py-1.5 w-full max-w-[380px] focus-within:border-[var(--color-primary-500)] transition-colors"
        >
          <MagnifyingGlass size={16} weight="regular" className="text-[var(--color-text-muted)] mr-2 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search developers, projects, skills..."
            aria-label="Search developers, projects, skills"
            className="bg-transparent border-none outline-none w-full text-sm text-[var(--color-input-text)] placeholder-[var(--color-input-placeholder)]"
          />
        </form>
      </div>

      <div className="flex items-center gap-2 sm:gap-2.5 ml-4">
        <button
          type="button"
          onClick={toggleTheme}
          className="p-2 text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] transition-colors rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-card-hover)]/50 hover:bg-[var(--color-card-hover)]"
          aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          title={darkMode ? 'Light mode' : 'Dark mode'}
        >
          {darkMode ? <Sun size={17} weight="regular" /> : <Moon size={17} weight="regular" />}
        </button>

        <div className="rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-card-hover)]/50">
          <NotificationBell />
        </div>

        <Link
          to="/profile"
          aria-label="Open profile"
          title={user?.name || 'Profile'}
          className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 overflow-hidden bg-[var(--color-primary-500)] text-white border border-[var(--color-border-strong)] hover:opacity-90 transition-opacity"
        >
          {user?.profile?.profilePicture ? (
            <img
              src={user.profile.profilePicture}
              alt={user?.name || 'Profile'}
              className="h-full w-full object-cover"
            />
          ) : (
            user?.name?.charAt(0)?.toUpperCase() || 'U'
          )}
        </Link>
      </div>
    </header>
  );
};

const AppLayout = ({ children }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem('sidebarCollapsed') === 'true';
    } catch {
      return false;
    }
  });
  const location = useLocation();
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [darkMode, setDarkMode] = useState(() =>
    document.documentElement.classList.contains('dark')
  );

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('sidebarCollapsed', String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const toggleTheme = () => {
    const currentlyDark = document.documentElement.classList.contains('dark');
    if (currentlyDark) {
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
      <Sidebar
        isOpen={sidebarOpen}
        setOpen={setSidebarOpen}
        isMobile={isMobile}
        collapsed={collapsed}
        onToggleCollapse={toggleCollapse}
      />
      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          setSidebarOpen={setSidebarOpen}
          darkMode={darkMode}
          toggleTheme={toggleTheme}
        />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-x-hidden">
          <div key={location.pathname} className="animate-fade-in-up max-w-[1200px] mx-auto w-full">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default AppLayout;
