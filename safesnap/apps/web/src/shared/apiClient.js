import { getApiBaseUrl } from './env';

/**
 * Typed references from generated/contract OpenAPI types (`./api-types`).
 * @typedef {import('./api-types').ApiErrorResponse} ApiErrorResponse
 * @typedef {import('./api-types').PhotoProtectResponse} PhotoProtectResponse
 * @typedef {import('./api-types').PhotoJobResponse} PhotoJobResponse
 * @typedef {import('./api-types').PhotoReport} PhotoReport
 * @typedef {import('./api-types').SourceFinderResponse} SourceFinderResponse
 * @typedef {import('./api-types').PhotoVerifyResponse} PhotoVerifyResponse
 * @typedef {import('./api-types').PhotoEditGateResponse} PhotoEditGateResponse
 * @typedef {import('./api-types').EditLabDetectResponse} EditLabDetectResponse
 * @typedef {import('./api-types').EditLabEditResponse} EditLabEditResponse
 * @typedef {import('./api-types').ScamAnalyzeResponse} ScamAnalyzeResponse
 * @typedef {import('./api-types').ScamOcrResponse} ScamOcrResponse
 * @typedef {import('./api-types').ScamTranscribeResponse} ScamTranscribeResponse
 */

export const ALLOWED_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png']);
export const ALLOWED_AUDIO_MIME_TYPES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/ogg',
  'audio/webm',
  'audio/mp4',
  'audio/m4a',
]);
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_AUDIO_BYTES = 10 * 1024 * 1024;

const DEFAULT_TIMEOUT_MS = 12000;
const DEFAULT_RETRY_DELAY_MS = 300;

export class ApiClientError extends Error {
  /**
   * @param {string} message
   * @param {{ error?: string, status?: number|null, isTimeout?: boolean }} [meta]
   */
  constructor(message, { error = 'request_failed', status = null, isTimeout = false } = {}) {
    super(message);
    this.name = 'ApiClientError';
    this.error = error;
    this.status = status;
    this.isTimeout = isTimeout;
  }
}

export function buildApiUrl(path, baseUrl = getApiBaseUrl()) {
  const cleanBase = String(baseUrl || '').replace(/\/+$/, '');
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return cleanBase ? `${cleanBase}${cleanPath}` : cleanPath;
}

export function resolveApiAssetUrl(pathOrUrl, baseUrl = getApiBaseUrl()) {
  if (!pathOrUrl) return '';
  if (/^(data:|blob:|https?:\/\/)/i.test(pathOrUrl)) {
    return pathOrUrl;
  }
  return buildApiUrl(pathOrUrl, baseUrl);
}

export function validateImageFile(file) {
  if (!file) {
    return { valid: false, error: 'Please select a JPG or PNG image first.' };
  }
  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
    return {
      valid: false,
      error: 'Unsupported format. Please upload a JPG or PNG image.',
    };
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return {
      valid: false,
      error: 'Image is larger than 10 MB. Please choose a smaller photo.',
    };
  }
  return { valid: true, error: null };
}

export function validateAudioFile(file) {
  if (!file) {
    return { valid: false, error: 'Please choose a call recording file first.' };
  }
  const hasAudioExt = /\.(mp3|wav|ogg|webm|m4a)$/i.test(file.name || '');
  if (!ALLOWED_AUDIO_MIME_TYPES.has(file.type) && !hasAudioExt) {
    return {
      valid: false,
      error: 'Unsupported audio format. Upload MP3, WAV, OGG, WEBM, or M4A.',
    };
  }
  if (file.size > MAX_AUDIO_BYTES) {
    return {
      valid: false,
      error: 'Recording is larger than 10 MB. Please upload a shorter clip.',
    };
  }
  return { valid: true, error: null };
}

/**
 * Parses backend `{ error, message }` JSON payloads with fallback for FastAPI `{ detail }` or plain text.
 * @param {Response} response
 * @param {string} fallbackMessage
 * @returns {Promise<ApiClientError>}
 */
export async function parseApiErrorResponse(response, fallbackMessage) {
  const status = response?.status ?? null;
  let code = status ? `http_${status}` : 'http_error';
  let message = `${fallbackMessage} (HTTP ${status ?? 'unknown'}).`;

  try {
    if (typeof response?.json === 'function') {
      const payload = await response.json();
      if (payload && typeof payload === 'object') {
        if (typeof payload.error === 'string' && payload.error.trim()) {
          code = payload.error.trim();
        }
        if (typeof payload.message === 'string' && payload.message.trim()) {
          message = payload.message.trim();
        } else if (typeof payload.detail === 'string' && payload.detail.trim()) {
          message = payload.detail.trim();
        }
      }
    }
  } catch {
    // Non-JSON error body; keep HTTP fallback message.
  }

  return new ApiClientError(message, { error: code, status });
}

