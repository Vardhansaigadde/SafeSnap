import { AlertTriangle, ShieldAlert, ShieldCheck } from 'lucide-react';

const GRADE_STYLE = {
  Strong: {
    bg: 'var(--color-ok-soft)',
    border: 'var(--color-ok-border)',
    text: 'var(--color-ok)',
    Icon: ShieldCheck,
  },
  Partial: {
    bg: 'var(--color-warn-soft)',
    border: 'var(--color-warn-border)',
    text: 'var(--color-warn)',
    Icon: ShieldAlert,
  },
  Weak: {
    bg: 'var(--color-risk-soft)',
    border: 'var(--color-risk-border)',
    text: 'var(--color-risk)',
    Icon: AlertTriangle,
  },
};

export function GradeBadge({ grade = 'Weak' }) {
  const normalized = GRADE_STYLE[grade] ? grade : 'Weak';
  const style = GRADE_STYLE[normalized];
  const Icon = style.Icon;

  return (
    <div className="flex flex-col items-start gap-1 sm:items-end">
      <span
        className="text-xs font-semibold uppercase tracking-wide"
        style={{ color: 'var(--color-text-muted)' }}
      >
        Measured Grade
      </span>
      <span
        data-testid="grade-badge"
        className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-bold"
        style={{
          backgroundColor: style.bg,
          borderColor: style.border,
          color: style.text,
        }}
      >
        <Icon size={16} aria-hidden="true" />
        <span>{normalized}</span>
      </span>
    </div>
  );
}
