import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  BarChart3,
  FileText,
  Settings,
  MessageSquare,
  LogOut,
  Trophy,
  Mail,
  ClipboardList,
  Scale,
  Info,
  ShieldCheck,
  UserCheck,
  Send,
  BookOpen,
  Bell,
  Megaphone,
  Building2,
  HeartPulse,
  CalendarDays,
} from 'lucide-react';
import type { PanelAccess } from '../lib/b2b';

const kodevantItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/empresas', icon: Building2, label: 'Empresas' },
  { to: '/approvals', icon: UserCheck, label: 'Aprobar cuentas' },
  { to: '/users', icon: Users, label: 'Usuarios' },
  { to: '/analytics', icon: BarChart3, label: 'Analíticas' },
  { to: '/content', icon: FileText, label: 'Contenido' },
  { to: '/gamification', icon: Trophy, label: 'Gamificación' },
  { to: '/whitelist', icon: Mail, label: 'Whitelist' },
  { to: '/assessments', icon: ClipboardList, label: 'Evaluaciones' },
  { to: '/validations', icon: ShieldCheck, label: 'Validaciones' },
  { to: '/legal', icon: Scale, label: 'Legal' },
  { to: '/about', icon: Info, label: 'Sobre B2Better' },
  { to: '/conversations', icon: MessageSquare, label: 'Conversaciones' },
  { to: '/wiki', icon: BookOpen, label: 'Base de conocimiento' },
  { to: '/notifications', icon: Bell, label: 'Notificaciones' },
  { to: '/email-marketing', icon: Megaphone, label: 'Email Marketing' },
  { to: '/email-tests', icon: Send, label: 'Pruebas de email' },
  { to: '/settings', icon: Settings, label: 'Configuración' },
];

function companyItems(access: PanelAccess) {
  const items = [{ to: '/hr', icon: HeartPulse, label: 'Cómo está el equipo' }];
  if (access.role === 'company_admin') {
    items.push({ to: '/equipo', icon: Users, label: 'Equipo e invitaciones' });
  }
  if (access.role === 'psychologist') {
    items.push({ to: '/psicologo', icon: CalendarDays, label: 'Turnos' });
  }
  return items;
}

interface SidebarProps {
  onSignOut?: () => void;
  access: PanelAccess;
}

export function Sidebar({ onSignOut, access }: SidebarProps) {
  const items = access.kodevant ? kodevantItems : companyItems(access);
  return (
    <aside className="w-64 bg-sidebar text-white min-h-screen flex flex-col">
      <div className="p-6 border-b border-white/10">
        <img src="/logo.svg" alt="B2Better" className="h-7 opacity-90" />
        <p className="text-xs text-white/40 mt-2 tracking-wide">
          {access.kodevant ? 'Admin Dashboard' : 'Programa de empresas'}
        </p>
        {!access.kodevant && access.companyName && (
          <p className="text-xs text-white/70 mt-1 font-medium truncate" title={access.companyName}>
            {access.companyName}
          </p>
        )}
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {items.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/' || to === '/hr'}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-primary text-white'
                  : 'text-white/60 hover:bg-sidebar-hover hover:text-white'
              }`
            }
          >
            <Icon className="w-5 h-5" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-white/10">
        {!access.kodevant && (
          <p className="text-[11px] leading-snug text-white/35 mb-3">
            Nunca ves nombres ni datos individuales de salud: solo promedios de grupos de 5 o más.
          </p>
        )}
        {onSignOut && (
          <button
            onClick={onSignOut}
            className="flex items-center gap-2 w-full px-4 py-2.5 rounded-xl text-sm text-white/50 hover:text-white hover:bg-sidebar-hover transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Cerrar sesión
          </button>
        )}
        <p className="text-xs text-white/30 text-center mt-3">B2Better Admin v1.1</p>
      </div>
    </aside>
  );
}
