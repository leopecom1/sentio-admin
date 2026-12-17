import { supabase } from './supabase';

// ─── Tipos del módulo «Empresas» ─────────────────────────────────────────────
export type PanelAccess = {
  kodevant: boolean;
  role: 'kodevant' | 'hr' | 'company_admin' | 'psychologist' | null;
  companyId: string | null;
  companyName: string | null;
};

export type CompanyStatus = 'pilot' | 'active' | 'paused' | 'ended';
export type MemberRole = 'employee' | 'manager' | 'hr' | 'company_admin' | 'psychologist';
export type GroupType = 'area' | 'shift' | 'level' | 'company';

export interface Company {
  id: string;
  name: string;
  brand_name: string | null;
  country: string;
  size_hint: string | null;
  status: CompanyStatus;
  invite_code: string;
  session_quota_month: number;
  individual_quota_month: number;
  dpa_signed: boolean;
  contract_start: string | null;
  contract_end: string | null;
  price_month: number;
  min_group_size: number;
  logo_url: string | null;
  primary_color: string | null;
  notes: string | null;
  created_at: string;
}

export interface Area { id: string; name: string }
export interface Shift { id: string; name: string }

export interface Member {
  id: string;
  company_id: string;
  user_id: string;
  role: MemberRole;
  display_name: string;
  work_email: string | null;
  area_id: string | null;
  shift_id: string | null;
  job_level: 'operativo' | 'mando_medio' | 'gerencia' | null;
  status: 'invited' | 'active' | 'suspended' | 'removed';
  joined_at: string | null;
}

export interface Invite {
  id: string;
  company_id: string;
  email: string;
  role: MemberRole;
  area_id: string | null;
  shift_id: string | null;
  job_level: string | null;
  status: 'pending' | 'used' | 'cancelled';
  created_at: string;
}

export interface CompanyDetail {
  company: Company;
  counts: {
    members_total: number; members_active: number; with_area: number; with_shift: number;
    hr_users: number; psychologists: number; consent_wearable: number; consent_care: number;
  };
  areas: Area[];
  shifts: Shift[];
}

export interface Snapshot {
  id: string; week_start: string; group_type: GroupType; group_id: string | null; group_name: string;
  n_total: number; n_scored: number; n_good: number; n_fair: number; n_alert: number;
  n_checkin_week: number; pct_checkin: number; n_wearable: number; pct_wearable: number;
  pct_alert: number; state: 'good' | 'fair' | 'alert';
}

export interface Alert {
  id: string; week_start: string; group_type: GroupType; group_id: string | null; group_name: string;
  kind: 'zone' | 'checkin_drop'; detail: string; weeks_in_zone: number; suggested: string;
  state: 'open' | 'actioned' | 'closed'; action_taken: string | null; opened_at: string;
}

export interface HrOverview {
  company: { id: string; name: string; brand_name: string | null; status: CompanyStatus; primary_color: string | null; logo_url: string | null; min_group_size: number; session_quota_month: number; individual_quota_month: number; dpa_signed: boolean; contract_end: string | null };
  week_start: string | null;
  people: number;
  invited_pending: number;
  company_snapshot: Snapshot | null;
  groups: Snapshot[];
  trend: { week_start: string; pct_alert: number; pct_checkin: number; pct_wearable: number; state: string; n_total: number }[];
  alerts_open: Alert[];
  alerts_closed_count: number;
  care: { individual_used: number; group_used: number; next_group: { at: string; group: string | null } | null; sessions_done_total: number };
}

export interface Appointment {
  id: string; kind: 'individual' | 'group'; group_name: string | null; requested_slots: string | null;
  scheduled_at: string | null; duration_min: number; state: 'requested' | 'scheduled' | 'done' | 'cancelled';
  notes_private: string | null; person: string | null; area: string | null; shift: string | null;
}

export interface AuditRow {
  id: string; actor_id: string | null; company_id: string | null; action: string; target: string | null; meta: unknown; created_at: string;
}

