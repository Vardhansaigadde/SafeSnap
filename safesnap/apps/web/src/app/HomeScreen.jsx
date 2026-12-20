import { useState } from 'react';
import {
  Camera,
  ImagePlus,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import { getMessages } from '../shared/i18n';

const HERO_SHARE_SCENARIOS = [
  {
    id: 'raw',
    label: 'Direct Upload',
    badge: 'Strong',
    strength: 94,
    barColor: '#22c55e',
    textColor: '#4ade80',
    outcome: 'Location stripped and edit resistance holds on tested open-source editors.',
  },
  {
    id: 'jpeg95',
    label: 'Standard Share',
    badge: 'Holds',
    strength: 76,
    barColor: '#38bdf8',
    textColor: '#7dd3fc',
    outcome: 'Protection holds across typical chat and gallery saves.',
  },
  {
    id: 'jpeg75',
    label: 'Heavy Compress',
    badge: 'Weakens',
    strength: 38,
    barColor: '#dc2626',
    textColor: '#f87171',
    outcome: 'Heavy JPEG compression weakens protection.',
  },
];

const HERO_SCAM_SCENARIOS = {
  extortion: {
    id: 'extortion',
    label: 'Blackmail',
    score: 82,
    scoreLabel: '82 / 100',
    primaryPhrase: 'Pay to delete',
    secondaryPhrase: 'within 30 minutes',
    middleText: 'your photo',
    endText: 'or I share it.',
    primaryNote: 'Extortion demand: paying does not guarantee deletion. Save evidence and refuse.',
    secondaryNote: 'Fake countdown: rush pressure tries to stop you from calling 1930.',
    guidance: 'Do not pay. Save screenshots and call 1930.',
    sampleText: 'Pay to delete your photo within 30 minutes or I will share it!',
  },
  arrest: {
    id: 'arrest',
    label: 'Digital Arrest',
    score: 88,
    scoreLabel: '88 / 100',
    primaryPhrase: 'CBI warrant issued',
    secondaryPhrase: 'stay on video call',
    middleText: '—',
    endText: 'to clear your account now.',
    primaryNote: 'Fake authority: police and CBI never conduct arrests on video calls.',
    secondaryNote: 'Isolation tactic: keeping you on camera blocks family verification.',
    guidance: 'Hang up immediately and verify via 1930.',
    sampleText: 'CBI digital arrest warrant issued. Stay on video call and transfer deposit now.',
  },
  job: {
    id: 'job',
    label: 'Job Trap',
    score: 64,
    scoreLabel: '64 / 100',
    primaryPhrase: 'Registration fee ₹2,500',
    secondaryPhrase: 'slots closing today',
    middleText: 'required,',
    endText: 'for guaranteed offer.',
    primaryNote: 'Upfront fee signal: legitimate employers do not ask for deposits.',
    secondaryNote: 'Scarcity pressure pushes quick UPI transfers before verification.',
    guidance: 'Do not pay upfront fees. Verify the company directly.',
    sampleText: 'Pay Rs. 2,500 job registration fee via UPI today to unlock tasks.',
  },
};

export function HomeScreen({
  language = 'en',
  onSelectTab,
  onOpenPhotoView,
  onRunSampleScam,
}) {
  const t = getMessages(language);
  const [previewMode, setPreviewMode] = useState('photo');
  const [splitPercent, setSplitPercent] = useState(52);
  const [scenarioId, setScenarioId] = useState('raw');
  const [exifStripped, setExifStripped] = useState(true);
  const [scamScenarioId, setScamScenarioId] = useState('extortion');
  const [selectedPhraseKey, setSelectedPhraseKey] = useState('primary');

  const activeScenario =
    HERO_SHARE_SCENARIOS.find((item) => item.id === scenarioId) ||
    HERO_SHARE_SCENARIOS[0];
  const activeScam =
    HERO_SCAM_SCENARIOS[scamScenarioId] || HERO_SCAM_SCENARIOS.extortion;

  function openPhoto(view) {
    if (onOpenPhotoView) {
      onOpenPhotoView(view);
    } else {
      onSelectTab('photo');
    }
  }

  function launchScamSample(text) {
    if (onRunSampleScam) {
      onRunSampleScam(text);
    } else {
      onSelectTab('scam');
    }
  }

  return (
    <div className="flex flex-col gap-10" data-testid="home-screen">
      {/* Editorial Asymmetric Hero: Quiet Swiss Paper Left + Single Bold Workbench Right */}
      <section className="grid grid-cols-1 items-center gap-8 pt-2 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-5">
          <h1
            className="hero-title-balance m-0 text-3xl font-bold leading-tight tracking-tight sm:text-4xl"
            style={{ color: 'var(--color-text)' }}
          >
            {t.home.title}
          </h1>

          <p
            className="mt-4 mb-0 max-w-md text-base leading-relaxed"
            style={{ color: 'var(--color-text-muted)' }}
          >
            {t.home.subtitle}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => openPhoto('upload')}
              className="tap-target inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white transition-colors"
              style={{ backgroundColor: 'var(--color-photo-teal)' }}
            >
              <ImagePlus size={17} aria-hidden="true" />
              <span>{t.home.photoCard.title}</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('scam')}
              className="tap-target inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-5 py-3 text-sm font-semibold transition-colors"
              style={{
                backgroundColor: 'var(--color-surface)',
                borderColor: 'var(--color-scam-violet)',
                color: 'var(--color-scam-violet)',
              }}
            >
              <ShieldAlert size={17} aria-hidden="true" />
              <span>{t.home.scamCard.title}</span>
            </button>
          </div>

          <ul
            className="mt-7 mb-0 space-y-2 border-t pt-5 p-0 list-none text-sm"
            style={{
              borderColor: 'var(--color-border)',
              color: 'var(--color-text-muted)',
            }}
          >
            <li className="flex items-center gap-2">
              <Lock size={14} aria-hidden="true" style={{ color: 'var(--color-photo-teal)' }} />
              <span>Location metadata stripped before export</span>
            </li>
            <li className="flex items-center gap-2">
              <ShieldCheck size={14} aria-hidden="true" style={{ color: 'var(--color-brand-indigo)' }} />
              <span>Scam checks discard screenshots and audio right away</span>
            </li>
          </ul>
        </div>

        {/* Single Memorable Bold Workbench */}
        <div
          data-testid="home-live-preview"
          className="workbench-stage p-5 sm:p-6 lg:col-span-7"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div
              role="group"
              aria-label="Preview tool"
              className="inline-flex rounded-xl border border-slate-700 bg-slate-950/70 p-1"
            >
              <button
                type="button"
                aria-pressed={previewMode === 'photo'}
                onClick={() => setPreviewMode('photo')}
                className="tap-target cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors"
                style={{
                  backgroundColor:
                    previewMode === 'photo'
                      ? 'var(--color-photo-teal)'
                      : 'transparent',
                  color: previewMode === 'photo' ? '#ffffff' : '#94a3b8',
                }}
              >
                Photo preview
              </button>
              <button
                type="button"
                aria-pressed={previewMode === 'scam'}
                onClick={() => setPreviewMode('scam')}
                className="tap-target cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors"
                style={{
                  backgroundColor:
                    previewMode === 'scam'
                      ? 'var(--color-scam-violet)'
                      : 'transparent',
                  color: previewMode === 'scam' ? '#ffffff' : '#94a3b8',
                }}
              >
                Scam preview
              </button>
            </div>

            <span className="text-xs font-medium text-slate-400">
              Interactive preview
            </span>
          </div>

          {previewMode === 'photo' ? (
            <div className="flex flex-col gap-3.5">
              {/* Interactive Before / After Wipe Stage */}
              <div className="relative h-36 overflow-hidden rounded-xl border border-slate-700 bg-slate-950">
                <div className="flex h-full flex-col justify-between p-4">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-[#F87171]">Unprotected input</span>
                    <span className="text-slate-400">Original</span>
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white">
                      GPS EXIF intact
                    </div>
                    <div className="mt-0.5 text-xs text-slate-400">
                      No provenance hash recorded
                    </div>
                  </div>
                </div>

                <div
                  className="absolute inset-0 flex flex-col justify-between p-4"
                  style={{
                    clipPath: `inset(0 0 0 ${splitPercent}%)`,
                    backgroundColor: '#0d4f49',
                  }}
                >
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-emerald-200">Protected copy</span>
                    <ShieldCheck
                      size={15}
                      aria-hidden="true"
                      className="text-emerald-200"
                    />
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold text-white">
                      {exifStripped
                        ? 'EXIF stripped + watermark'
                        : 'Watermark only (EXIF kept)'}
                    </div>
                  </div>
                </div>

                <div
                  className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-emerald-300"
                  style={{ left: `${splitPercent}%` }}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="flex flex-1 items-center gap-2.5 text-xs text-slate-300">
                  <span>Compare split</span>
                  <input
                    type="range"
                    min="15"
                    max="85"
                    value={splitPercent}
                    onChange={(e) => setSplitPercent(Number(e.target.value))}
                    aria-label="Home interactive split preview"
                    className="w-full cursor-pointer accent-emerald-400"
                  />
                </label>

                <button
                  type="button"
                  data-testid="home-exif-toggle"
                  aria-pressed={exifStripped}
                  onClick={() => setExifStripped((prev) => !prev)}
                  className="tap-target cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors"
                  style={{
                    backgroundColor: exifStripped
                      ? 'rgba(34, 197, 94, 0.16)'
                      : 'rgba(148, 163, 184, 0.12)',
                    borderColor: exifStripped
                      ? 'rgba(74, 222, 128, 0.5)'
                      : 'rgba(148, 163, 184, 0.3)',
                    color: exifStripped ? '#4ade80' : '#cbd5e1',
                  }}
                >
                  Strip EXIF: {exifStripped ? 'On' : 'Off'}
                </button>
              </div>

              <div className="workbench-inner p-3.5">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-300">
                    Test sharing condition
                  </span>
                  <span
                    className="font-bold"
                    style={{ color: activeScenario.textColor }}
                  >
                    {activeScenario.badge}
                  </span>
                </div>

                <div
                  role="group"
                  aria-label="Sharing condition simulator"
                  className="grid grid-cols-3 gap-2"
                >
                  {HERO_SHARE_SCENARIOS.map((item) => {
                    const selected = item.id === activeScenario.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        data-testid={`home-scenario-${item.id}`}
                        aria-pressed={selected}
                        onClick={() => setScenarioId(item.id)}
                        className="tap-target cursor-pointer rounded-lg border px-2 py-1.5 text-xs font-semibold transition-colors"
                        style={{
                          backgroundColor: selected
                            ? item.id === 'jpeg75'
                              ? 'rgba(220, 38, 38, 0.22)'
                              : 'rgba(34, 197, 94, 0.18)'
                            : '#0f172a',
                          borderColor: selected
                            ? item.barColor
                            : 'rgba(148, 163, 184, 0.24)',
                          color: selected ? '#ffffff' : '#94a3b8',
                        }}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${activeScenario.strength}%`,
                      backgroundColor: activeScenario.barColor,
                    }}
                  />
                </div>

                <p
                  data-testid="home-scenario-outcome"
                  className="mt-2 mb-0 text-xs text-slate-300"
                >
                  <strong style={{ color: activeScenario.textColor }}>
                    {activeScenario.badge}:
                  </strong>{' '}
                  {activeScenario.outcome}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-3.5">
              <div
                role="group"
                aria-label="Sample scam scenarios"
                className="grid grid-cols-3 gap-2"
              >
                {Object.values(HERO_SCAM_SCENARIOS).map((item) => {
                  const selected = item.id === activeScam.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={`home-scam-scenario-${item.id}`}
                      aria-pressed={selected}
                      onClick={() => {
                        setScamScenarioId(item.id);
                        setSelectedPhraseKey('primary');
                      }}
                      className="tap-target cursor-pointer rounded-lg border px-2 py-1.5 text-xs font-semibold transition-colors"
                      style={{
                        backgroundColor: selected
                          ? '#3730a3'
                          : '#0f172a',
                        borderColor: selected
                          ? '#818cf8'
                          : 'rgba(148, 163, 184, 0.24)',
                        color: selected ? '#ffffff' : '#94a3b8',
                      }}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              <div className="workbench-inner p-4 text-sm leading-relaxed text-slate-200">
                &ldquo;
                <button
                  type="button"
                  onClick={() => setSelectedPhraseKey('primary')}
                  aria-pressed={selectedPhraseKey === 'primary'}
                  className="cursor-pointer rounded border px-1.5 py-0.5 font-semibold text-[#F87171]"
                  style={{
                    backgroundColor: 'rgba(220, 38, 38, 0.22)',
                    borderColor:
                      selectedPhraseKey === 'primary'
                        ? '#dc2626'
                        : 'transparent',
                  }}
                >
                  {activeScam.primaryPhrase}
                </button>{' '}
                {activeScam.middleText}{' '}
                <button
                  type="button"
                  onClick={() => setSelectedPhraseKey('secondary')}
                  aria-pressed={selectedPhraseKey === 'secondary'}
                  className="cursor-pointer rounded border px-1.5 py-0.5 font-semibold text-amber-300"
                  style={{
                    backgroundColor: 'rgba(217, 119, 6, 0.22)',
                    borderColor:
                      selectedPhraseKey === 'secondary'
                        ? '#f59e0b'
                        : 'transparent',
                  }}
                >
                  {activeScam.secondaryPhrase}
                </button>{' '}
                {activeScam.endText}&rdquo;
              </div>

              <div
                data-testid="home-scam-explanation"
                className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-xs leading-relaxed text-slate-200"
              >
                {selectedPhraseKey === 'primary'
                  ? activeScam.primaryNote
                  : activeScam.secondaryNote}
              </div>

              <div>
                <div className="mb-1.5 flex justify-between text-xs font-bold">
                  <span className="text-slate-300">Coercion pressure</span>
                  <span className="tabular-nums text-[#F87171]">
                    {activeScam.scoreLabel}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${activeScam.score}%`,
                      backgroundColor: '#dc2626',
                    }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 text-xs text-slate-200">
                <span className="font-semibold">{activeScam.guidance}</span>
                <button
                  type="button"
                  onClick={() => launchScamSample(activeScam.sampleText)}
                  className="cursor-pointer rounded-md border border-indigo-400/50 bg-indigo-600/30 px-2.5 py-1 text-xs font-semibold text-indigo-100 hover:bg-indigo-600/50"
                >
                  Open full check
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Functional Swiss Workspace Index (Direct tool launches instead of duplicate cards) */}
      <section
        aria-label="Direct workspaces"
        className="grid grid-cols-1 gap-8 border-t pt-8 md:grid-cols-2 md:gap-10"
        style={{ borderColor: 'var(--color-border)' }}
      >
        <div data-testid="module-card-photo" className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2
              className="m-0 text-lg font-bold"
              style={{ color: 'var(--color-text)' }}
            >
              {t.home.photoCard.title}
            </h2>
            <span
              className="text-xs font-semibold"
              style={{ color: 'var(--color-photo-teal)' }}
            >
              512–768 px PNG
            </span>
          </div>
          <p
            className="m-0 text-sm leading-relaxed"
            style={{ color: 'var(--color-text-muted)' }}
          >
            {t.home.photoCard.description}
          </p>
          <div className="mt-1 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => openPhoto('upload')}
              className="tap-target inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors"
              style={{
                backgroundColor: 'var(--color-surface)',
                borderColor: 'var(--color-photo-teal-border)',
                color: 'var(--color-photo-teal)',
              }}
            >
              <Upload size={14} aria-hidden="true" />
              <span>Upload photo</span>
            </button>
            <button
              type="button"
              onClick={() => openPhoto('camera')}
              className="tap-target inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors"
              style={{
                backgroundColor: 'var(--color-surface)',
                borderColor: 'var(--color-border-strong)',
                color: 'var(--color-text)',
              }}
            >
              <Camera size={14} aria-hidden="true" />
              <span>Camera</span>
            </button>
            <button
              type="button"
              onClick={() => openPhoto('upload')}
              className="tap-target inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors"
              style={{
                backgroundColor: 'var(--color-surface)',
                borderColor: 'var(--color-border-strong)',
                color: 'var(--color-text)',
              }}
            >
              <ShieldCheck size={14} aria-hidden="true" />
              <span>Protect a photo</span>
            </button>
            <button
              type="button"
              onClick={() => openPhoto('verify')}
              className="tap-target inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors"
              style={{
                backgroundColor: 'var(--color-surface)',
                borderColor: 'var(--color-border-strong)',
                color: 'var(--color-text)',
              }}
            >
              <ShieldCheck size={14} aria-hidden="true" />
              <span>Verify</span>
            </button>
            <button
              type="button"
              onClick={() => openPhoto('editlab')}
              className="tap-target inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors"
              style={{
                backgroundColor: 'var(--color-surface)',
                borderColor: 'var(--color-border-strong)',
                color: 'var(--color-text)',
              }}
            >
              <Sparkles size={14} aria-hidden="true" />
              <span>Edit Lab</span>
            </button>
          </div>
        </div>

        <div data-testid="module-card-scam" className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2
              className="m-0 text-lg font-bold"
              style={{ color: 'var(--color-text)' }}
            >
              {t.home.scamCard.title}
            </h2>
            <span
              className="text-xs font-semibold"
              style={{ color: 'var(--color-scam-violet)' }}
            >
              Text, screenshot, or audio
            </span>
          </div>
          <p
            className="m-0 text-sm leading-relaxed"
            style={{ color: 'var(--color-text-muted)' }}
          >
            {t.home.scamCard.description}
          </p>
          <div className="mt-1 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onSelectTab('scam')}
              className="tap-target inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors"
              style={{
                backgroundColor: 'var(--color-surface)',
                borderColor: 'var(--color-scam-violet-border)',
                color: 'var(--color-scam-violet)',
              }}
            >
              <ShieldAlert size={14} aria-hidden="true" />
              <span>Check message</span>
            </button>
            <button
              type="button"
              onClick={() =>
                launchScamSample(HERO_SCAM_SCENARIOS.extortion.sampleText)
              }
              className="tap-target inline-flex cursor-pointer items-center rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors"
              style={{
                backgroundColor: 'var(--color-surface)',
                borderColor: 'var(--color-border-strong)',
                color: 'var(--color-text)',
              }}
            >
              Try blackmail case
            </button>
            <button
              type="button"
              onClick={() =>
                launchScamSample(HERO_SCAM_SCENARIOS.arrest.sampleText)
              }
              className="tap-target inline-flex cursor-pointer items-center rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors"
              style={{
                backgroundColor: 'var(--color-surface)',
                borderColor: 'var(--color-border-strong)',
                color: 'var(--color-text)',
              }}
            >
              Try digital arrest case
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
