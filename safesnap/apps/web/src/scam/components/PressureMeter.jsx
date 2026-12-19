import { AlertTriangle, Gauge, Info, ShieldAlert } from 'lucide-react';

const LEVEL_STYLES = {
  none: {
    bg: 'var(--color-info-soft)',
    border: 'var(--color-info-border)',
    text: 'var(--color-info)',
    bar: 'var(--color-info)',
    label: 'NO RED FLAGS',
    Icon: Info,
  },
  low: {
    bg: 'var(--color-info-soft)',
    border: 'var(--color-info-border)',
    text: 'var(--color-info)',
    bar: 'var(--color-info)',
    label: 'LOW PRESSURE',
    Icon: Info,
  },
  medium: {
    bg: 'var(--color-warn-soft)',
    border: 'var(--color-warn-border)',
    text: 'var(--color-warn)',
    bar: 'var(--color-warn)',
    label: 'MEDIUM PRESSURE',
    Icon: AlertTriangle,
  },
  high: {
    bg: 'var(--color-risk-soft)',
    border: 'var(--color-risk-border)',
    text: 'var(--color-risk)',
    bar: 'var(--color-risk)',
    label: 'HIGH PRESSURE',
    Icon: ShieldAlert,
  },
  critical: {
    bg: 'var(--color-risk-soft)',
    border: 'var(--color-risk-border)',
    text: 'var(--color-risk)',
    bar: 'var(--color-risk)',
    label: 'CRITICAL PRESSURE',
    Icon: ShieldAlert,
  },
};

export function PressureMeter({ score = 0, riskLevel = 'none' }) {
  const clamped = Math.min(100, Math.max(0, Math.round(Number(score) || 0)));
  const style = LEVEL_STYLES[riskLevel] || LEVEL_STYLES.none;
  const Icon = style.Icon;

  // Semi-circular arc geometry (r = 54, circumference = pi * r ≈ 169.65)
  const radius = 54;
  const arcLength = Math.PI * radius;
  const dashOffset = arcLength * (1 - clamped / 100);

  return (
    <section
      aria-labelledby="pressure-meter-heading"
      data-testid="pressure-meter"
      className="safesnap-surface-elevated p-5 sm:p-6"
    >
      <div className="grid grid-cols-1 items-center gap-5 sm:grid-cols-12">
        <div className="flex flex-col items-center sm:col-span-4">
          <svg
            width="156"
            height="92"
            viewBox="0 0 156 92"
            aria-hidden="true"
            className="overflow-visible"
          >
            <path
              d="M 24 80 A 54 54 0 0 1 132 80"
              fill="none"
              stroke="var(--color-surface-subtle)"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <path
              d="M 24 80 A 54 54 0 0 1 132 80"
              fill="none"
              stroke={style.bar}
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={arcLength}
              strokeDashoffset={dashOffset}
            />
            <text
              x="78"
              y="68"
              textAnchor="middle"
              className="font-display tabular-nums"
              fontSize="26"
              fontWeight="800"
              fill="var(--color-text)"
            >
              {clamped}
            </text>
            <text
              x="78"
              y="84"
              textAnchor="middle"
              fontSize="11"
              fontWeight="600"
              fill="var(--color-text-muted)"
            >
              of 100
            </text>
          </svg>
        </div>

        <div className="sm:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Gauge
                  size={18}
                  aria-hidden="true"
                  style={{ color: 'var(--color-scam-violet)' }}
                />
                <h2
                  id="pressure-meter-heading"
                  className="m-0 text-lg font-bold"
                  style={{ color: 'var(--color-text)' }}
                >
                  Pressure Meter
                </h2>
              </div>
              <p
                className="mt-1 mb-0 text-sm"
                style={{ color: 'var(--color-text-muted)' }}
              >
                Measures urgency, fake authority, payment traps, and extortion pressure.
              </p>
            </div>

            <span
              data-testid="pressure-score-badge"
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wide tabular-nums"
              style={{
                backgroundColor: style.bg,
                borderColor: style.border,
                color: style.text,
              }}
            >
              <Icon size={14} aria-hidden="true" />
              <span>
                {clamped}/100 · {style.label}
              </span>
            </span>
          </div>

          <div
            role="meter"
            aria-label="Scam pressure gauge"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={clamped}
            aria-valuetext={`${clamped} out of 100, ${style.label}`}
            className="mt-4 h-2.5 w-full overflow-hidden rounded-full border"
            style={{
              backgroundColor: 'var(--color-surface-subtle)',
              borderColor: 'var(--color-border)',
            }}
          >
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${clamped}%`,
                backgroundColor: style.bar,
              }}
            />
          </div>

          <div
            className="mt-1.5 flex justify-between text-xs font-medium tabular-nums"
            style={{ color: 'var(--color-text-muted)' }}
            aria-hidden="true"
          >
            <span>0 · Calm</span>
            <span>50 · Caution</span>
            <span>100 · Urgent Threat</span>
          </div>
        </div>
      </div>
    </section>
  );
}
