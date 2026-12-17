import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Copy, RefreshCw, Users, Layers, Mail, History, LayoutDashboard, X } from 'lucide-react';
import { b2b, STATUS_LABEL, ROLE_LABEL, LEVELS, fmtDate, fmtDateTime, type CompanyDetail, type Member, type Invite, type AuditRow, type MemberRole } from '../../lib/b2b';
import { Modal, Btn, Field, inputCls, Pill, Notice } from '../../components/empresas/ui';

type Tab = 'resumen' | 'grupos' | 'personas' | 'invitaciones' | 'auditoria';

export function EmpresaDetailPage({ companyId, kodevant }: { companyId: string | null; kodevant: boolean }) {
  const [tab, setTab] = useState<Tab>(kodevant ? 'resumen' : 'personas');
  const [detail, setDetail] = useState<CompanyDetail | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [audit, setAudit] = useState<AuditRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);

  const load = useCallback(async () => {
    if (!companyId) return;
    setLoading(true);
    try {
      const d = await b2b.companyDetail(companyId);
      setDetail(d);
      const [m, i] = await Promise.all([b2b.listMembers(companyId), b2b.listInvites(companyId)]);
      setMembers(m); setInvites(i);
      if (kodevant) setAudit(await b2b.audit(companyId).catch(() => []));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cargar la empresa.');
    } finally {
      setLoading(false);
    }
  }, [companyId, kodevant]);

  useEffect(() => { load(); }, [load]);

  if (loading && !detail) return <p className="text-text-tertiary mt-8">Cargando...</p>;
  if (error) return <div className="mt-8"><Notice tone="red">{error}</Notice></div>;
  if (!detail) return null;

  const c = detail.company;
  const tabs: { id: Tab; label: string; icon: typeof Users; kodevantOnly?: boolean }[] = [
    { id: 'resumen', label: 'Resumen', icon: LayoutDashboard, kodevantOnly: true },
    { id: 'grupos', label: 'Áreas y turnos', icon: Layers },
    { id: 'personas', label: 'Personas', icon: Users },
    { id: 'invitaciones', label: 'Invitaciones', icon: Mail },
    { id: 'auditoria', label: 'Auditoría', icon: History, kodevantOnly: true },
  ];

  return (
    <div className="max-w-7xl">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          {kodevant && <Link to="/empresas" className="text-xs text-text-tertiary hover:text-text-primary">← Empresas</Link>}
          <div className="flex items-center gap-3 mt-1">
            <div className="w-11 h-11 rounded-xl flex items-center justify-center font-bold text-lg" style={{ background: `${c.primary_color ?? '#3030FF'}22`, color: c.primary_color ?? '#6E6EFF' }}>{c.name.charAt(0)}</div>
            <div>
              <h1 className="text-2xl font-bold text-text-primary">{c.name}</h1>
              <p className="text-text-secondary text-sm">{c.brand_name ? `Programa «${c.brand_name}» · ` : ''}{c.country} · {c.size_hint || 'tamaño sin declarar'}</p>
            </div>
            <Pill tone={c.status === 'active' ? 'green' : c.status === 'pilot' ? 'blue' : c.status === 'paused' ? 'gold' : 'gray'}>{STATUS_LABEL[c.status]}</Pill>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Link to={kodevant ? `/hr?company=${c.id}` : '/hr'} className="px-4 py-2.5 text-sm rounded-xl font-semibold bg-card text-text-secondary hover:text-text-primary border border-border">Ver como RR. HH.</Link>
          {kodevant && <Btn onClick={() => setEditing(true)}>Editar</Btn>}
        </div>
      </div>

      <div className="flex gap-1 border-b border-border mb-6 overflow-x-auto">
        {tabs.filter((t) => !t.kodevantOnly || kodevant).map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${tab === t.id ? 'border-primary text-text-primary' : 'border-transparent text-text-tertiary hover:text-text-primary'}`}>
            <t.icon className="w-4 h-4" />{t.label}
          </button>
        ))}
      </div>

      {tab === 'resumen' && kodevant && (
        <div className="grid md:grid-cols-3 gap-4">
          <Card title="Personas">
            <p className="text-3xl font-bold text-text-primary">{detail.counts.members_active}<span className="text-sm text-text-tertiary font-medium ml-2">activas</span></p>
            <p className="text-xs text-text-tertiary mt-1">{detail.counts.members_total} en total · {detail.counts.with_area} con área · {detail.counts.with_shift} con turno</p>
            <div className="mt-3 flex flex-wrap gap-1.5"><Pill tone="blue">{detail.counts.hr_users} RR. HH.</Pill><Pill tone="gold">{detail.counts.psychologists} psicólogos</Pill></div>
          </Card>
          <Card title="Contrato">
            <p className="text-sm text-text-primary">{fmtDate(c.contract_start)} → {fmtDate(c.contract_end)}</p>
            <p className="text-xs text-text-tertiary mt-1">{c.price_month ? `USD ${Number(c.price_month).toFixed(0)} / mes` : 'sin precio cargado'} · {c.dpa_signed ? 'acuerdo de datos firmado' : 'acuerdo de datos pendiente'}</p>
            <p className="text-xs text-text-tertiary mt-2">Sesiones / mes: {c.individual_quota_month} individuales · {c.session_quota_month} grupales</p>
          </Card>
          <Card title="Código de invitación" right={<button onClick={() => navigator.clipboard?.writeText(c.invite_code)} className="text-xs text-text-tertiary hover:text-text-primary flex items-center gap-1"><Copy className="w-3.5 h-3.5" /> Copiar</button>}>
            <p className="text-2xl font-mono font-bold tracking-widest text-text-primary">{c.invite_code}</p>
            <p className="text-xs text-text-tertiary mt-1">Lo comparte RR. HH. con su personal. Entran desde la app «B2Better Empresas» → Unirme.</p>
            <button onClick={async () => { await b2b.updateCompany({ p_id: c.id, p_new_code: true }); load(); }} className="text-xs text-primary-light mt-2 flex items-center gap-1"><RefreshCw className="w-3.5 h-3.5" /> Generar uno nuevo</button>
          </Card>
          <Card title="Permisos otorgados" className="md:col-span-3">
            <div className="grid grid-cols-3 gap-4 text-sm">
              <div><p className="text-2xl font-bold text-text-primary">{detail.counts.members_active - 0}</p><p className="text-xs text-text-tertiary">en el programa</p></div>
              <div><p className="text-2xl font-bold text-text-primary">{detail.counts.consent_wearable}</p><p className="text-xs text-text-tertiary">conectaron el reloj (opcional)</p></div>
              <div><p className="text-2xl font-bold text-text-primary">{detail.counts.consent_care}</p><p className="text-xs text-text-tertiary">aceptaron contacto del psicólogo</p></div>
            </div>
            <p className="text-[11px] text-text-tertiary mt-3">Los permisos se dan uno por uno en la app y se pueden quitar en cualquier momento.</p>
          </Card>
        </div>
      )}

      {tab === 'grupos' && <GroupsTab detail={detail} onChanged={load} />}
      {tab === 'personas' && <MembersTab detail={detail} members={members} onChanged={load} kodevant={kodevant} />}
      {tab === 'invitaciones' && <InvitesTab detail={detail} invites={invites} onChanged={load} kodevant={kodevant} />}
      {tab === 'auditoria' && kodevant && <AuditTab rows={audit} />}

      {editing && kodevant && <EditCompanyModal detail={detail} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); load(); }} />}
    </div>
  );
}

function Card({ title, right, children, className = '' }: { title: string; right?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-surface rounded-2xl border border-border/60 p-5 ${className}`}>
      <div className="flex items-center justify-between mb-3"><h3 className="text-xs font-bold text-text-secondary uppercase tracking-wider">{title}</h3>{right}</div>
      {children}
    </div>
  );
}