// ─── Llamadas (funciones del servidor; nunca tablas de salud) ────────────────
export const b2b = {
  access: async (): Promise<PanelAccess> => {
    const { data, error } = await supabase.rpc('b2b_admin_panel_access');
    if (error) throw error;
    return data as unknown as PanelAccess;
  },
  listCompanies: async (): Promise<Company[]> => {
    const { data, error } = await supabase.rpc('b2b_admin_list_companies');
    if (error) throw error;
    return (data ?? []) as unknown as Company[];
  },
  companyDetail: async (companyId: string): Promise<CompanyDetail> => {
    const { data, error } = await supabase.rpc('b2b_admin_company_detail', { p_company_id: companyId });
    if (error) throw error;
    return data as unknown as CompanyDetail;
  },
  createCompany: async (p: Record<string, unknown>): Promise<Company> => {
    const { data, error } = await supabase.rpc('b2b_admin_create_company', p);
    if (error) throw error;
    return data as unknown as Company;
  },
  updateCompany: async (p: Record<string, unknown>): Promise<Company> => {
    const { data, error } = await supabase.rpc('b2b_admin_update_company', p);
    if (error) throw error;
    return data as unknown as Company;
  },
  createGroup: async (companyId: string, kind: 'area' | 'shift', name: string): Promise<string> => {
    const { data, error } = await supabase.rpc('b2b_admin_create_group', { p_company_id: companyId, p_kind: kind, p_name: name });
    if (error) throw error;
    return data as unknown as string;
  },
  deleteGroup: async (companyId: string, kind: 'area' | 'shift', id: string): Promise<void> => {
    const { error } = await supabase.rpc('b2b_admin_delete_group', { p_company_id: companyId, p_kind: kind, p_id: id });
    if (error) throw error;
  },
  invite: async (companyId: string, email: string, role: MemberRole, areaId: string | null, shiftId: string | null, jobLevel: string | null): Promise<Invite> => {
    const { data, error } = await supabase.rpc('b2b_admin_invite', { p_company_id: companyId, p_email: email, p_role: role, p_area_id: areaId, p_shift_id: shiftId, p_job_level: jobLevel });
    if (error) throw error;
    return data as unknown as Invite;
  },
  listMembers: async (companyId: string): Promise<Member[]> => {
    const { data, error } = await supabase.rpc('b2b_admin_list_members', { p_company_id: companyId });
    if (error) throw error;
    return (data ?? []) as unknown as Member[];
  },
  listInvites: async (companyId: string): Promise<Invite[]> => {
    const { data, error } = await supabase.rpc('b2b_admin_list_invites', { p_company_id: companyId });
    if (error) throw error;
    return (data ?? []) as unknown as Invite[];
  },
  setMember: async (companyId: string, memberId: string, p: { p_area_id?: string | null; p_shift_id?: string | null; p_job_level?: string | null; p_role?: MemberRole | null; p_status?: string | null }): Promise<void> => {
    const { error } = await supabase.rpc('b2b_admin_set_member', { p_company_id: companyId, p_member_id: memberId, ...p });
    if (error) throw error;
  },
  hrOverview: async (companyId?: string | null): Promise<HrOverview> => {
    if (import.meta.env.DEV && import.meta.env.VITE_MOCK_HR === '1') return mockHrOverview();
    const { data, error } = await supabase.rpc('b2b_hr_overview', companyId ? { p_company_id: companyId } : {});
    if (error) throw error;
    return data as unknown as HrOverview;
  },
  setAlert: async (alertId: string, state: 'actioned' | 'closed', action?: string | null): Promise<void> => {
    const { error } = await supabase.rpc('b2b_hr_set_alert', { p_alert_id: alertId, p_state: state, p_action: action ?? null });
    if (error) throw error;
  },
  proposeGroupSession: async (groupType: string, groupName: string, when: string): Promise<void> => {
    const { error } = await supabase.rpc('b2b_hr_propose_group_session', { p_group_type: groupType, p_group_name: groupName, p_when: when });
    if (error) throw error;
  },
  appointments: async (): Promise<Appointment[]> => {
    const { data, error } = await supabase.rpc('b2b_psychologist_appointments');
    if (error) throw error;
    return (data ?? []) as unknown as Appointment[];
  },
  setAppointment: async (p: { p_id: string; p_state?: 'scheduled' | 'done' | 'cancelled'; p_scheduled_at?: string | null; p_notes?: string | null; p_duration?: number | null }): Promise<void> => {
    const { error } = await supabase.rpc('b2b_set_appointment', p);
    if (error) throw error;
  },
  audit: async (companyId?: string | null): Promise<AuditRow[]> => {
    const { data, error } = await supabase.rpc('b2b_admin_audit', { p_company_id: companyId ?? null, p_limit: 200 });
    if (error) throw error;
    return (data ?? []) as unknown as AuditRow[];
  },
  recompute: async (): Promise<{ scores: number; companies: number }> => {
    const monday = new Date();
    monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
    const { data, error } = await supabase.rpc('b2b_admin_recompute', { p_week: monday.toISOString().slice(0, 10) });
    if (error) throw error;
    return data as unknown as { scores: number; companies: number };
  },
};

