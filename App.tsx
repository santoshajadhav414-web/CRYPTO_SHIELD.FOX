import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from '@/context/app-context';
import Layout from '@/components/Layout';
import Dashboard from '@/pages/Dashboard';
import Auth from '@/pages/Auth';
import MessageTool from '@/pages/MessageTool';
import PasswordTool from '@/pages/PasswordTool';
import FileTool from '@/pages/FileTool';
import HashTool from '@/pages/HashTool';
import KeyGenTool from '@/pages/KeyGenTool';
import { Loader2 } from 'lucide-react';

function FullScreenLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950">
      <Loader2 className="h-8 w-8 animate-spin text-cyan-400" />
    </div>
  );
}

function Protected({ children }: { children: React.ReactNode }) {
  const { user, authReady } = useApp();
  if (!authReady) return <FullScreenLoader />;
  if (!user) return <Navigate to="/auth" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route
            path="/"
            element={
              <Layout>
                <Protected>
                  <Dashboard />
                </Protected>
              </Layout>
            }
          />
          <Route path="/auth" element={<Layout><Auth /></Layout>} />
          <Route
            path="/dashboard"
            element={
              <Layout>
                <Protected>
                  <Dashboard />
                </Protected>
              </Layout>
            }
          />
          <Route
            path="/tools/message"
            element={
              <Layout>
                <Protected>
                  <MessageTool />
                </Protected>
              </Layout>
            }
          />
          <Route
            path="/tools/password"
            element={
              <Layout>
                <Protected>
                  <PasswordTool />
                </Protected>
              </Layout>
            }
          />
          <Route
            path="/tools/file"
            element={
              <Layout>
                <Protected>
                  <FileTool />
                </Protected>
              </Layout>
            }
          />
          <Route
            path="/tools/hash"
            element={
              <Layout>
                <Protected>
                  <HashTool />
                </Protected>
              </Layout>
            }
          />
          <Route
            path="/tools/keygen"
            element={
              <Layout>
                <Protected>
                  <KeyGenTool />
                </Protected>
              </Layout>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}