function GroupsTab({ detail, onChanged }: { detail: CompanyDetail; onChanged: () => void }) {
  const [err, setErr] = useState<string | null>(null);
  const run = async (fn: () => Promise<unknown>) => { try { await fn(); setErr(null); onChanged(); } catch (e) { setErr(e instanceof Error ? e.message : 'No se pudo guardar.'); } };
  const List = ({ title, items, onAdd, onDel, placeholder }: { title: string; items: { id: string; name: string }[]; onAdd: (v: string) => Promise<unknown>; onDel: (id: string) => Promise<unknown>; placeholder: string }) => {
    const [v, setV] = useState('');
    return (
      <Card title={title}>
        <div className="flex flex-wrap gap-2 mb-3">
          {items.length === 0 && <p className="text-xs text-text-tertiary">Sin {title.toLowerCase()} todavía.</p>}
          {items.map((i) => (
            <span key={i.id} className="inline-flex items-center gap-1.5 text-sm bg-card border border-border rounded-full pl-3 pr-1 py-1 text-text-primary">
              {i.name}
              <button onClick={() => run(() => onDel(i.id))} className="p-1 rounded-full hover:bg-background text-text-tertiary hover:text-error" title="Quitar (las personas quedan sin grupo)"><X className="w-3.5 h-3.5" /></button>
            </span>
          ))}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); if (v.trim()) { run(() => onAdd(v.trim())).then(() => setV('')); } }} className="flex gap-2">
          <input className={inputCls} value={v} onChange={(e) => setV(e.target.value)} placeholder={placeholder} />
          <Btn type="submit"><Plus className="w-4 h-4 mr-1 inline" />Agregar</Btn>
        </form>
      </Card>
    );
  };
  return (
    <div className="grid md:grid-cols-2 gap-4">
      {err && <Notice tone="red" className="md:col-span-2">{err}</Notice>}
      <List title="Áreas" items={detail.areas} placeholder="Planta, Ventas, Almacén…" onAdd={(n) => b2b.createGroup(detail.company.id, 'area', n)} onDel={(id) => b2b.deleteGroup(detail.company.id, 'area', id)} />
      <List title="Turnos" items={detail.shifts} placeholder="Día, Noche, Rotativo…" onAdd={(n) => b2b.createGroup(detail.company.id, 'shift', n)} onDel={(id) => b2b.deleteGroup(detail.company.id, 'shift', id)} />
      <Notice tone="blue" className="md:col-span-2">Los grupos con menos de {detail.company.min_group_size} personas no se muestran en el panel de RR. HH.: se juntan en «Otros». Se puede agrupar también por nivel (operativo, mando medio, gerencia) desde la ficha de cada persona.</Notice>
    </div>
  );
}

