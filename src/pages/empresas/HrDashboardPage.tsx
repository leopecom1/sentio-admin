import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, Activity, Watch, CalendarCheck, Lock, AlertTriangle, CheckCircle2, XCircle, RefreshCw } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { b2b, fmtDate, fmtDateTime, GROUP_TYPE_LABEL, type HrOverview, type Snapshot, type Alert } from '../../lib/b2b';
import { Card, Btn, StateBar, StatePill, Notice, Pill } from '../../components/empresas/ui';

export function HrDashboardPage({ companyId, kodevant, companies, canManageTeam }: { companyId: string | null; kodevant: boolean; companies?: { id: string; name: string }[]; canManageTeam?: boolean }) {
  const [data, setData] = useState<HrOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pick, setPick] = useState<string>(companyId ?? companies?.[0]?.id ?? '');
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async (id: string) => {
    setLoading(true);
    try {
      setData(await b2b.hrOverview(id || null));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cargar el resumen.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(pick); }, [pick, load]);

  const act = async (a: Alert, state: 'actioned' | 'closed', action?: string | null) => {
    setBusy(a.id);
    try { await b2b.setAlert(a.id, state, action ?? undefined); await load(pick); } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo actualizar la alerta.'); } finally { setBusy(null); }
  };

  if (loading && !data) return <p className="text-text-tertiary mt-8">Cargando...</p>;
  if (error) return <div className="mt-8 max-w-3xl"><Notice tone="red">{error}</Notice></div>;
  if (!data) return null;

  const cs = data.company_snapshot;
  const groups = data.groups.filter((g) => g.group_type !== 'company');
  const byType = (t: Snapshot['group_type']) => groups.filter((g) => g.group_type === t);
  const week = data.week_start ? new Date(`${data.week_start}T12:00:00Z`) : null;
  const weekLabel = week ? `Semana del ${fmtDate(data.week_start)} al ${fmtDate(new Date(week.getTime() + 6 * 86400000).toISOString().slice(0, 10))}` : 'Sin promedios calculados todavía';

  return (
    <div className="max-w-7xl">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          {kodevant && companies && companies.length > 0 && (
            <select value={pick} onChange={(e) => setPick(e.target.value)} className="mb-2 px-3 py-1.5 bg-surface border border-border rounded-xl text-xs text-text-secondary">
              {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          )}
          <h1 className="text-2xl font-bold text-text-primary">Cómo está el equipo</h1>
          <p className="text-text-secondary mt-1 text-sm">
            {data.company.brand_name || data.company.name} · {data.people} {data.people === 1 ? 'persona' : 'personas'} en el programa · {weekLabel}
            {data.invited_pending > 0 && ` · ${data.invited_pending} ${data.invited_pending === 1 ? 'invitación pendiente' : 'invitaciones pendientes'}`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Btn kind="ghost" small onClick={() => load(pick)}><RefreshCw className="w-3.5 h-3.5 mr-1 inline" />Actualizar</Btn>
          {canManageTeam && <Link to="/equipo" className="px-3 py-1.5 text-xs rounded-xl font-semibold bg-card text-text-secondary hover:text-text-primary border border-border">Equipo e invitaciones</Link>}
        </div>
      </div>

      {!cs ? (
        <Notice tone="blue">
          <p className="font-semibold text-text-primary mb-1">Todavía no hay promedios para mostrar.</p>
          <p>Aparecen cuando un grupo de 5 o más personas hace su check-in y corre el cálculo semanal (los lunes, o «Recalcular» desde Kodevant). Mientras tanto, podés preparar áreas, turnos e invitaciones.</p>
        </Notice>
      ) : (
        <>
          <div className="grid md:grid-cols-4 gap-4 mb-6">
            <Card title="Estado del equipo">
              <p className="text-3xl font-bold text-text-primary">{Math.round((100 * cs.n_good) / cs.n_total)} %<span className="text-sm text-text-tertiary font-medium ml-2">en buen estado</span></p>
              <div className="mt-3"><StateBar good={cs.n_good} fair={cs.n_fair} alert={cs.n_alert} total={cs.n_total} /></div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-text-secondary mt-2">
                <span><i className="inline-block w-2.5 h-2.5 rounded-sm mr-1.5" style={{ background: '#2FA36B' }} />Bueno {Math.round((100 * cs.n_good) / cs.n_total)} %</span>
                <span><i className="inline-block w-2.5 h-2.5 rounded-sm mr-1.5" style={{ background: '#E2A92C' }} />Regular {Math.round((100 * cs.n_fair) / cs.n_total)} %</span>
                <span><i className="inline-block w-2.5 h-2.5 rounded-sm mr-1.5" style={{ background: '#E0523C' }} />En alerta {Math.round((100 * cs.n_alert) / cs.n_total)} %</span>
              </div>
              <p className="text-[11px] text-text-tertiary mt-2">{cs.n_scored} de {cs.n_total} personas con check-in esta semana</p>
            </Card>
            <Card title="Check-in semanal"><p className="text-3xl font-bold text-text-primary">{Math.round(cs.pct_checkin)} %</p><p className="text-xs text-text-tertiary mt-2">{cs.n_checkin_week} personas registraron cómo estaban al menos una vez</p></Card>
            <Card title="Con el reloj conectado"><p className="text-3xl font-bold text-text-primary">{Math.round(cs.pct_wearable)} %</p><p className="text-xs text-text-tertiary mt-2">{cs.n_wearable} personas dieron ese permiso y sincronizaron</p></Card>
            <Card title="Sesiones con el psicólogo"><p className="text-3xl font-bold text-text-primary">{data.care.individual_used} <span className="text-base text-text-tertiary">/ {data.company.individual_quota_month}</span></p><p className="text-xs text-text-tertiary mt-2">individuales este mes · {data.care.group_used} grupales</p></Card>
          </div>

          <div className="grid lg:grid-cols-3 gap-4 mb-6">
            <div className="lg:col-span-2">
              <GroupTable title="Por área" rows={byType('area')} min={data.company.min_group_size} />
              <div className="mt-4"><GroupTable title="Por turno" rows={byType('shift')} min={data.company.min_group_size} /></div>
              {byType('level').length > 0 && <div className="mt-4"><GroupTable title="Por nivel" rows={byType('level')} min={data.company.min_group_size} /></div>}
            </div>
            <Card title="Alertas colectivas">
              {data.alerts_open.length === 0 && <p className="text-xs text-text-tertiary">Sin alertas abiertas. Cuando un grupo entra en zona de alerta dos semanas seguidas, aparece acá con una acción sugerida.</p>}
              {data.alerts_open.map((a) => (
                <div key={a.id} className="border-l-4 rounded-xl p-3 mb-3 bg-card/60" style={{ borderColor: a.kind === 'zone' ? '#E0523C' : '#E2A92C' }}>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-text-primary">{a.group_name} <span className="text-text-tertiary font-normal">· {GROUP_TYPE_LABEL[a.group_type]}</span></p>
                    <Pill tone="gold">{a.weeks_in_zone} {a.weeks_in_zone === 1 ? 'semana' : 'semanas'}</Pill>
                  </div>
                  <p className="text-xs text-text-secondary mt-1">{a.detail}</p>
                  <p className="text-xs text-text-tertiary mt-1">Sugerencia: {a.suggested}</p>
                  <div className="flex gap-2 mt-2">
                    <Btn small onClick={() => act(a, 'actioned', 'Sesión grupal propuesta')} disabled={busy === a.id}>Proponer sesión grupal</Btn>
                    <Btn small kind="ghost" onClick={() => act(a, 'actioned', a.kind === 'checkin_drop' ? 'Recordatorio enviado' : 'En seguimiento')} disabled={busy === a.id}>{a.kind === 'checkin_drop' ? 'Enviar recordatorio' : 'Marcar en seguimiento'}</Btn>
                    <Btn small kind="ghost" title="Cerrar alerta" onClick={() => act(a, 'closed', null)} disabled={busy === a.id}><XCircle className="w-3.5 h-3.5" /></Btn>
                  </div>
                </div>
              ))}
              {data.alerts_closed_count > 0 && <p className="text-[11px] text-text-tertiary">{data.alerts_closed_count} alertas atendidas o cerradas</p>}
            </Card>
          </div>

          <div className="grid lg:grid-cols-3 gap-4">
            <Card title="Tendencia de las últimas semanas">
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={[...data.trend].reverse().map((t) => ({ name: fmtDate(t.week_start).replace('.', ''), alerta: Number(t.pct_alert), checkin: Number(t.pct_checkin) }))} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid stroke="#232328" strokeDasharray="3 3" />
                    <XAxis dataKey="name" tick={{ fill: '#5C5C66', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fill: '#5C5C66', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}%`} />
                    <Tooltip contentStyle={{ background: '#18181B', border: '#232328', borderRadius: 12, fontSize: 12 }} formatter={(v, n) => [`${v} %`, n === 'alerta' ? 'En zona de alerta' : 'Check-in semanal'] as [string, string]} />
                    <Line type="monotone" dataKey="checkin" stroke="#3030FF" strokeWidth={2.5} dot={false} />
                    <Line type="monotone" dataKey="alerta" stroke="#E0523C" strokeWidth={2.5} strokeDasharray="6 4" dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="flex gap-4 text-xs text-text-tertiary mt-1">
                <span><i className="inline-block w-3 h-0.5 mr-1.5 align-middle" style={{ background: '#3030FF' }} />Check-in semanal</span>
                <span><i className="inline-block w-3 h-0.5 mr-1.5 align-middle" style={{ background: '#E0523C' }} />Gente en zona de alerta</span>
              </div>
            </Card>
            <Card title="Cuidado">
              <p className="text-sm text-text-primary font-semibold">Individuales: {data.care.individual_used} de {data.company.individual_quota_month}</p>
              <div className="h-2.5 rounded-full bg-card mt-2 overflow-hidden"><div className="h-full" style={{ width: `${Math.min(100, (100 * data.care.individual_used) / Math.max(1, data.company.individual_quota_month))}%`, background: '#3030FF' }} /></div>
              <p className="text-sm text-text-primary font-semibold mt-4">Grupales: {data.care.group_used} de {data.company.session_quota_month}</p>
              <div className="h-2.5 rounded-full bg-card mt-2 overflow-hidden"><div className="h-full" style={{ width: `${Math.min(100, (100 * data.care.group_used) / Math.max(1, data.company.session_quota_month))}%`, background: '#3030FF' }} /></div>
              <p className="text-xs text-text-tertiary mt-3">{data.care.sessions_done_total} sesiones realizadas en total{data.care.next_group ? ` · próxima grupal: ${fmtDateTime(data.care.next_group.at)}${data.care.next_group.group ? ` (${data.care.next_group.group})` : ''}` : ''}</p>
            </Card>
            <Card title="Privacidad del programa">
              <ul className="text-xs text-text-secondary space-y-2">
                <li className="flex gap-2"><Lock className="w-3.5 h-3.5 mt-0.5 shrink-0 text-accent" />Nunca ves nombres, puntajes individuales ni datos del reloj.</li>
                <li className="flex gap-2"><Users className="w-3.5 h-3.5 mt-0.5 shrink-0 text-accent" />Grupos de menos de {data.company.min_group_size} personas se ocultan o se juntan en «Otros».</li>
                <li className="flex gap-2"><CheckCircle2 className="w-3.5 h-3.5 mt-0.5 shrink-0 text-accent" />Cada persona da sus permisos por separado y puede quitarlos.</li>
                <li className="flex gap-2"><Activity className="w-3.5 h-3.5 mt-0.5 shrink-0 text-accent" />Cada consulta a este panel queda en la auditoría.</li>
                <li className="flex gap-2"><Watch className="w-3.5 h-3.5 mt-0.5 shrink-0 text-accent" />El reloj es opcional: solo sueño, ritmo en reposo y variabilidad, resumidos por día.</li>
                <li className="flex gap-2"><CalendarCheck className="w-3.5 h-3.5 mt-0.5 shrink-0 text-accent" />De las sesiones solo sabés que hubo sesión y cuánto duró.</li>
              </ul>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

function GroupTable({ title, rows, min }: { title: string; rows: Snapshot[]; min: number }) {
  const others = rows.find((r) => r.group_name === 'Otros');
  const named = rows.filter((r) => r.group_name !== 'Otros').sort((a, b) => b.pct_alert - a.pct_alert);
  return (
    <Card title={title}>
      {rows.length === 0 ? (
        <p className="text-xs text-text-tertiary">Sin grupos con {min} o más personas todavía. Asigná áreas y turnos en «Equipo».</p>
      ) : (
        <div className="divide-y divide-border/60">
          {named.map((g) => (
            <div key={g.id} className="grid grid-cols-[160px_1fr_110px] items-center gap-3 py-2.5">
              <div className="min-w-0"><p className="text-sm font-medium text-text-primary truncate">{g.group_name}</p><p className="text-[11px] text-text-tertiary">{g.n_total} personas · {g.n_scored} con datos</p></div>
              <StateBar good={g.n_good} fair={g.n_fair} alert={g.n_alert} total={g.n_total} />
              <div className="text-right"><StatePill state={g.state} /><p className="text-[11px] text-text-tertiary mt-0.5">check-in {Math.round(g.pct_checkin)} % · reloj {Math.round(g.pct_wearable)} %</p></div>
            </div>
          ))}
          {others && (
            <div className="grid grid-cols-[160px_1fr_110px] items-center gap-3 py-2.5 opacity-80">
              <div className="min-w-0"><p className="text-sm font-medium text-text-secondary truncate">Otros</p><p className="text-[11px] text-text-tertiary">{others.n_total} personas de grupos chicos</p></div>
              <StateBar good={others.n_good} fair={others.n_fair} alert={others.n_alert} total={others.n_total} />
              <div className="text-right"><StatePill state={others.state} /><p className="text-[11px] text-text-tertiary mt-0.5">check-in {Math.round(others.pct_checkin)} %</p></div>
            </div>
          )}
        </div>
      )}
      {rows.length > 0 && <p className="text-[11px] text-text-tertiary mt-2 flex items-center gap-1"><AlertTriangle className="w-3 h-3" /> Los grupos con menos de {min} personas no se muestran por nombre.</p>}
    </Card>
  );
}
