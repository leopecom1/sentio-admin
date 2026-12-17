import { useCallback, useEffect, useState } from 'react';
import { Building2, Plus, Copy, RefreshCw, Check, ChevronRight } from 'lucide-react';
import { b2b, STATUS_LABEL, ROLE_LABEL, fmtDate, type Company, type CompanyDetail } from '../../lib/b2b';
import { Modal, Btn, Field, inputCls, Pill, Notice } from '../../components/empresas/ui';

type Row = Company & { counts?: CompanyDetail['counts'] };

export function EmpresasPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [recalc, setRecalc] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const companies = await b2b.listCompanies();
      const details = await Promise.all(companies.map((c) => b2b.companyDetail(c.id).catch(() => null)));
      setRows(companies.map((c, i) => ({ ...c, counts: details[i]?.counts })));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudieron cargar las empresas.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const copy = async (code: string) => {
    await navigator.clipboard?.writeText(code).catch(() => undefined);
    setCopied(code);
    setTimeout(() => setCopied(null), 1500);
  };

  const recompute = async () => {
    setRecalc('Calculando…');
    try {
      const r = await b2b.recompute();
      setRecalc(`Listo: ${r.scores} puntajes, ${r.companies} empresas.`);
      await load();
    } catch (e) {
      setRecalc(e instanceof Error ? e.message : 'No se pudo recalcular.');
    }
  };

  return (
    <div className="max-w-7xl">
      <div className="mb-8 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Empresas</h1>
          <p className="text-text-secondary mt-1">Programas de bienestar laboral: empresas, contratos y personas con acceso al panel.</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Btn kind="ghost" onClick={recompute} title="Recalcula los puntajes de hoy y los promedios de la semana"><RefreshCw className="w-4 h-4 mr-1.5 inline" />Recalcular</Btn>
          <Btn onClick={() => setCreating(true)}><Plus className="w-4 h-4 mr-1.5 inline" />Nueva empresa</Btn>
        </div>
      </div>

      {recalc && <p className="text-xs text-text-tertiary mb-3">{recalc}</p>}
      {error && <Notice tone="red">{error}</Notice>}

      <div className="bg-surface rounded-2xl border border-border/60 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border">
              <th className="text-left px-6 py-4 text-xs font-semibold text-text-tertiary uppercase tracking-wider">Empresa</th>
              <th className="text-left px-6 py-4 text-xs font-semibold text-text-tertiary uppercase tracking-wider">Estado</th>
              <th className="text-left px-6 py-4 text-xs font-semibold text-text-tertiary uppercase tracking-wider">Personas</th>
              <th className="text-left px-6 py-4 text-xs font-semibold text-text-tertiary uppercase tracking-wider">Contrato</th>
              <th className="text-left px-6 py-4 text-xs font-semibold text-text-tertiary uppercase tracking-wider">Sesiones / mes</th>
              <th className="text-left px-6 py-4 text-xs font-semibold text-text-tertiary uppercase tracking-wider">Código</th>
              <th className="px-6 py-4"></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} className="px-6 py-12 text-center text-text-tertiary text-sm">Cargando...</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={7} className="px-6 py-12 text-center text-text-tertiary text-sm">Todavía no hay empresas. Creá la primera.</td></tr>
            ) : (
              rows.map((c) => (
                <tr key={c.id} className="border-b border-border/50 hover:bg-card/40 transition-colors cursor-pointer" onClick={() => (window.location.href = `/empresas/${c.id}`)}>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm" style={{ background: `${c.primary_color ?? '#3030FF'}22`, color: c.primary_color ?? '#6E6EFF' }}>
                        {c.name.charAt(0)}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-text-primary">{c.name}</p>
                        <p className="text-xs text-text-tertiary">{c.brand_name ? `Programa: ${c.brand_name}` : c.country} · {c.size_hint || 'tamaño sin declarar'}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4"><Pill tone={c.status === 'active' ? 'green' : c.status === 'pilot' ? 'blue' : c.status === 'paused' ? 'gold' : 'gray'}>{STATUS_LABEL[c.status]}</Pill></td>
                  <td className="px-6 py-4 text-sm text-text-primary">{c.counts ? `${c.counts.members_active} activas` : '—'}<span className="text-text-tertiary text-xs"> · {c.counts?.hr_users ?? 0} RR. HH.</span></td>
                  <td className="px-6 py-4 text-sm text-text-secondary">{fmtDate(c.contract_start)} → {fmtDate(c.contract_end)}{c.dpa_signed && <span className="ml-2 text-[11px] text-accent">DPA ✓</span>}</td>
                  <td className="px-6 py-4 text-sm text-text-secondary">{c.individual_quota_month} ind. · {c.session_quota_month} gral.</td>
                  <td className="px-6 py-4">
                    <button onClick={(e) => { e.stopPropagation(); copy(c.invite_code); }} className="flex items-center gap-1.5 text-xs font-mono px-2.5 py-1 rounded-lg bg-card border border-border hover:border-primary">
                      {c.invite_code}{copied === c.invite_code ? <Check className="w-3.5 h-3.5 text-accent" /> : <Copy className="w-3.5 h-3.5 text-text-tertiary" />}
                    </button>
                  </td>
                  <td className="px-6 py-4 text-text-tertiary"><ChevronRight className="w-4 h-4" /></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="grid md:grid-cols-3 gap-4 mt-6">
        <Notice tone="blue"><b className="text-text-primary">Qué ve cada rol.</b> RR. HH.: solo promedios de grupos de 5 o más. Admin. de empresa: además áreas, turnos e invitaciones. Psicólogo: turnos y personas que le dieron permiso.</Notice>
        <Notice tone="green"><b className="text-text-primary">Roles del panel.</b> {(['hr', 'company_admin', 'psychologist'] as const).map((r) => ROLE_LABEL[r]).join(' · ')}. Se asignan al invitar desde la ficha de la empresa.</Notice>
        <Notice tone="gold"><b className="text-text-primary">Cálculo automático.</b> Cada hora se recalcula el puntaje del día y los lunes los promedios de la semana. «Recalcular» lo hace ahora.</Notice>
      </div>

      {creating && <CreateCompanyModal onClose={() => setCreating(false)} onCreated={(id) => (window.location.href = `/empresas/${id}`)} />}
    </div>
  );
}

function CreateCompanyModal({ onClose, onCreated }: { onClose: () => void; onCreated: (id: string) => void }) {
  const [f, setF] = useState({ name: '', brand: '', country: 'EC', status: 'pilot', quota: '60', indQuota: '45', dpa: false, start: '', end: '', price: '', size: '', color: '#3030FF' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value });

  const save = async () => {
    if (!f.name.trim()) { setError('Ingresá el nombre de la empresa.'); return; }
    setSaving(true); setError(null);
    try {
      const c = await b2b.createCompany({
        p_name: f.name, p_brand: f.brand || null, p_country: f.country, p_status: f.status,
        p_quota: Number(f.quota) || 0, p_ind_quota: Number(f.indQuota) || 0, p_dpa: f.dpa,
        p_start: f.start || null, p_end: f.end || null, p_price: Number(f.price) || 0, p_size: f.size || null, p_notes: null, p_color: f.color,
      });
      onCreated(c.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo crear la empresa.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Nueva empresa" onClose={onClose}>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Nombre de la empresa"><input className={inputCls} value={f.name} onChange={set('name')} placeholder="Industrias Norte S.A." /></Field>
          <Field label="Nombre del programa (opcional)" hint="Lo que ven los empleados en la app"><input className={inputCls} value={f.brand} onChange={set('brand')} placeholder="Programa Norte" /></Field>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Field label="País"><input className={inputCls} value={f.country} onChange={set('country')} /></Field>
          <Field label="Estado"><select className={inputCls} value={f.status} onChange={set('status')}>{Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
          <Field label="Tamaño"><input className={inputCls} value={f.size} onChange={set('size')} placeholder="200-500" /></Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Inicio del contrato"><input type="date" className={inputCls} value={f.start} onChange={set('start')} /></Field>
          <Field label="Fin del contrato"><input type="date" className={inputCls} value={f.end} onChange={set('end')} /></Field>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Sesiones individuales / mes"><input type="number" className={inputCls} value={f.indQuota} onChange={set('indQuota')} /></Field>
          <Field label="Sesiones grupales / mes"><input type="number" className={inputCls} value={f.quota} onChange={set('quota')} /></Field>
          <Field label="Precio / mes (USD)"><input type="number" className={inputCls} value={f.price} onChange={set('price')} /></Field>
        </div>
        <label className="flex items-center gap-2 text-sm text-text-secondary"><input type="checkbox" checked={f.dpa} onChange={set('dpa')} /> Acuerdo de tratamiento de datos firmado</label>
        {error && <Notice tone="red">{error}</Notice>}
        <div className="flex justify-end gap-2 pt-2">
          <Btn kind="ghost" onClick={onClose}>Cancelar</Btn>
          <Btn onClick={save} disabled={saving}>{saving ? 'Creando…' : 'Crear empresa'}</Btn>
        </div>
        <p className="text-[11px] text-text-tertiary flex items-center gap-1"><Building2 className="w-3.5 h-3.5" /> Se genera un código de invitación de 8 caracteres para que el personal se una desde la app.</p>
      </div>
    </Modal>
  );
}
