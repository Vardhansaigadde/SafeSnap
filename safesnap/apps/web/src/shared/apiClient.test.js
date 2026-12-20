import { describe, expect, it, vi } from 'vitest';
import {
  analyzeScamApi,
  ApiClientError,
  buildApiUrl,
  checkCompliantEditorGate,
  detectEditLabImage,
  downloadEvidencePdf,
  extractScamScreenshotText,
  findSourceMatch,
  generateEditLabImage,
  getPhotoJobStatus,
  pollPhotoJobUntilComplete,
  resolveApiAssetUrl,
  transcribeScamAudio,
  uploadPhotoForProtection,
  validateAudioFile,
  validateImageFile,
  verifyPhotoPolicy,
} from './apiClient';

describe('buildApiUrl & validators', () => {
  it('joins base URL cleanly without trailing slash duplication', () => {
    expect(buildApiUrl('/api/photo/protect', 'http://localhost:8000/')).toBe(
      'http://localhost:8000/api/photo/protect'
    );
    expect(buildApiUrl('api/scam/analyze', '')).toBe('/api/scam/analyze');
    expect(resolveApiAssetUrl('/api/photo/artifacts/j1/protected.png', 'http://127.0.0.1:8765')).toBe(
      'http://127.0.0.1:8765/api/photo/artifacts/j1/protected.png'
    );
    expect(resolveApiAssetUrl('data:image/png;base64,abc', 'http://127.0.0.1:8765')).toBe(
      'data:image/png;base64,abc'
    );
  });

  it('validates image and audio files', () => {
    expect(validateImageFile(null).valid).toBe(false);
    expect(
      validateImageFile(new File(['x'], 'bad.pdf', { type: 'application/pdf' })).valid
    ).toBe(false);
    expect(
      validateImageFile(new File(['x'], 'ok.png', { type: 'image/png' })).valid
    ).toBe(true);

    expect(
      validateAudioFile(new File(['x'], 'call.mp3', { type: 'audio/mpeg' })).valid
    ).toBe(true);
    expect(
      validateAudioFile(new File(['x'], 'doc.txt', { type: 'text/plain' })).valid
    ).toBe(false);
  });
});

describe('API error format { error, message }, retries, and timeouts', () => {
  it('parses { error, message } JSON error responses on 4xx without retrying', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({
        error: 'invalid_image_format',
        message: 'Only JPG and PNG files are accepted.',
      }),
    });

    const file = new File(['img'], 'photo.jpg', { type: 'image/jpeg' });
    await expect(
      uploadPhotoForProtection(file, {
        fetchImpl: mockFetch,
        baseUrl: 'http://api.test',
        retries: 2,
      })
    ).rejects.toMatchObject({
      name: 'ApiClientError',
      error: 'invalid_image_format',
      message: 'Only JPG and PNG files are accepted.',
      status: 400,
    });

    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('retries transient 503 responses and succeeds on subsequent attempt', async () => {
    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 503,
        json: async () => ({
          error: 'worker_busy',
          message: 'GPU worker busy, please retry.',
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ job_id: 'j1', status: 'running', report: null }),
      });

    const res = await getPhotoJobStatus('j1', {
      fetchImpl: mockFetch,
      baseUrl: 'http://api.test',
      retries: 2,
      retryDelayMs: 1,
    });

    expect(res.status).toBe('running');
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it('surfaces timeout errors clearly when request aborts due to timeout', async () => {
    const hangingFetch = (_url, { signal }) =>
      new Promise((_resolve, reject) => {
        signal.addEventListener('abort', () =>
          reject(new DOMException('Aborted', 'AbortError'))
        );
      });

    const file = new File(['img'], 'photo.jpg', { type: 'image/jpeg' });
    await expect(
      uploadPhotoForProtection(file, {
        fetchImpl: hangingFetch,
        timeoutMs: 10,
        retries: 0,
      })
    ).rejects.toMatchObject({
      error: 'timeout',
      isTimeout: true,
    });
  });
});

