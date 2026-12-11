import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Dashboard } from './pages/Dashboard';
import { CourseWizard } from './pages/CourseWizard';
import { ReviewWorkspace } from './pages/ReviewWorkspace';
import { AdminDashboard } from './pages/AdminDashboard';
import { Login } from './pages/Login';
import { ErrorBoundary } from './components/ErrorBoundary';

const ProtectedRoute: React.FC<{ children: React.ReactNode; allowedRoles?: string[] }> = ({
  children,
  allowedRoles,
}) => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-text-muted text-sm">
        Loading session...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

export const AppContent: React.FC = () => {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-background flex flex-col font-sans text-text">
      {user && <Navbar />}
      <main className="flex-1 flex flex-col">
        <ErrorBoundary fallbackTitle="Course Design Workspace Encountered an Issue">
          <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/courses/new"
            element={
              <ProtectedRoute>
                <CourseWizard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/courses/:id"
            element={
              <ProtectedRoute>
                <CourseWizard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/reviews"
            element={
              <ProtectedRoute allowedRoles={['HOD', 'ADMIN', 'BOS_COORDINATOR']}>
                <ReviewWorkspace />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </ErrorBoundary>
      </main>
    </div>
  );
};

export const App: React.FC = () => {
  useEffect(() => {
    // Strip external fonts/rich formatting and normalize stylized Unicode characters on paste
    const handlePaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const isInput = target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;
      const isEditable = target.isContentEditable;
      if (!isInput && !isEditable) return;

      const raw = e.clipboardData?.getData('text/plain');
      if (raw === undefined || raw === null) return;
      const normalized = raw.normalize('NFKC');

      if (isEditable) {
        e.preventDefault();
        document.execCommand('insertText', false, normalized);
        return;
      }

      if (normalized !== raw) {
        e.preventDefault();
        const el = target as HTMLInputElement | HTMLTextAreaElement;
        const start = el.selectionStart ?? el.value.length;
        const end = el.selectionEnd ?? el.value.length;
        const nativeSetter = Object.getOwnPropertyDescriptor(
          el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype,
          'value'
        )?.set;
        const nextVal = el.value.slice(0, start) + normalized + el.value.slice(end);
        if (nativeSetter) {
          nativeSetter.call(el, nextVal);
        } else {
          el.value = nextVal;
        }
        el.setSelectionRange(start + normalized.length, start + normalized.length);
        el.dispatchEvent(new Event('input', { bubbles: true }));
      }
    };

    document.addEventListener('paste', handlePaste, true);
    return () => document.removeEventListener('paste', handlePaste, true);
  }, []);

  return (
    <BrowserRouter>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
