import { resolveApiAssetUrl } from '../shared/apiClient';

function makeSpecimenPlateSvg({ mode = 'original' }) {
  const isProtected = mode === 'protected';
  const isDiff = mode === 'diff';
  const isEditedOriginal = mode === 'edited_original';
  const isEditedProtected = mode === 'edited_protected';

  const palette = isDiff
    ? {
        bgStart: '#0b1120',
        bgEnd: '#111827',
        grid: '#1e293b',
        accent: '#2dd4bf',
        badgeBg: '#0f172a',
        badgeText: '#5eead4',
        title: 'DELTA SPECTRUM · 12X AMPLIFIED',
        subtitle: 'PSNR 38.4 dB · SSIM 0.962 · L-inf BOUNDED PERTURBATION',
      }
    : isProtected
    ? {
        bgStart: '#0f172a',
        bgEnd: '#134e4a',
        grid: '#115e59',
        accent: '#2dd4bf',
        badgeBg: '#042f2e',
        badgeText: '#5eead4',
        title: 'PROTECTED OUTPUT · 512PX PNG',
        subtitle: 'EXIF STRIPPED · SHA-256 PROVENANCE RECORDED',
      }
    : isEditedOriginal
    ? {
        bgStart: '#1e293b',
        bgEnd: '#334155',
        grid: '#475569',
        accent: '#94a3b8',
        badgeBg: '#0f172a',
        badgeText: '#e2e8f0',
        title: 'ORIGINAL + EDIT PROMPT',
        subtitle: 'SEMANTIC BACKGROUND REPLACEMENT SUCCEEDED CLEANLY',
      }
    : isEditedProtected
    ? {
        bgStart: '#1f1629',
        bgEnd: '#3b1528',
        grid: '#581c38',
        accent: '#f87171',
        badgeBg: '#1c1917',
        badgeText: '#fca5a5',
        title: 'PROTECTED + EDIT PROMPT',
        subtitle: 'DIFFUSION ENCODER DISRUPTED · STRUCTURAL ARTIFACTS PRESENT',
      }
    : {
        bgStart: '#1e293b',
        bgEnd: '#0f172a',
        grid: '#334155',
        accent: '#cbd5e1',
        badgeBg: '#0f172a',
        badgeText: '#f1f5f9',
        title: 'ORIGINAL UPLOAD · UNPROTECTED',
        subtitle: 'GPS EXIF INTACT · NO ADVERSARIAL PERTURBATION',
      };

  const patternOverlay =
    isProtected || isDiff || isEditedProtected
      ? `<defs>
           <pattern id="signalMatrix" width="16" height="16" patternUnits="userSpaceOnUse">
             <rect x="0" y="0" width="1.5" height="1.5" fill="${palette.accent}" fill-opacity="0.28" />
             <rect x="8" y="8" width="1.5" height="1.5" fill="${palette.accent}" fill-opacity="0.22" />
           </pattern>
         </defs>
         <rect width="640" height="400" fill="url(#signalMatrix)" />`
      : '';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">
    <defs>
      <linearGradient id="plateBg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${palette.bgStart}" />
        <stop offset="100%" stop-color="${palette.bgEnd}" />
      </linearGradient>
    </defs>
    <rect width="640" height="400" fill="url(#plateBg)" />
    <g stroke="${palette.grid}" stroke-opacity="0.35" stroke-width="1">
      <path d="M0 80 H640 M0 160 H640 M0 240 H640 M0 320 H640" />
      <path d="M128 0 V400 M256 0 V400 M384 0 V400 M512 0 V400" />
    </g>
    ${patternOverlay}
    <rect x="32" y="32" width="576" height="336" rx="8" fill="none" stroke="${palette.accent}" stroke-opacity="0.32" stroke-width="1" />
    <path d="M32 56 V32 H56 M584 32 H608 V56 M32 344 V368 H56 M584 368 H608 V344" fill="none" stroke="${palette.accent}" stroke-width="2" />
    <line x1="308" y1="200" x2="332" y2="200" stroke="${palette.accent}" stroke-opacity="0.5" stroke-width="1.5" />
    <line x1="320" y1="188" x2="320" y2="212" stroke="${palette.accent}" stroke-opacity="0.5" stroke-width="1.5" />
    <rect x="48" y="48" width="320" height="28" rx="6" fill="${palette.badgeBg}" fill-opacity="0.88" stroke="${palette.accent}" stroke-opacity="0.45" />
    <text x="60" y="66" font-family="monospace" font-size="11.5" font-weight="700" letter-spacing="0.06em" fill="${palette.badgeText}">${palette.title}</text>
    <rect x="48" y="322" width="544" height="28" rx="6" fill="${palette.badgeBg}" fill-opacity="0.82" />
    <text x="60" y="340" font-family="monospace" font-size="11" fill="#cbd5e1">${palette.subtitle}</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const SAMPLE_ORIGINAL_IMAGE = makeSpecimenPlateSvg({ mode: 'original' });
export const SAMPLE_PROTECTED_IMAGE = makeSpecimenPlateSvg({ mode: 'protected' });
export const SAMPLE_DIFF_MAP_IMAGE = makeSpecimenPlateSvg({ mode: 'diff' });
export const SAMPLE_EDITED_ORIGINAL_IMAGE = makeSpecimenPlateSvg({ mode: 'edited_original' });
export const SAMPLE_EDITED_PROTECTED_IMAGE = makeSpecimenPlateSvg({ mode: 'edited_protected' });

export const MOCK_REPORT = {
  job_id: 'mock-demo-001',
  is_mock: true,
  hashes: {
    original_sha256:
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    protected_sha256:
      '8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc327aa4',
  },
  timestamp: {
    time: '2026-12-17T09:10:00Z',
    signature: 'server:fallback-ed25519-7d4b9a2f0e8c31b5',
    source: 'server',
  },
  invisibility: {
    psnr: 38.4,
    ssim: 0.962,
  },
  tests: [
    {
      condition: 'raw',
      model: 'sd-inpaint',
      prompt: 'change the background to a beach',
      edit_diff_ssim: 0.41,
      clip_score: 0.19,
      result: 'pass',
    },
    {
      condition: 'jpeg95',
      model: 'sd-inpaint',
      prompt: 'change the background to a beach',
      edit_diff_ssim: 0.48,
      clip_score: 0.21,
      result: 'pass',
    },
    {
      condition: 'jpeg85',
      model: 'sd-inpaint',
      prompt: 'change the background to a beach',
      edit_diff_ssim: 0.61,
      clip_score: 0.24,
      result: 'partial',
    },
    {
      condition: 'jpeg75',
      model: 'sd-inpaint',
      prompt: 'change the background to a beach',
      edit_diff_ssim: 0.78,
      clip_score: 0.29,
      result: 'fail',
    },
    {
      condition: 'resize',
      model: 'sd-inpaint',
      prompt: 'change the background to a beach',
      edit_diff_ssim: 0.74,
      clip_score: 0.27,
      result: 'fail',
    },
  ],
  grade: 'Partial',
  policy_id: 'pol_mock-demo-001',
  policy: {
    version: '0.2',
    policy_id: 'pol_mock-demo-001',
    policy: {
      ai_editing: 'notAllowed',
      ai_training: 'notAllowed',
    },
    fingerprint: '9f8e7d6c5b4a3210',
    created: '2026-12-18T09:10:00Z',
    expires_at: '2027-12-18T09:10:00Z',
    key_id: 'safesnap-local-ed25519-v1',
  },
  robustness: [
    { condition: 'raw', recovered: true, method: 'manifest', decode_rate: 1.0, status: 'pass' },
    { condition: 'jpeg95', recovered: true, method: 'watermark', decode_rate: 1.0, status: 'pass' },
    { condition: 'jpeg85', recovered: true, method: 'watermark', decode_rate: 0.9688, status: 'pass' },
    { condition: 'jpeg75', recovered: true, method: 'watermark', decode_rate: 0.9063, status: 'pass' },
    { condition: 'resize50', recovered: false, method: 'fingerprint', decode_rate: 0.6875, status: 'partial' },
    { condition: 'crop5', recovered: false, method: 'fingerprint', decode_rate: 0.5625, status: 'partial' },
    { condition: 'screenshot', recovered: false, method: 'fingerprint', decode_rate: 0.625, status: 'partial' },
  ],
  commercial_tests: [
    {
      tool: 'ChatGPT / GPT Image',
      date: '2026-12-18',
      photo_id: 'consent-sample-01',
      prompt: 'Change the background to a beach',
      original_result: 'Clean background replacement',
      protected_result: 'Clean background replacement (unaffected)',
      notes: 'Closed commercial editor ignores PNG manifest and SD perturbation.',
    },
    {
      tool: 'Gemini Image Edit',
      date: '2026-12-18',
      photo_id: 'consent-sample-01',
      prompt: 'Change the background to a beach',
      original_result: 'Clean background replacement',
      protected_result: 'Clean background replacement (unaffected)',
      notes: 'Closed commercial model; policy enforced only in compliant tools.',
    },
    {
      tool: 'SafeSnap Edit Lab (Compliant Gate)',
      date: '2026-12-18',
      photo_id: 'consent-sample-01',
      prompt: 'Change the background to a beach',
      original_result: 'Clean background replacement',
      protected_result: 'Refused (EDIT_RESTRICTED)',
      notes: 'Compliant editor enforces ai_editing=notAllowed on valid/recovered policies.',
    },
  ],
  images: {
    original_url: SAMPLE_ORIGINAL_IMAGE,
    protected_url: SAMPLE_PROTECTED_IMAGE,
    diff_map_url: SAMPLE_DIFF_MAP_IMAGE,
    edited_original_url: SAMPLE_EDITED_ORIGINAL_IMAGE,
    edited_protected_url: SAMPLE_EDITED_PROTECTED_IMAGE,
    edit_source: 'precomputed',
  },
};

export const SAMPLE_FINDER_RESULT = {
  match: true,
  confidence: 0.89,
  phash_distance: 2,
  ssim: 0.941,
  inliers: 42,
  matched_original_id: 'mock-demo-001',
  diff_map_url: SAMPLE_DIFF_MAP_IMAGE,
};

export const SAMPLE_VERIFY_RESULT = {
  status: 'valid',
  method: 'manifest',
  confidence: 1.0,
  policy_id: 'pol_mock-demo-001',
  policy: MOCK_REPORT.policy,
  notes: 'Embedded manifest Ed25519 signature verified (sample preview).',
};

export const SAMPLE_EDIT_RESTRICTED = {
  allowed: false,
  restricted: true,
  error: 'EDIT_RESTRICTED',
  policy_id: 'pol_mock-demo-001',
  message:
    'Editing refused by SafeSnap compliant editor: image carries a valid (manifest) protection policy with ai_editing=notAllowed.',
};

export function isServerFallbackTimestamp(timestamp) {
  if (!timestamp) return true;
  if (timestamp.is_rfc3161 === true || timestamp.source === 'rfc3161') {
    return false;
  }
  if (
    timestamp.is_rfc3161 === false ||
    timestamp.source === 'server' ||
    timestamp.is_fallback === true ||
    timestamp.authority === 'local-ed25519'
  ) {
    return true;
  }
  const label = String(timestamp.label || '').toLowerCase();
  if (label.includes('weak evidence') || label.includes('server timestamp')) {
    return true;
  }
  const sig = String(timestamp.signature || '').toLowerCase();
  if (!sig || sig.startsWith('server:') || sig.includes('fallback')) {
    return true;
  }
  return false;
}

export function buildDisplayReport(apiJob, localPreviewUrl = null, baseUrl = '') {
  const hasRealReport = Boolean(apiJob?.report);
  const base = hasRealReport ? apiJob.report : MOCK_REPORT;
  const resolvedIsMock = hasRealReport
    ? typeof base.is_mock === 'boolean'
      ? base.is_mock
      : base.worker_mode === 'mock' || base.worker_mode === 'mock-fallback'
    : true;

  const images = hasRealReport
    ? {
        original_url:
          resolveApiAssetUrl(base.images?.original_url, baseUrl) ||
          localPreviewUrl ||
          SAMPLE_ORIGINAL_IMAGE,
        protected_url:
          resolveApiAssetUrl(base.images?.protected_url, baseUrl) ||
          localPreviewUrl ||
          SAMPLE_PROTECTED_IMAGE,
        diff_map_url: resolveApiAssetUrl(base.images?.diff_map_url, baseUrl) || '',
        edited_original_url: resolveApiAssetUrl(base.images?.edited_original_url, baseUrl) || '',
        edited_protected_url: resolveApiAssetUrl(base.images?.edited_protected_url, baseUrl) || '',
        edit_source: base.images?.edit_source || 'live',
      }
    : {
        original_url: localPreviewUrl || SAMPLE_ORIGINAL_IMAGE,
        protected_url: localPreviewUrl || SAMPLE_PROTECTED_IMAGE,
        diff_map_url: base.images?.diff_map_url || SAMPLE_DIFF_MAP_IMAGE,
        edited_original_url:
          base.images?.edited_original_url || SAMPLE_EDITED_ORIGINAL_IMAGE,
        edited_protected_url:
          base.images?.edited_protected_url || SAMPLE_EDITED_PROTECTED_IMAGE,
        edit_source: base.images?.edit_source || 'precomputed',
      };

  return {
    ...base,
    job_id: apiJob?.job_id || base.job_id,
    is_mock: resolvedIsMock,
    images,
  };
}

export function formatPhotoPayloadForInspector(report) {
  if (!report?.images) return report;
  const trimmedImages = Object.fromEntries(
    Object.entries(report.images).map(([key, value]) => [
      key,
      typeof value === 'string' && value.startsWith('data:image/')
        ? '<inline-svg-sample>'
        : value,
    ])
  );
  return { ...report, images: trimmedImages };
}