function MembersTab({ detail, members, onChanged, kodevant }: { detail: CompanyDetail; members: Member[]; onChanged: () => void; kodevant: boolean }) {
  const [q, setQ] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const active = members.filter((m) => m.status !== 'removed' && (!q || m.display_name.toLowerCase().includes(q.toLowerCase()) || (m.work_email ?? '').toLowerCase().includes(q.toLowerCase())));
  const save = async (m: Member, p: Parameters<typeof b2b.setMember>[2]) => { try { await b2b.setMember(detail.company.id, m.id, p); onChanged(); } catch (e) { setErr(e instanceof Error ? e.message : 'No se pudo guardar.'); } };
  const sel = inputCls + ' !w-auto py-1.5 text-xs';
  return (
    <div>
      {err && <Notice tone="red" className="mb-3">{err}</Notice>}
      <div className="flex items-center justify-between mb-3">
        <input className={inputCls + ' max-w-xs'} placeholder="Buscar por nombre o correo" value={q} onChange={(e) => setQ(e.target.value)} />
        <p className="text-xs text-text-tertiary">{active.filter((m) => m.status === 'active').length} activas · {active.filter((m) => m.status === 'suspended').length} suspendidas</p>
      </div>
      <div className="bg-surface rounded-2xl border border-border/60 overflow-x-auto">
        <table className="w-full min-w-[860px]">
          <thead><tr className="border-b border-border">
            {['Persona', 'Rol', 'Área', 'Turno', 'Nivel', 'Estado', 'Entró'].map((h) => <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-text-tertiary uppercase tracking-wider">{h}</th>)}
          </tr></thead>
          <tbody>
            {active.map((m) => (
              <tr key={m.id} className="border-b border-border/50">
                <td className="px-4 py-3"><p className="text-sm font-medium text-text-primary">{m.display_name}</p><p className="text-xs text-text-tertiary">{m.work_email ?? ''}</p></td>
                <td className="px-4 py-3">
                  <select className={sel} value={m.role} onChange={(e) => save(m, { p_role: e.target.value as MemberRole })} disabled={!kodevant && m.role !== 'employee'}>
                    {Object.entries(ROLE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </td>
                <td className="px-4 py-3"><select className={sel} value={m.area_id ?? ''} onChange={(e) => save(m, { p_area_id: e.target.value || null })}><option value="">—</option>{detail.areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></td>
                <td className="px-4 py-3"><select className={sel} value={m.shift_id ?? ''} onChange={(e) => save(m, { p_shift_id: e.target.value || null })}><option value="">—</option>{detail.shifts.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></td>
                <td className="px-4 py-3"><select className={sel} value={m.job_level ?? ''} onChange={(e) => save(m, { p_job_level: e.target.value || null })}><option value="">—</option>{LEVELS.map((l) => <option key={l} value={l}>{l === 'mando_medio' ? 'Mando medio' : l[0].toUpperCase() + l.slice(1)}</option>)}</select></td>
                <td className="px-4 py-3"><Pill tone={m.status === 'active' ? 'green' : m.status === 'suspended' ? 'gold' : 'gray'}>{m.status === 'active' ? 'Activa' : m.status === 'suspended' ? 'Suspendida' : 'Invitada'}</Pill></td>
                <td className="px-4 py-3 text-xs text-text-secondary">{fmtDate(m.joined_at)}</td>
              </tr>
            ))}
            {active.length === 0 && <tr><td colSpan={7} className="px-6 py-12 text-center text-text-tertiary text-sm">Todavía no entró nadie. Compartí el código o invitá por correo.</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="text-[11px] text-text-tertiary mt-3">Acá solo hay datos laborales (nombre, correo de trabajo, área, turno). Los check-ins, puntajes y datos del reloj de cada persona no están en este panel.</p>
    </div>
  );
}

function InvitesTab({ detail, invites, onChanged, kodevant }: { detail: CompanyDetail; invites: Invite[]; onChanged: () => void; kodevant: boolean }) {
  const [f, setF] = useState({ email: '', role: 'employee' as MemberRole, area: '', shift: '', level: '' });
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await b2b.invite(detail.company.id, f.email, f.role, f.area || null, f.shift || null, f.level || null);
      setF({ email: '', role: 'employee', area: '', shift: '', level: '' }); setErr(null); setOk('Invitación lista. La persona entra desde la app con el código.');
      onChanged();
    } catch (er) { setOk(null); setErr(er instanceof Error ? er.message : 'No se pudo invitar.'); }
  };
  return (
    <div className="grid md:grid-cols-5 gap-4">
      <form onSubmit={submit} className="md:col-span-2 bg-surface rounded-2xl border border-border/60 p-5 space-y-3 h-fit">
        <h3 className="text-xs font-bold text-text-secondary uppercase tracking-wider">Preparar una invitación</h3>
        <Field label="Correo de trabajo"><input type="email" required className={inputCls} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="nombre@empresa.com" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Rol"><select className={inputCls} value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as MemberRole })}>{(Object.keys(ROLE_LABEL) as MemberRole[]).filter((r) => kodevant || r !== 'company_admin').map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</select></Field>
          <Field label="Nivel"><select className={inputCls} value={f.level} onChange={(e) => setF({ ...f, level: e.target.value })}><option value="">—</option>{LEVELS.map((l) => <option key={l} value={l}>{l === 'mando_medio' ? 'Mando medio' : l[0].toUpperCase() + l.slice(1)}</option>)}</select></Field>
          <Field label="Área"><select className={inputCls} value={f.area} onChange={(e) => setF({ ...f, area: e.target.value })}><option value="">—</option>{detail.areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></Field>
          <Field label="Turno"><select className={inputCls} value={f.shift} onChange={(e) => setF({ ...f, shift: e.target.value })}><option value="">—</option>{detail.shifts.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
        </div>
        {err && <Notice tone="red">{err}</Notice>}
        {ok && <Notice tone="green">{ok}</Notice>}
        <Btn type="submit" className="w-full"><Mail className="w-4 h-4 mr-1.5 inline" />Guardar invitación</Btn>
        <p className="text-[11px] text-text-tertiary">Cuando la persona se una con su correo, queda asignada a esa área y turno automáticamente. El envío del correo sale desde «Email Marketing» o lo comparte RR. HH.</p>
      </form>
      <div className="md:col-span-3 bg-surface rounded-2xl border border-border/60 overflow-hidden">
        <table className="w-full">
          <thead><tr className="border-b border-border">{['Correo', 'Rol', 'Área / Turno', 'Estado', 'Creada'].map((h) => <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-text-tertiary uppercase tracking-wider">{h}</th>)}</tr></thead>
          <tbody>
            {invites.map((i) => (
              <tr key={i.id} className="border-b border-border/50">
                <td className="px-4 py-3 text-sm text-text-primary">{i.email}</td>
                <td className="px-4 py-3 text-xs text-text-secondary">{ROLE_LABEL[i.role]}</td>
                <td className="px-4 py-3 text-xs text-text-secondary">{[detail.areas.find((a) => a.id === i.area_id)?.name, detail.shifts.find((s) => s.id === i.shift_id)?.name].filter(Boolean).join(' · ') || '—'}</td>
                <td className="px-4 py-3"><Pill tone={i.status === 'pending' ? 'gold' : i.status === 'used' ? 'green' : 'gray'}>{i.status === 'pending' ? 'Pendiente' : i.status === 'used' ? 'Usada' : 'Cancelada'}</Pill></td>
                <td className="px-4 py-3 text-xs text-text-tertiary">{fmtDate(i.created_at)}</td>
              </tr>
            ))}
            {invites.length === 0 && <tr><td colSpan={5} className="px-6 py-12 text-center text-text-tertiary text-sm">Sin invitaciones.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AuditTab({ rows }: { rows: AuditRow[] }) {
  return (
    <div className="bg-surface rounded-2xl border border-border/60 overflow-hidden">
      <table className="w-full">
        <thead><tr className="border-b border-border">{['Cuándo', 'Acción', 'Objeto', 'Detalle'].map((h) => <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-text-tertiary uppercase tracking-wider">{h}</th>)}</tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-b border-border/50">
              <td className="px-4 py-2.5 text-xs text-text-secondary whitespace-nowrap">{fmtDateTime(r.created_at)}</td>
              <td className="px-4 py-2.5 text-xs font-mono text-text-primary">{r.action}</td>
              <td className="px-4 py-2.5 text-xs text-text-tertiary font-mono">{r.target ?? '—'}</td>
              <td className="px-4 py-2.5 text-xs text-text-tertiary font-mono max-w-md truncate">{JSON.stringify(r.meta)}</td>
            </tr>
          ))}
          {rows.length === 0 && <tr><td colSpan={4} className="px-6 py-12 text-center text-text-tertiary text-sm">Sin movimientos todavía.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

function EditCompanyModal({ detail, onClose, onSaved }: { detail: CompanyDetail; onClose: () => void; onSaved: () => void }) {
  const c = detail.company;
  const [f, setF] = useState({ name: c.name, brand: c.brand_name ?? '', status: c.status, quota: String(c.session_quota_month), indQuota: String(c.individual_quota_month), dpa: c.dpa_signed, start: c.contract_start ?? '', end: c.contract_end ?? '', price: String(c.price_month), size: c.size_hint ?? '', notes: c.notes ?? '' });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value });
  const save = async () => {
    setSaving(true); setErr(null);
    try {
      await b2b.updateCompany({ p_id: c.id, p_name: f.name, p_brand: f.brand || null, p_status: f.status, p_quota: Number(f.quota) || 0, p_ind_quota: Number(f.indQuota) || 0, p_dpa: f.dpa, p_start: f.start || null, p_end: f.end || null, p_price: Number(f.price) || 0, p_size: f.size || null, p_notes: f.notes || null });
      onSaved();
    } catch (e) { setErr(e instanceof Error ? e.message : 'No se pudo guardar.'); } finally { setSaving(false); }
  };
  return (
    <Modal title="Editar empresa" onClose={onClose} wide>
      <div className="grid grid-cols-3 gap-3">
        <Field label="Nombre"><input className={inputCls} value={f.name} onChange={set('name')} /></Field>
        <Field label="Programa"><input className={inputCls} value={f.brand} onChange={set('brand')} /></Field>
        <Field label="Estado"><select className={inputCls} value={f.status} onChange={set('status')}>{Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <Field label="Inicio"><input type="date" className={inputCls} value={f.start} onChange={set('start')} /></Field>
        <Field label="Fin"><input type="date" className={inputCls} value={f.end} onChange={set('end')} /></Field>
        <Field label="Precio / mes"><input type="number" className={inputCls} value={f.price} onChange={set('price')} /></Field>
        <Field label="Sesiones individuales"><input type="number" className={inputCls} value={f.indQuota} onChange={set('indQuota')} /></Field>
        <Field label="Sesiones grupales"><input type="number" className={inputCls} value={f.quota} onChange={set('quota')} /></Field>
        <Field label="Tamaño"><input className={inputCls} value={f.size} onChange={set('size')} /></Field>
        <Field label="Notas" ><textarea className={inputCls} rows={2} value={f.notes} onChange={set('notes')} /></Field>
        <label className="flex items-center gap-2 text-sm text-text-secondary col-span-2"><input type="checkbox" checked={f.dpa} onChange={set('dpa')} /> Acuerdo de tratamiento de datos firmado</label>
      </div>
      {err && <Notice tone="red" className="mt-3">{err}</Notice>}
      <div className="flex justify-end gap-2 mt-4"><Btn kind="ghost" onClick={onClose}>Cancelar</Btn><Btn onClick={save} disabled={saving}>{saving ? 'Guardando…' : 'Guardar'}</Btn></div>
    </Modal>
  );
}
