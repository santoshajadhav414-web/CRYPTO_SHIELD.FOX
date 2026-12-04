import type { ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, LogOut, ShieldCheck, UserCircle2 } from 'lucide-react';
import CyberBackground from '@/components/CyberBackground';
import Dropdown from '@/components/Dropdown';
import ToastStack from '@/components/ToastStack';
import { useApp } from '@/context/app-context';

import { Database, HardDrive } from 'lucide-react';

interface LayoutProps {
  children: ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const { user, remoteStorage, signOut, pushToast } = useApp();
  const navigate = useNavigate();
  const location = useLocation();

  const handleSignOut = async () => {
    await signOut();
    pushToast({ kind: 'info', message: 'Signed out. Activities are saved in this browser.' });
    navigate('/auth');
  };

  const storageLabel = remoteStorage ? (
    <span className="flex items-center gap-1.5">
      <Database className="h-3.5 w-3.5" /> Cloud sync on
    </span>
  ) : (
    <span className="flex items-center gap-1.5">
      <HardDrive className="h-3.5 w-3.5" /> Local storage
    </span>
  );

  return (
    <div className="flex min-h-screen flex-col text-slate-100">
      <CyberBackground />
      <header className="sticky top-0 z-40 border-b border-white/10 bg-slate-950/80 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            to="/"
            className="flex items-center gap-2.5 font-semibold tracking-tight text-white"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 shadow-lg shadow-cyan-500/25">
              <ShieldCheck className="h-5 w-5 text-white" />
            </span>
            <span className="text-lg">CryptoShield</span>
          </Link>

          <div className="flex items-center gap-2">
            <span
              className={`hidden items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium sm:flex ${
                remoteStorage
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                  : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
              }`}
            >
              {storageLabel}
            </span>

            {user ? (
              <Dropdown
                align="right"
                label={
                  <span className="flex items-center gap-2">
                    <UserCircle2 className="h-5 w-5" />
                    <span className="hidden max-w-40 truncate sm:inline">
                      {user.email}
                    </span>
                  </span>
                }
              >
                {(close) => (
                  <div className="py-1.5">
                    <div className="border-b border-white/10 px-4 py-2">
                      <p className="text-xs text-slate-400">Signed in as</p>
                      <p className="truncate text-sm font-medium text-white">{user.email}</p>
                    </div>
                    <Link
                      to="/dashboard"
                      onClick={close}
                      role="menuitem"
                      className={`flex items-center gap-2 px-4 py-2 text-sm transition-colors hover:bg-white/10 ${
                        location.pathname === '/dashboard' ? 'text-cyan-300' : 'text-slate-200'
                      }`}
                    >
                      <LayoutDashboard className="h-4 w-4" /> Dashboard
                    </Link>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        close();
                        void handleSignOut();
                      }}
                      className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-rose-300 transition-colors hover:bg-white/10"
                    >
                      <LogOut className="h-4 w-4" /> Sign out
                    </button>
                  </div>
                )}
              </Dropdown>
            ) : (
              <Link
                to="/auth"
                className="rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-cyan-500/25 transition-transform hover:scale-[1.03]"
              >
                Sign in
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">{children}</main>

      <footer className="border-t border-white/10 py-6 text-center text-xs text-slate-500">
        CryptoShield — client-side encryption. Keys and secrets never leave your browser.
      </footer>

      <ToastStack />
    </div>
  );
}