export const STATUS_LABEL: Record<CompanyStatus, string> = { pilot: 'Piloto', active: 'Activa', paused: 'Pausada', ended: 'Terminada' };
export const ROLE_LABEL: Record<MemberRole, string> = { employee: 'Empleado', manager: 'Gerente', hr: 'RR. HH.', company_admin: 'Admin. empresa', psychologist: 'Psicólogo' };
export const STATE_LABEL: Record<string, string> = { good: 'Bueno', fair: 'Regular', alert: 'En alerta' };
export const STATE_COLOR: Record<string, string> = { good: '#2FA36B', fair: '#E2A92C', alert: '#E0523C' };
export const GROUP_TYPE_LABEL: Record<GroupType, string> = { area: 'Área', shift: 'Turno', level: 'Nivel', company: 'Empresa' };
export const APPT_LABEL: Record<string, string> = { requested: 'Solicitado', scheduled: 'Confirmado', done: 'Realizada', cancelled: 'Cancelado' };
export const LEVELS = ['operativo', 'mando_medio', 'gerencia'] as const;

export function fmtDate(d: string | null | undefined) {
  if (!d) return '—';
  return new Date(d.endsWith('Z') || d.includes('T') ? d : `${d}T12:00:00Z`).toLocaleDateString('es-EC', { day: 'numeric', month: 'short', year: 'numeric' });
}
export function fmtDateTime(d: string | null | undefined) {
  if (!d) return '—';
  return new Date(d).toLocaleString('es-EC', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

// Datos de muestra para revisar el diseño en desarrollo (VITE_MOCK_HR=1). No se usa en producción.
function mockHrOverview(): HrOverview {
  const monday = new Date(); monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  const wk = monday.toISOString().slice(0, 10);
  const prev = (n: number) => new Date(monday.getTime() - n * 7 * 86400000).toISOString().slice(0, 10);
  const g = (type: GroupType, name: string, total: number, alert: number, fair: number, chk: number, wear: number): Snapshot => {
    const good = total - alert - fair;
    const pctAlert = Math.round((100 * alert) / total * 100) / 100;
    return { id: `${type}-${name}`, week_start: wk, group_type: type, group_id: name, group_name: name, n_total: total, n_scored: Math.round(total * 0.9), n_good: good, n_fair: fair, n_alert: alert, n_checkin_week: Math.round((total * chk) / 100), pct_checkin: chk, n_wearable: Math.round((total * wear) / 100), pct_wearable: wear, pct_alert: pctAlert, state: pctAlert >= 35 ? 'alert' : pctAlert >= 20 ? 'fair' : 'good' };
  };
  const groups: Snapshot[] = [g('area', 'Planta · día', 64, 8, 19, 72, 44), g('area', 'Planta · noche', 38, 16, 13, 58, 37), g('area', 'Ventas · día', 51, 11, 19, 54, 41), g('area', 'Almacén · día', 29, 4, 9, 70, 45), g('area', 'Almacén · noche', 22, 5, 9, 61, 40), g('area', 'Administración', 12, 2, 4, 80, 50),
    g('shift', 'Día', 156, 25, 60, 66, 44), g('shift', 'Noche', 58, 21, 21, 59, 38), g('level', 'operativo', 182, 44, 60, 65, 42), g('level', 'gerencia', 14, 2, 6, 78, 50)];
  return {
    company: { id: 'demo', name: 'Industrias Norte S.A.', brand_name: 'Programa Norte', status: 'active', primary_color: '#1F4FA3', logo_url: null, min_group_size: 5, session_quota_month: 15, individual_quota_month: 45, dpa_signed: true, contract_end: '2027-06-30' },
    week_start: wk, people: 214, invited_pending: 0,
    company_snapshot: g('company', 'Industrias Norte S.A.', 214, 47, 71, 71, 43),
    groups,
    trend: [7, 6, 5, 4, 3, 2, 1, 0].map((n, i) => ({ week_start: prev(n), pct_alert: [24, 23, 23, 21, 20, 21, 20, 22][i], pct_checkin: [68, 70, 75, 77, 78, 74, 70, 71][i], pct_wearable: [30, 32, 33, 35, 37, 39, 41, 43][i], state: 'fair', n_total: 214 })),
    alerts_open: [
      { id: 'a1', week_start: wk, group_type: 'area', group_id: 'Planta · noche', group_name: 'Planta · noche', kind: 'zone', detail: '42.11 % de su gente en zona de alerta esta semana.', weeks_in_zone: 2, suggested: 'Proponer una sesión grupal para este grupo.', state: 'open', action_taken: null, opened_at: new Date().toISOString() },
      { id: 'a2', week_start: wk, group_type: 'area', group_id: 'Ventas · día', group_name: 'Ventas · día', kind: 'checkin_drop', detail: 'El check-in bajó de 78 % a 54 % en una semana.', weeks_in_zone: 1, suggested: 'Enviar un recordatorio amable al grupo.', state: 'actioned', action_taken: 'Recordatorio enviado', opened_at: new Date().toISOString() },
    ],
    alerts_closed_count: 3,
    care: { individual_used: 31, group_used: 7, next_group: { at: new Date(Date.now() + 3 * 86400000).toISOString(), group: 'Almacén · noche' }, sessions_done_total: 118 },
  };
}