function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    if (signal) {
      if (signal.aborted) {
        clearTimeout(timer);
        reject(new ApiClientError('Request cancelled.', { error: 'cancelled' }));
        return;
      }
      signal.addEventListener(
        'abort',
        () => {
          clearTimeout(timer);
          reject(new ApiClientError('Request cancelled.', { error: 'cancelled' }));
        },
        { once: true }
      );
    }
  });
}

async function fetchOnceWithTimeout(
  url,
  options = {},
  { fetchImpl = fetch, timeoutMs = DEFAULT_TIMEOUT_MS, signal } = {}
) {
  const controller = new AbortController();
  let timedOut = false;

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const forwardAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) {
      clearTimeout(timer);
      throw new ApiClientError('Request cancelled.', { error: 'cancelled' });
    }
    signal.addEventListener('abort', forwardAbort, { once: true });
  }

  try {
    return await fetchImpl(url, {
      ...options,
      signal: controller.signal,
    });
  } catch (err) {
    if (timedOut) {
      throw new ApiClientError(
        'The server took too long to respond (request timed out).',
        { error: 'timeout', isTimeout: true }
      );
    }
    if (err?.name === 'AbortError' || signal?.aborted) {
      throw new ApiClientError('Request cancelled.', { error: 'cancelled' });
    }
    throw new ApiClientError(
      err?.message || 'Network error while reaching SafeSnap API.',
      { error: 'network_error' }
    );
  } finally {
    clearTimeout(timer);
    if (signal) {
      signal.removeEventListener('abort', forwardAbort);
    }
  }
}

function isRetryableError(err) {
  if (!err || err.error === 'cancelled') return false;
  if (err.isTimeout || err.error === 'network_error') return true;
  return typeof err.status === 'number' && err.status >= 500;
}

async function requestWithRetry(
  url,
  fetchOptions,
  {
    fetchImpl = fetch,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    retries = 0,
    retryDelayMs = DEFAULT_RETRY_DELAY_MS,
    fallbackErrorMessage = 'API request failed',
    signal,
  } = {}
) {
  let lastError = null;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const response = await fetchOnceWithTimeout(url, fetchOptions, {
        fetchImpl,
        timeoutMs,
        signal,
      });

      if (!response.ok) {
        const apiError = await parseApiErrorResponse(
          response,
          fallbackErrorMessage
        );
        if (attempt < retries && isRetryableError(apiError)) {
          lastError = apiError;
          await sleep(retryDelayMs * 2 ** attempt, signal);
          continue;
        }
        throw apiError;
      }

      return response;
    } catch (err) {
      const normalized =
        err instanceof ApiClientError
          ? err
          : new ApiClientError(err?.message || fallbackErrorMessage);

      if (attempt < retries && isRetryableError(normalized)) {
        lastError = normalized;
        await sleep(retryDelayMs * 2 ** attempt, signal);
        continue;
      }
      throw normalized;
    }
  }

  throw lastError || new ApiClientError(fallbackErrorMessage);
}

/**
 * @returns {Promise<PhotoProtectResponse>}
 */
export async function uploadPhotoForProtection(file, options = {}) {
  const validation = validateImageFile(file);
  if (!validation.valid) {
    throw new ApiClientError(validation.error, { error: 'invalid_file' });
  }

  const formData = new FormData();
  formData.append('file', file);

  const response = await requestWithRetry(
    buildApiUrl('/api/photo/protect', options.baseUrl),
    { method: 'POST', body: formData },
    {
      ...options,
      retries: options.retries ?? 1,
      fallbackErrorMessage: 'Photo protection upload failed',
    }
  );

  const data = await response.json();
  if (!data?.job_id) {
    throw new ApiClientError('Server response did not include a job_id.', {
      error: 'invalid_response',
    });
  }
  return data;
}

/**
 * @returns {Promise<PhotoJobResponse>}
 */
export async function getPhotoJobStatus(jobId, options = {}) {
  if (!jobId) {
    throw new ApiClientError('jobId is required.', { error: 'invalid_input' });
  }

  const response = await requestWithRetry(
    buildApiUrl(`/api/photo/jobs/${encodeURIComponent(jobId)}`, options.baseUrl),
    { method: 'GET' },
    {
      ...options,
      retries: options.retries ?? 2,
      fallbackErrorMessage: 'Failed to fetch job status',
    }
  );
  return response.json();
}

/**
 * @returns {Promise<PhotoReport>}
 */
export async function getPhotoReport(jobId, options = {}) {
  if (!jobId) {
    throw new ApiClientError('jobId is required.', { error: 'invalid_input' });
  }

  const response = await requestWithRetry(
    buildApiUrl(`/api/photo/report/${encodeURIComponent(jobId)}`, options.baseUrl),
    { method: 'GET' },
    {
      ...options,
      retries: options.retries ?? 2,
      fallbackErrorMessage: 'Failed to fetch photo report',
    }
  );
  return response.json();
}

