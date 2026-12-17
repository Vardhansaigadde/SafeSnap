import { ExternalLink, PhoneCall } from 'lucide-react';
import { REPORT_ROUTES } from '../mockScamData';

export function ReportRouteButtons({
  routes = REPORT_ROUTES,
  alreadyPaid = false,
}) {
  const ordered = alreadyPaid
    ? [...routes].sort((a, b) => Number(b.urgentWhenPaid) - Number(a.urgentWhenPaid))
    : routes;

  return (
    <section
      aria-labelledby="report-routes-heading"
      data-testid="report-route-buttons"
      className="safesnap-card p-5 sm:p-6"
    >
      <h2
        id="report-routes-heading"
        className="mt-0 mb-1 text-lg font-bold"
        style={{ color: 'var(--color-text)' }}
      >
        Where to Report
      </h2>
      <p
        className="mt-0 mb-4 text-sm"
        style={{ color: 'var(--color-text-muted)' }}
      >
        {alreadyPaid
          ? 'Money or an OTP was shared: call 1930 first to try to freeze the transfer, then file at cybercrime.gov.in.'
          : 'Use Chakshu before financial loss, or call 1930 and file at cybercrime.gov.in if extortion or payment is involved.'}
      </p>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {ordered.map((route) => {
          const isUrgent = alreadyPaid && route.urgentWhenPaid;
          const isPhone = route.href.startsWith('tel:');

          return (
            <a
              key={route.id}
              href={route.href}
              target={route.external ? '_blank' : undefined}
              rel={route.external ? 'noreferrer' : undefined}
              className="tap-target flex flex-col justify-between gap-2 rounded-2xl border p-4 no-underline"
              style={{
                backgroundColor: isUrgent
                  ? 'var(--color-risk-soft)'
                  : 'var(--color-surface-subtle)',
                borderColor: isUrgent
                  ? 'var(--color-risk-border)'
                  : 'var(--color-border-strong)',
                color: 'var(--color-text)',
              }}
            >
              <span
                className="flex items-center justify-between gap-2 text-sm font-bold"
                style={{
                  color: isUrgent
                    ? 'var(--color-risk)'
                    : 'var(--color-scam-violet)',
                }}
              >
                <span>{route.label}</span>
                {isPhone ? (
                  <PhoneCall size={16} aria-hidden="true" />
                ) : (
                  <ExternalLink size={16} aria-hidden="true" />
                )}
              </span>
              <span
                className="text-xs"
                style={{ color: 'var(--color-text-muted)' }}
              >
                {route.sublabel}
              </span>
            </a>
          );
        })}
      </div>
    </section>
  );
}
