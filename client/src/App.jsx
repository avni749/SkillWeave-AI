import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Navbar from './components/Navbar';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import Dashboard from './pages/Dashboard';
import MyProfile from './pages/MyProfile';
import EditProfile from './pages/EditProfile';
import PublicProfile from './pages/PublicProfile';
import Developers from './pages/Developers';
import Feed from './pages/Feed';
import AiAnalyzer from './pages/ai/AiAnalyzer';
import AiHistory from './pages/ai/AiHistory';
import AiDetail from './pages/ai/AiDetail';
import Collaborators from './pages/matching/Collaborators';
import CollaborationsList from './pages/collaborations/CollaborationsList';
import Workspace from './pages/collaborations/Workspace';
import Messages from './pages/chat/Messages';
import NotFound from './pages/NotFound';
import ProtectedRoute from './components/ProtectedRoute';

function App() {
  return (
    <Router>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: 'var(--color-card)',
            color: 'var(--color-text-main)',
            border: '1px solid var(--color-border)',
            fontSize: '0.875rem',
          },
        }}
      />
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<><Navbar /><Login /></>} />
        <Route path="/register" element={<><Navbar /><Register /></>} />
        <Route path="/forgot-password" element={<><Navbar /><ForgotPassword /></>} />

        {/* Protected Routes (AppLayout is handled in ProtectedRoute) */}
        <Route path="/developers" element={<ProtectedRoute><Developers /></ProtectedRoute>} />
        <Route path="/feed" element={<ProtectedRoute><Feed /></ProtectedRoute>} />
        
        <Route path="/ai-analyzer" element={<ProtectedRoute><AiAnalyzer /></ProtectedRoute>} />
        <Route path="/ai-analyzer/history" element={<ProtectedRoute><AiHistory /></ProtectedRoute>} />
        <Route path="/ai-analyzer/:id" element={<ProtectedRoute><AiDetail /></ProtectedRoute>} />

        <Route path="/collaborators" element={<ProtectedRoute><Collaborators /></ProtectedRoute>} />
        
        <Route path="/collaborations" element={<ProtectedRoute><CollaborationsList /></ProtectedRoute>} />
        <Route path="/project-requests" element={<Navigate to="/collaborations?tab=incoming" replace />} />
        <Route path="/collaborations/:id" element={<ProtectedRoute><Workspace /></ProtectedRoute>} />

        <Route path="/messages" element={<ProtectedRoute><Messages /></ProtectedRoute>} />

        <Route path="/profile" element={<ProtectedRoute><MyProfile /></ProtectedRoute>} />
        <Route path="/profile/edit" element={<ProtectedRoute><EditProfile /></ProtectedRoute>} />
        <Route path="/profile/:id" element={<ProtectedRoute><PublicProfile /></ProtectedRoute>} />

        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        
        <Route path="*" element={<><Navbar /><NotFound /></>} />
      </Routes>
    </Router>
  );
}

export default App;