/**
 * @returns {Promise<PhotoJobResponse>}
 */
export async function pollPhotoJobUntilComplete(
  jobId,
  {
    fetchImpl = fetch,
    baseUrl,
    intervalMs = 1000,
    maxAttempts = 30,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    retries = 2,
    retryDelayMs = DEFAULT_RETRY_DELAY_MS,
    onStatusUpdate,
    signal,
  } = {}
) {
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    if (signal?.aborted) {
      throw new ApiClientError('Polling cancelled.', { error: 'cancelled' });
    }

    const job = await getPhotoJobStatus(jobId, {
      fetchImpl,
      baseUrl,
      timeoutMs,
      retries,
      retryDelayMs,
      signal,
    });
    onStatusUpdate?.(job);

    if (job.status === 'done') {
      return job;
    }
    if (job.status === 'failed') {
      throw new ApiClientError(
        job.message || job.error || 'Protection job failed on the server.',
        { error: job.error || 'job_failed' }
      );
    }

    await sleep(intervalMs, signal);
  }

  throw new ApiClientError(
    'Protection job timed out while waiting for results.',
    { error: 'timeout', isTimeout: true }
  );
}

/**
 * Stateless Source Finder: compares suspicious + original images directly.
 * @returns {Promise<SourceFinderResponse>}
 */
export async function findSourceMatch(suspiciousFile, originalFile, options = {}) {
  const suspValidation = validateImageFile(suspiciousFile);
  if (!suspValidation.valid) {
    throw new ApiClientError(suspValidation.error, { error: 'invalid_file' });
  }
  const origValidation = validateImageFile(originalFile);
  if (!origValidation.valid) {
    throw new ApiClientError(
      originalFile
        ? origValidation.error
        : 'Please also select your original JPG or PNG photo for stateless comparison.',
      { error: 'invalid_file' }
    );
  }

  const formData = new FormData();
  formData.append('suspicious', suspiciousFile);
  formData.append('original', originalFile);

  const response = await requestWithRetry(
    buildApiUrl('/api/photo/finder', options.baseUrl),
    { method: 'POST', body: formData },
    {
      ...options,
      retries: options.retries ?? 1,
      fallbackErrorMessage: 'Source Finder failed',
    }
  );

  const data = await response.json();
  if (typeof data?.match !== 'boolean') {
    throw new ApiClientError('Server response did not include a valid match result.', {
      error: 'invalid_response',
    });
  }
  return data;
}

/**
 * Verify v0.2 policy manifest, 32-bit watermark ID, or pHash fingerprint.
 * @returns {Promise<PhotoVerifyResponse>}
 */
export async function verifyPhotoPolicy(file, options = {}) {
  const validation = validateImageFile(file);
  if (!validation.valid) {
    throw new ApiClientError(validation.error, { error: 'invalid_file' });
  }

  const formData = new FormData();
  formData.append('file', file);

  const response = await requestWithRetry(
    buildApiUrl('/api/photo/verify', options.baseUrl),
    { method: 'POST', body: formData },
    {
      ...options,
      retries: options.retries ?? 1,
      fallbackErrorMessage: 'Policy verification failed',
    }
  );

  const data = await response.json();
  if (!data?.status) {
    throw new ApiClientError('Server response did not include a verification status.', {
      error: 'invalid_response',
    });
  }
  return data;
}

/**
 * Test SafeSnap compliant editor gate (POST /api/photo/edit).
 * Returns `{ restricted: true, error: 'EDIT_RESTRICTED', message, policy_id }` on HTTP 403.
 * @returns {Promise<PhotoEditGateResponse>}
 */
