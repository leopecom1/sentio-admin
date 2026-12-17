import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import type { PanelAccess } from '../lib/b2b';

interface LayoutProps {
  onSignOut?: () => void;
  access: PanelAccess;
}

export function Layout({ onSignOut, access }: LayoutProps) {
  return (
    <div className="flex min-h-screen">
      <Sidebar onSignOut={onSignOut} access={access} />
      <main className="flex-1 p-8 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}
