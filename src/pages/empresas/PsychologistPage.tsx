import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, CheckCircle2, Lock, Video } from 'lucide-react';
import { b2b, APPT_LABEL, fmtDateTime, type Appointment } from '../../lib/b2b';
import { Card, Btn, Field, inputCls, Pill, Notice } from '../../components/empresas/ui';

/** Consola del psicólogo: turnos, agenda y notas privadas. A la empresa solo llega «hubo sesión». */
export function PsychologistPage({ kodevant }: { kodevant: boolean }) {
  const [rows, setRows] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [when, setWhen] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    try { setRows(await b2b.appointments()); setError(null); } catch (e) { setError(e instanceof Error ? e.message : 'No se pudieron cargar los turnos.'); } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const save = async (p: Parameters<typeof b2b.setAppointment>[0]) => {
    try { await b2b.setAppointment(p); await load(); } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo guardar.'); }
  };

  const active = rows.filter((a) => a.state === 'requested' || a.state === 'scheduled');
  const past = rows.filter((a) => a.state === 'done' || a.state === 'cancelled');

  return (
    <div className="max-w-6xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-text-primary">Turnos</h1>
        <p className="text-text-secondary mt-1 text-sm">Personas que pidieron acompañamiento. Solo aparecen quienes dieron el permiso de contacto.</p>
      </div>
      {error && <Notice tone="red" className="mb-3">{error}</Notice>}
      {loading ? <p className="text-text-tertiary">Cargando...</p> : active.length === 0 && past.length === 0 ? (
        <Notice tone="blue">Todavía no hay turnos. Cuando alguien pide turno desde la app, aparece acá.</Notice>
      ) : (
        <div className="grid lg:grid-cols-2 gap-4">
          <div>
            <h3 className="text-xs font-bold text-text-secondary uppercase tracking-wider mb-3">Pendientes y confirmados · {active.length}</h3>
            <div className="space-y-3">
              {active.map((a) => (
                <Card key={a.id}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-text-primary">{a.kind === 'group' ? `Sesión grupal · ${a.group_name ?? ''}` : (a.person ?? 'Persona')}</p>
                      <p className="text-xs text-text-tertiary">{a.kind === 'individual' && [a.area, a.shift].filter(Boolean).join(' · ')}</p>
                      {a.requested_slots && <p className="text-xs text-text-secondary mt-1">Disponibilidad: {a.requested_slots}</p>}
                      {a.scheduled_at && <p className="text-xs text-text-primary mt-1 flex items-center gap-1"><Video className="w-3.5 h-3.5" /> {fmtDateTime(a.scheduled_at)} · {a.duration_min} min</p>}
                    </div>
                    <Pill tone={a.state === 'scheduled' ? 'green' : 'gold'}>{APPT_LABEL[a.state]}</Pill>
                  </div>
                  <div className="grid grid-cols-2 gap-2 mt-3">
                    <Field label="Confirmar para (fecha y hora)"><input type="datetime-local" className={inputCls} value={when[a.id] ?? ''} onChange={(e) => setWhen({ ...when, [a.id]: e.target.value })} /></Field>
                    <div className="flex items-end"><Btn className="w-full" onClick={() => when[a.id] && save({ p_id: a.id, p_state: 'scheduled', p_scheduled_at: new Date(when[a.id]).toISOString() })} disabled={!when[a.id]}><CalendarDays className="w-4 h-4 mr-1.5 inline" />Confirmar</Btn></div>
                  </div>
                  <Field label="Notas privadas (solo vos)">
                    <textarea rows={2} className={inputCls} placeholder="Lo que se habla en sesión nunca llega a la empresa" value={notes[a.id] ?? a.notes_private ?? ''} onChange={(e) => setNotes({ ...notes, [a.id]: e.target.value })} />
                  </Field>
                  <div className="flex gap-2 mt-3">
                    <Btn kind="ghost" small onClick={() => save({ p_id: a.id, p_notes: notes[a.id] ?? a.notes_private ?? '' })} disabled={notes[a.id] === undefined || notes[a.id] === (a.notes_private ?? '')}>Guardar notas</Btn>
                    <Btn small onClick={() => save({ p_id: a.id, p_state: 'done' })} disabled={a.state !== 'scheduled'}><CheckCircle2 className="w-3.5 h-3.5 mr-1 inline" />Marcar realizada</Btn>
                    <Btn small kind="danger" onClick={() => save({ p_id: a.id, p_state: 'cancelled' })}>Cancelar</Btn>
                  </div>
                </Card>
              ))}
              {active.length === 0 && <p className="text-xs text-text-tertiary">Nada pendiente.</p>}
            </div>
          </div>
          <div>
            <h3 className="text-xs font-bold text-text-secondary uppercase tracking-wider mb-3">Historial · {past.length}</h3>
            <Card>
              <div className="divide-y divide-border/60">
                {past.map((a) => (
                  <div key={a.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                    <div>
                      <p className="text-text-primary">{a.kind === 'group' ? `Sesión grupal · ${a.group_name ?? ''}` : (a.person ?? 'Persona')}</p>
                      <p className="text-[11px] text-text-tertiary">{fmtDateTime(a.scheduled_at)} · {a.duration_min} min</p>
                    </div>
                    <Pill tone={a.state === 'done' ? 'green' : 'gray'}>{APPT_LABEL[a.state]}</Pill>
                  </div>
                ))}
                {past.length === 0 && <p className="text-xs text-text-tertiary py-2">Sin historial.</p>}
              </div>
            </Card>
            <Notice tone="green" className="mt-4"><span className="flex gap-2 items-start"><Lock className="w-3.5 h-3.5 mt-0.5 shrink-0 text-accent" /><span><b className="text-text-primary">Notas privadas.</b> Solo vos las ves. La empresa recibe únicamente «sesión realizada» y su duración. Si una persona no dio el permiso de contacto, no aparece acá.</span></span></Notice>
            {!kodevant && <p className="text-[11px] text-text-tertiary mt-2">Las sesiones son por videollamada; el enlace lo acordás por el medio que prefieras.</p>}
          </div>
        </div>
      )}
    </div>
  );
}