export async function checkCompliantEditorGate(
  file,
  prompt = 'change the background to a beach',
  options = {}
) {
  const validation = validateImageFile(file);
  if (!validation.valid) {
    throw new ApiClientError(validation.error, { error: 'invalid_file' });
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('prompt', prompt);

  const fetchImpl = options.fetchImpl || fetch;
  const response = await fetchOnceWithTimeout(
    buildApiUrl('/api/photo/edit', options.baseUrl),
    { method: 'POST', body: formData },
    {
      fetchImpl,
      timeoutMs: options.timeoutMs ?? DEFAULT_TIMEOUT_MS,
      signal: options.signal,
    }
  );

  if (response.status === 403) {
    const payload = await response.json().catch(() => ({}));
    if (payload?.error === 'EDIT_RESTRICTED') {
      return {
        allowed: false,
        restricted: true,
        error: payload.error,
        message: payload.message || 'Editing is restricted by the image protection policy.',
        policy_id: payload.policy_id || '',
      };
    }
  }

  if (!response.ok) {
    throw await parseApiErrorResponse(response, 'Compliant editor gate check failed');
  }

  const data = await response.json();
  return {
    restricted: false,
    ...data,
  };
}

/**
 * Edit Lab detect: POST /api/editlab/detect -> {status: "protected"|"original", method}.
 * @returns {Promise<EditLabDetectResponse>}
 */
export async function detectEditLabImage(file, options = {}) {
  const validation = validateImageFile(file);
  if (!validation.valid) {
    throw new ApiClientError(validation.error, { error: 'invalid_file' });
  }

  const formData = new FormData();
  formData.append('image', file);

  const response = await requestWithRetry(
    buildApiUrl('/api/editlab/detect', options.baseUrl),
    { method: 'POST', body: formData },
    {
      ...options,
      retries: options.retries ?? 1,
      fallbackErrorMessage: 'Edit Lab detection failed',
    }
  );

  const data = await response.json();
  if (!data?.status) {
    throw new ApiClientError('Server response did not include a detection status.', {
      error: 'invalid_response',
    });
  }
  return data;
}

/**
 * Edit Lab generate: POST /api/editlab/edit -> {status: "protected", message} or {status: "edited", image}.
 * @returns {Promise<EditLabEditResponse>}
 */
export async function generateEditLabImage(file, prompt, options = {}) {
  const validation = validateImageFile(file);
  if (!validation.valid) {
    throw new ApiClientError(validation.error, { error: 'invalid_file' });
  }
  if (!prompt || !String(prompt).trim()) {
    throw new ApiClientError('Please enter an edit prompt first.', {
      error: 'empty_prompt',
    });
  }

  const formData = new FormData();
  formData.append('image', file);
  formData.append('prompt', String(prompt).trim());

  const response = await requestWithRetry(
    buildApiUrl('/api/editlab/edit', options.baseUrl),
    { method: 'POST', body: formData },
    {
      ...options,
      retries: options.retries ?? 0,
      fallbackErrorMessage: 'Edit Lab generation failed',
    }
  );

  const data = await response.json();
  if (!data?.status) {
    throw new ApiClientError('Server response did not include an edit status.', {
      error: 'invalid_response',
    });
  }
  return data;
}

export async function downloadEvidencePdf(jobId, options = {}) {
  if (!jobId) {
    throw new ApiClientError('jobId is required to generate an evidence PDF.', {
      error: 'invalid_input',
    });
  }

  const response = await requestWithRetry(
    buildApiUrl('/api/photo/evidence', options.baseUrl),
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ job_id: jobId }),
    },
    {
      ...options,
      retries: options.retries ?? 1,
      fallbackErrorMessage: 'Evidence PDF generation failed',
    }
  );

  const blob = await response.blob();
  const disposition = response.headers?.get?.('Content-Disposition') || '';
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const filename = match?.[1] || `safesnap-evidence-${jobId}.pdf`;
  return { blob, filename };
}

/**
 * @returns {Promise<ScamAnalyzeResponse>}
 */
export async function analyzeScamApi({ text, alreadyPaid = false }, options = {}) {
  if (!text || !text.trim()) {
    throw new ApiClientError('Please enter message text to analyze.', {
      error: 'invalid_input',
    });
  }

  const response = await requestWithRetry(
    buildApiUrl('/api/scam/analyze', options.baseUrl),
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, already_paid: Boolean(alreadyPaid) }),
    },
    {
      ...options,
      retries: options.retries ?? 1,
      fallbackErrorMessage: 'Scam analysis failed',
    }
  );
  return response.json();
}

/**
 * @returns {Promise<ScamOcrResponse>}
 */
export async function extractScamScreenshotText(file, options = {}) {
  const validation = validateImageFile(file);
  if (!validation.valid) {
    throw new ApiClientError(validation.error, { error: 'invalid_file' });
  }

  const formData = new FormData();
  formData.append('file', file);

  const response = await requestWithRetry(
    buildApiUrl('/api/scam/ocr', options.baseUrl),
    { method: 'POST', body: formData },
    {
      ...options,
      retries: options.retries ?? 1,
      fallbackErrorMessage: 'Screenshot OCR failed',
    }
  );
  return response.json();
}

/**
 * @returns {Promise<ScamTranscribeResponse>}
 */
export async function transcribeScamAudio(file, options = {}) {
  const validation = validateAudioFile(file);
  if (!validation.valid) {
    throw new ApiClientError(validation.error, { error: 'invalid_file' });
  }

  const formData = new FormData();
  formData.append('file', file);

  const response = await requestWithRetry(
    buildApiUrl('/api/scam/transcribe', options.baseUrl),
    { method: 'POST', body: formData },
    {
      ...options,
      retries: options.retries ?? 1,
      fallbackErrorMessage: 'Audio transcription failed',
    }
  );
  return response.json();
}
