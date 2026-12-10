import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Code2,
  MessageSquare,
  Sparkles,
  User,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Menu,
  Bell,
  Check,
  FolderSync,
  Search,
  Sun,
  Moon,
  ArrowRight,
  Rss,
  X,
  PanelLeft,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useSocket } from '../context/SocketContext';
import api from '../services/api';

const NotificationBell = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [show, setShow] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const dropdownRef = useRef(null);
  const { socket } = useSocket();

  useEffect(() => {
    let active = true;
    const loadNotifications = async () => {
      try {
        const { data } = await api.get('/notifications');
        if (!active) return;
        const list = Array.isArray(data) ? data : [];
        setNotifications(list);
        setUnreadCount(list.filter((n) => !n.isRead).length);
      } catch (error) {
        console.error('Error fetching notifications:', error);
      } finally {
        if (active) setLoading(false);
      }
    };
    loadNotifications();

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
        active = false;
        document.removeEventListener('mousedown', handleClickOutside);
        document.removeEventListener('keydown', handleEscape);
        socket.off('new_notification', handleNewNotif);
      };
    }

    return () => {
      active = false;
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
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[var(--color-error)] rounded-full ring-2 ring-[var(--color-sidebar)]" />
        )}
      </button>

      {show && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-[var(--color-card)] border border-[var(--color-border)] rounded-xl shadow-lg overflow-hidden z-50">
          <div className="px-4 py-3 border-b border-[var(--color-border)] flex justify-between items-center bg-[var(--color-sidebar)]">
            <h3 className="font-semibold text-[var(--color-text-main)] text-sm">
              Notifications
              {unreadCount > 0 && (
                <span className="ml-2 text-xs font-mono text-[var(--color-primary-500)]">
                  ({unreadCount})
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

const Sidebar = ({ isOpen, setOpen, isMobile, collapsed, onToggleCollapse }) => {
  const { logout } = useAuth();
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
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Collaborations', path: '/collaborations', icon: FolderSync },
    { name: 'Feed', path: '/feed', icon: Rss },
    { name: 'Developers', path: '/developers', icon: Code2 },
    { name: 'Match', path: '/collaborators', icon: Users },
    { name: 'Messages', path: '/messages', icon: MessageSquare },
    { name: 'AI Analyzer', path: '/ai-analyzer', icon: Sparkles },
  ];

  const accountItems = [{ name: 'Profile', path: '/profile', icon: User }];

  const isCollapsed = !isMobile && collapsed;

  const content = (
    <aside
      className={`h-full bg-[var(--color-sidebar)] text-[var(--color-text-main)] border-r border-[var(--color-border)] flex flex-col transition-[width] duration-200 ${
        isCollapsed ? 'w-[72px]' : 'w-[248px]'
      }`}
    >
      <div
        className={`h-16 flex items-center shrink-0 ${
          isCollapsed ? 'px-2 justify-center' : 'px-4 justify-between'
        }`}
      >
        <Link
          to="/dashboard"
          className="flex items-center gap-2.5 overflow-hidden"
          title="SkillWeave AI"
        >
          <span className="w-8 h-8 rounded-lg bg-[var(--color-primary-500)]/10 flex items-center justify-center shrink-0">
            <Code2 className="w-4.5 h-4.5 text-[var(--color-primary-500)]" />
          </span>
          {!isCollapsed && (
            <span className="font-display font-bold text-base whitespace-nowrap tracking-tight text-[var(--color-text-main)]">
              SkillWeave <span className="text-[var(--color-primary-500)]">AI</span>
            </span>
          )}
        </Link>
        {isMobile ? (
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close navigation menu"
            className="text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] p-1.5 rounded-lg hover:bg-[var(--color-card-hover)] transition-colors"
          >
            <X className="w-4 h-4" />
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
              <ChevronLeft className="w-4 h-4" />
            </button>
          )
        )}
      </div>

      <nav className="flex-1 overflow-y-auto py-4 px-3 flex flex-col gap-6" aria-label="Main navigation">
        <div>
          {!isCollapsed && (
            <h4 className="text-[11px] font-mono font-medium text-[var(--color-text-light)] uppercase tracking-wider mb-2 px-3">
              Workspace
            </h4>
          )}
          <div className="space-y-1">
            {navItems.map((item) => {
              const active = location.pathname.startsWith(item.path);
              return (
                <Link
                  key={item.name}
                  to={item.path}
                  className={`flex items-center ${
                    isCollapsed ? 'justify-center px-2' : 'gap-3 px-3'
                  } py-2.5 rounded-lg text-sm transition-colors ${
                    active
                      ? 'bg-[var(--color-primary-500)]/10 text-[var(--color-primary-500)] font-semibold'
                      : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-main)] hover:bg-[var(--color-card-hover)] font-medium'
                  }`}
                  title={isCollapsed ? item.name : undefined}
                  aria-label={isCollapsed ? item.name : undefined}
                >
                  <item.icon
                    className={`w-4.5 h-4.5 shrink-0 ${
                      active ? 'text-[var(--color-primary-500)]' : 'text-[var(--color-text-muted)]'
                    }`}
                  />
                  {!isCollapsed && <span>{item.name}</span>}
                </Link>
              );
            })}
          </div>
        </div>

        <div>
          {!isCollapsed && (
            <h4 className="text-[11px] font-mono font-medium text-[var(--color-text-light)] uppercase tracking-wider mb-2 px-3">
              Account
            </h4>
          )}
          <div className="space-y-1">
            {accountItems.map((item) => {
              const active = location.pathname.startsWith(item.path);
              return (
                <Link
                  key={item.name}
                  to={item.path}
                  className={`flex items-center ${
                    isCollapsed ? 'justify-center px-2' : 'gap-3 px-3'
                  } py-2.5 rounded-lg text-sm transition-colors ${
                    active
                      ? 'bg-[var(--color-primary-500)]/10 text-[var(--color-primary-500)] font-semibold'
                      : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-main)] hover:bg-[var(--color-card-hover)] font-medium'
                  }`}
                  title={isCollapsed ? item.name : undefined}
                  aria-label={isCollapsed ? item.name : undefined}
                >
                  <item.icon
                    className={`w-4.5 h-4.5 shrink-0 ${
                      active ? 'text-[var(--color-primary-500)]' : 'text-[var(--color-text-muted)]'
                    }`}
                  />
                  {!isCollapsed && <span>{item.name}</span>}
                </Link>
              );
            })}
            <button
              type="button"
              onClick={handleLogout}
              className={`w-full flex items-center ${
                isCollapsed ? 'justify-center px-2' : 'gap-3 px-3'
              } py-2.5 rounded-lg font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-error)] hover:bg-[var(--color-error-bg)] transition-colors text-sm`}
              title={isCollapsed ? 'Logout' : undefined}
              aria-label={isCollapsed ? 'Logout' : undefined}
            >
              <LogOut className="w-4.5 h-4.5 shrink-0 text-[var(--color-text-muted)]" />
              {!isCollapsed && <span>Logout</span>}
            </button>
          </div>
        </div>
      </nav>

      {isCollapsed ? (
        !isMobile && (
          <div className="p-3 flex justify-center">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="p-2 rounded-lg text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] hover:bg-[var(--color-card-hover)] transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )
      ) : (
        <div className="p-3.5">
          <div className="bg-[var(--color-base)] rounded-xl p-3.5">
            <h4 className="font-display font-semibold text-sm mb-1 text-[var(--color-text-main)]">
              Find your next teammate
            </h4>
            <p className="text-xs text-[var(--color-text-muted)] mb-2.5 leading-relaxed">
              Match with builders whose skills complement your stack.
            </p>
            <Link
              to="/collaborators"
              className="text-xs font-semibold text-[var(--color-primary-500)] hover:text-[var(--color-primary-400)] inline-flex items-center gap-1 transition-colors"
            >
              Explore Matches <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      )}
    </aside>
  );

  if (isMobile) {
    return (
      <>
        {isOpen && (
          <div
            className="fixed inset-0 bg-black/40 z-40 backdrop-blur-xs transition-opacity"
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

const TopBar = ({ setSidebarOpen, collapsed, onToggleCollapse, darkMode, toggleTheme }) => {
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
    <header className="h-16 bg-[var(--color-sidebar)] border-b border-[var(--color-border)] sticky top-0 z-30 flex items-center justify-between px-4 sm:px-6 lg:px-8">
      <div className="flex items-center gap-2.5 flex-1">
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          aria-label="Open navigation menu"
          className="md:hidden text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] p-2 -ml-2 rounded-lg hover:bg-[var(--color-card-hover)] transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Show full sidebar' : 'Collapse sidebar'}
          className="hidden md:inline-flex text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] p-2 -ml-2 rounded-lg hover:bg-[var(--color-card-hover)] transition-colors"
        >
          <PanelLeft className="w-4.5 h-4.5" />
        </button>

        <form
          onSubmit={handleGlobalSearch}
          className="hidden sm:flex items-center light-input-surface bg-[var(--color-base)] border border-[var(--color-border)] rounded-lg px-3 py-1.5 w-full max-w-[440px] focus-within:border-[var(--color-primary-500)] transition-colors"
        >
          <Search className="w-4 h-4 text-[var(--color-text-muted)] mr-2 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search developers by name..."
            aria-label="Search developers by name"
            className="bg-transparent border-none outline-none w-full text-sm text-[var(--color-text-main)] placeholder-[var(--color-text-light)]"
          />
          {searchQuery && (
            <button
              type="submit"
              className="text-[11px] font-mono text-[var(--color-primary-500)] hover:underline ml-2 shrink-0"
            >
              Enter
            </button>
          )}
        </form>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-3 ml-4">
        <button
          type="button"
          onClick={toggleTheme}
          className="p-2 text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] transition-colors rounded-lg hover:bg-[var(--color-card-hover)]"
          aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          title={darkMode ? 'Light mode' : 'Dark mode'}
        >
          {darkMode ? <Sun className="w-4.5 h-4.5" /> : <Moon className="w-4.5 h-4.5" />}
        </button>

        <NotificationBell />

        <div className="h-5 w-px bg-[var(--color-border)] mx-1 hidden sm:block" />

        <Link
          to="/profile"
          className="flex items-center gap-2.5 pl-1 pr-2 py-1 rounded-lg hover:bg-[var(--color-card-hover)] transition-colors"
        >
          <div className="hidden sm:block text-right">
            <div className="text-sm font-semibold text-[var(--color-text-main)] leading-none">
              {user?.name}
            </div>
            <div className="text-[11px] text-[var(--color-text-muted)] mt-1">
              {user?.profile?.targetRole || 'Developer'}
            </div>
          </div>
          <div className="w-8.5 h-8.5 rounded-full flex items-center justify-center text-sm font-semibold shrink-0 overflow-hidden bg-[var(--color-primary-500)]/15 text-[var(--color-primary-500)] border border-[var(--color-border)]">
            {user?.profile?.profilePicture ? (
              <img
                src={user.profile.profilePicture}
                alt={user?.name || 'Profile'}
                className="h-full w-full object-cover"
              />
            ) : (
              user?.name?.charAt(0) || 'U'
            )}
          </div>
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
      } catch {}
      return next;
    });
  };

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
          collapsed={collapsed}
          onToggleCollapse={toggleCollapse}
          darkMode={darkMode}
          toggleTheme={toggleTheme}
        />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-x-hidden">
          <div key={location.pathname} className="animate-fade-in-up max-w-[1400px] mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default AppLayout;
