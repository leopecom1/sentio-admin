import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils';
import { STATE_COLOR, STATE_LABEL } from '../../lib/b2b';

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60" onClick={onClose}>
      <div className={cn('bg-surface rounded-2xl border border-border shadow-xl w-full max-h-[90vh] overflow-y-auto', wide ? 'max-w-3xl' : 'max-w-lg')} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 pt-5 pb-3 border-b border-border">
          <h3 className="text-lg font-bold text-text-primary">{title}</h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-card text-text-tertiary hover:text-text-primary"><X className="w-4 h-4" /></button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export function Btn({ children, onClick, kind = 'primary', disabled, small, title, type = 'button', className }: { children: ReactNode; onClick?: () => void; kind?: 'primary' | 'ghost' | 'danger'; disabled?: boolean; small?: boolean; title?: string; type?: 'button' | 'submit'; className?: string }) {
  const base = small ? 'px-3 py-1.5 text-xs' : 'px-4 py-2.5 text-sm';
  const styles = {
    primary: 'bg-primary text-white hover:bg-primary-light disabled:opacity-50',
    ghost: 'bg-card text-text-secondary hover:text-text-primary border border-border disabled:opacity-50',
    danger: 'bg-error/10 text-error hover:bg-error/20 border border-error/30 disabled:opacity-50',
  }[kind];
  return (
    <button type={type} title={title} onClick={onClick} disabled={disabled} className={cn(`${base} ${styles} rounded-xl font-semibold transition-colors disabled:cursor-not-allowed`, className)}>
      {children}
    </button>
  );
}

export const inputCls = 'w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-sm text-text-primary focus:outline-none focus:border-primary placeholder:text-text-tertiary';

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="block text-xs font-semibold text-text-secondary mb-1.5">{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-text-tertiary mt-1">{hint}</span>}
    </label>
  );
}

export function StatePill({ state }: { state: string | null | undefined }) {
  const color = STATE_COLOR[state ?? ''] ?? '#5C5C66';
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full" style={{ color, background: `${color}1f` }}>
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: color }} />
      {STATE_LABEL[state ?? ''] ?? 'Sin datos'}
    </span>
  );
}

export function Pill({ children, tone = 'gray' }: { children: ReactNode; tone?: 'gray' | 'green' | 'blue' | 'gold' | 'red' }) {
  const tones: Record<string, string> = {
    gray: 'bg-card text-text-tertiary',
    green: 'bg-accent/10 text-accent',
    blue: 'bg-primary/15 text-primary-light',
    gold: 'bg-secondary/15 text-secondary',
    red: 'bg-error/10 text-error',
  };
  return <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${tones[tone]}`}>{children}</span>;
}

export function Notice({ children, tone = 'blue', className }: { children: ReactNode; tone?: 'blue' | 'green' | 'red' | 'gold'; className?: string }) {
  const tones: Record<string, string> = {
    blue: 'border-primary/40 bg-primary/5 text-text-secondary',
    green: 'border-accent/40 bg-accent/5 text-text-secondary',
    red: 'border-error/40 bg-error/5 text-text-secondary',
    gold: 'border-secondary/40 bg-secondary/5 text-text-secondary',
  };
  return <div className={cn('border-l-4 rounded-xl p-4 text-sm leading-relaxed', tones[tone], className)}>{children}</div>;
}

/** Barras de bueno / regular / alerta para un grupo. */
export function StateBar({ good, fair, alert, total }: { good: number; fair: number; alert: number; total: number }) {
  const pct = (n: number) => (total > 0 ? (100 * n) / total : 0);
  return (
    <div className="flex h-3 rounded-full overflow-hidden bg-card w-full">
      <div style={{ width: `${pct(good)}%`, background: STATE_COLOR.good }} />
      <div style={{ width: `${pct(fair)}%`, background: STATE_COLOR.fair }} />
      <div style={{ width: `${pct(alert)}%`, background: STATE_COLOR.alert }} />
    </div>
  );
}

export function Card({ title, right, children, className }: { title?: ReactNode; right?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn('bg-surface rounded-2xl border border-border/60 p-5', className)}>
      {(title || right) && (
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-text-secondary uppercase tracking-wider">{title}</h3>
          {right}
        </div>
      )}
      {children}
    </div>
  );
}