describe('Photo API client (/api/photo/*)', () => {
  it('uploads photo, polls job through queued -> running -> done, checks Source Finder, and downloads PDF', async () => {
    const file = new File(['img'], 'photo.jpg', { type: 'image/jpeg' });
    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ job_id: 'j1', status: 'queued' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ job_id: 'j1', status: 'running', report: null }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ job_id: 'j1', status: 'done', report: { grade: 'Strong' } }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ match: true, confidence: 0.9, matched_original_id: 'j1' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        blob: async () => new Blob(['%PDF'], { type: 'application/pdf' }),
        headers: { get: () => 'attachment; filename="ev.pdf"' },
      });

    const queued = await uploadPhotoForProtection(file, {
      fetchImpl: mockFetch,
      baseUrl: 'http://api.test',
    });
    expect(queued.job_id).toBe('j1');

    const statuses = [];
    const job = await pollPhotoJobUntilComplete('j1', {
      fetchImpl: mockFetch,
      baseUrl: 'http://api.test',
      intervalMs: 1,
      onStatusUpdate: (j) => statuses.push(j.status),
    });
    expect(statuses).toEqual(['running', 'done']);
    expect(job.report.grade).toBe('Strong');

    const match = await findSourceMatch(file, file, {
      fetchImpl: mockFetch,
      baseUrl: 'http://api.test',
    });
    expect(match.match).toBe(true);

    const pdf = await downloadEvidencePdf('j1', {
      fetchImpl: mockFetch,
      baseUrl: 'http://api.test',
    });
    expect(pdf.filename).toBe('ev.pdf');
  });

  it('calls /api/photo/verify and handles 403 EDIT_RESTRICTED on /api/photo/edit', async () => {
    const file = new File(['img'], 'prot.png', { type: 'image/png' });
    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          status: 'valid',
          method: 'manifest',
          confidence: 1.0,
          policy_id: 'pol_j1',
          policy: {},
          notes: 'ok',
        }),
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 403,
        json: async () => ({
          error: 'EDIT_RESTRICTED',
          message: 'Editing refused.',
          policy_id: 'pol_j1',
        }),
      });

    const verified = await verifyPhotoPolicy(file, {
      fetchImpl: mockFetch,
      baseUrl: 'http://api.test',
    });
    expect(verified.status).toBe('valid');

    const gate = await checkCompliantEditorGate(file, 'beach', {
      fetchImpl: mockFetch,
      baseUrl: 'http://api.test',
    });
    expect(gate.restricted).toBe(true);
    expect(gate.error).toBe('EDIT_RESTRICTED');
    expect(gate.policy_id).toBe('pol_j1');
  });

  it('calls /api/editlab/detect and /api/editlab/edit', async () => {
    const file = new File(['img'], 'photo.png', { type: 'image/png' });
    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ status: 'original', method: 'none' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          status: 'edited',
          image: '/api/photo/artifacts/edits/editlab_1.png',
          is_mock: true,
          label: 'Demo result',
        }),
      });

    const detected = await detectEditLabImage(file, {
      fetchImpl: mockFetch,
      baseUrl: 'http://api.test',
    });
    expect(detected.status).toBe('original');

    const edited = await generateEditLabImage(file, 'beach', {
      fetchImpl: mockFetch,
      baseUrl: 'http://api.test',
    });
    expect(edited.status).toBe('edited');
    expect(edited.label).toBe('Demo result');
  });

  it('throws ApiClientError when polled job returns failed status', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        job_id: 'j2',
        status: 'failed',
        error: 'gpu_oom',
        message: 'GPU worker ran out of memory.',
      }),
    });

    await expect(
      pollPhotoJobUntilComplete('j2', {
        fetchImpl: mockFetch,
        intervalMs: 1,
      })
    ).rejects.toBeInstanceOf(ApiClientError);
  });
});

describe('Scam API client (/api/scam/*)', () => {
  it('calls /api/scam/analyze, /api/scam/ocr, and /api/scam/transcribe', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ flagged: true, text: 'Pay registration fee' }),
    });

    await analyzeScamApi(
      { text: 'Pay registration fee', alreadyPaid: true },
      { fetchImpl: mockFetch, baseUrl: '' }
    );
    expect(mockFetch).toHaveBeenNthCalledWith(
      1,
      '/api/scam/analyze',
      expect.objectContaining({ method: 'POST' })
    );

    const img = new File(['img'], 'shot.png', { type: 'image/png' });
    await extractScamScreenshotText(img, { fetchImpl: mockFetch, baseUrl: '' });
    expect(mockFetch).toHaveBeenNthCalledWith(
      2,
      '/api/scam/ocr',
      expect.objectContaining({ method: 'POST' })
    );

    const audio = new File(['aud'], 'call.wav', { type: 'audio/wav' });
    await transcribeScamAudio(audio, { fetchImpl: mockFetch, baseUrl: '' });
    expect(mockFetch).toHaveBeenNthCalledWith(
      3,
      '/api/scam/transcribe',
      expect.objectContaining({ method: 'POST' })
    );
  });
});
