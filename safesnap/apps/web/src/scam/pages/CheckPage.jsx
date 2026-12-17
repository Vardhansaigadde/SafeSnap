import { useId, useMemo, useState } from 'react';
import {
  FileText,
  ImageUp,
  ListChecks,
  Loader2,
  Mic,
  ShieldAlert,
} from 'lucide-react';
import {
  analyzeScamApi,
  extractScamScreenshotText,
  transcribeScamAudio,
  validateAudioFile,
  validateImageFile,
} from '../../shared/apiClient';
import { ErrorState, LoadingState } from '../../shared/StateNotice';
import {
  buildMockScamAnalysis,
  MOCK_OCR_SAMPLE,
  MOCK_TRANSCRIPT_SAMPLE,
  SAMPLE_CHIPS,
} from '../mockScamData';

function detectLiveSignals(text) {
  const normalized = text.trim();
  if (!normalized) return [];
  const signals = [];
  if (/(within\s+\d+|immediately|urgent|today|now|minutes|hours)/i.test(normalized)) {
    signals.push('Urgency cue');
  }
  if (/(pay|fee|upi|otp|rs\.?|₹|transfer|bank|account)/i.test(normalized)) {
    signals.push('Payment / OTP cue');
  }
  if (/(police|cbi|arrest|warrant|kyc|block|suspend)/i.test(normalized)) {
    signals.push('Authority / account threat');
  }
  if (/(delete|leak|share|photo|video|contacts)/i.test(normalized)) {
    signals.push('Extortion cue');
  }
  return signals;
}

export function CheckPage({
  onResultReady,
  analyzeApi = analyzeScamApi,
  ocrApi = extractScamScreenshotText,
  transcribeApi = transcribeScamAudio,
  useMockOnly = false,
}) {
  const [messageText, setMessageText] = useState('');
  const [alreadyPaid, setAlreadyPaid] = useState(false);
  const [isWorking, setIsWorking] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [sourceNote, setSourceNote] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);
  const [errorCode, setErrorCode] = useState(null);
  const [isTimedOut, setIsTimedOut] = useState(false);

  const textareaId = useId();
  const screenshotInputId = useId();
  const recordingInputId = useId();
  const paidToggleId = useId();

  const liveSignals = useMemo(() => detectLiveSignals(messageText), [messageText]);

  async function runAnalysis(textToCheck, paidFlag) {
    setIsWorking(true);
    setErrorMessage(null);
    setErrorCode(null);
    setIsTimedOut(false);
    setStatusText('Sending message to SafeSnap Scam API…');

    try {
      if (useMockOnly) {
        onResultReady(
          buildMockScamAnalysis(textToCheck, { alreadyPaid: paidFlag })
        );
        return;
      }

      const apiRes = await analyzeApi({ text: textToCheck, alreadyPaid: paidFlag });
      const fallback = buildMockScamAnalysis(textToCheck, {
        alreadyPaid: paidFlag,
      });
      onResultReady({
        ...fallback,
        ...apiRes,
        is_mock: Boolean(apiRes?.is_mock),
        input_text: textToCheck,
        already_paid: paidFlag,
      });
    } catch (err) {
      setErrorCode(err?.error || null);
      setIsTimedOut(Boolean(err?.isTimeout));
      setErrorMessage(
        err?.message || 'Could not reach Scam Check API.'
      );
    } finally {
      setIsWorking(false);
      setStatusText('');
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!messageText.trim()) {
      setErrorMessage(
        'Please paste message text, upload a screenshot or recording, or tap a sample chip.'
      );
      return;
    }
    await runAnalysis(messageText, alreadyPaid);
  }

  async function handleScreenshotUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const validation = validateImageFile(file);
    if (!validation.valid) {
      setErrorMessage(validation.error);
      setErrorCode('invalid_file');
      return;
    }

    setIsWorking(true);
    setErrorMessage(null);
    setErrorCode(null);
    setIsTimedOut(false);
    setStatusText(`Extracting text from screenshot (${file.name})…`);

    try {
      if (useMockOnly) {
        setMessageText(MOCK_OCR_SAMPLE);
        setSourceNote(`Mock OCR preview loaded from "${file.name}".`);
        return;
      }

      const res = await ocrApi(file);
      const extracted = res?.text || res?.extracted_text || '';
      if (!extracted.trim()) {
        setErrorMessage('No readable text could be extracted from that screenshot.');
        return;
      }
      setMessageText(extracted);
      setSourceNote(`Loaded OCR text from screenshot: ${file.name}`);
    } catch (err) {
      setErrorCode(err?.error || null);
      setIsTimedOut(Boolean(err?.isTimeout));
      setErrorMessage(
        err?.message || 'Screenshot OCR endpoint failed.'
      );
    } finally {
      setIsWorking(false);
      setStatusText('');
    }
  }

  async function handleRecordingUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const validation = validateAudioFile(file);
    if (!validation.valid) {
      setErrorMessage(validation.error);
      setErrorCode('invalid_file');
      return;
    }

    setIsWorking(true);
    setErrorMessage(null);
    setErrorCode(null);
    setIsTimedOut(false);
    setStatusText(`Transcribing call recording (${file.name})…`);

    try {
      if (useMockOnly) {
        setMessageText(MOCK_TRANSCRIPT_SAMPLE);
        setSourceNote(`Mock transcript preview loaded from "${file.name}".`);
        return;
      }

      const res = await transcribeApi(file);
      const transcript = res?.text || res?.transcript || '';
      if (!transcript.trim()) {
        setErrorMessage('No speech could be transcribed from that recording.');
        return;
      }
      setMessageText(transcript);
      setSourceNote(`Loaded transcript from recording: ${file.name}`);
    } catch (err) {
      setErrorCode(err?.error || null);
      setIsTimedOut(Boolean(err?.isTimeout));
      setErrorMessage(
        err?.message || 'Audio transcription endpoint failed.'
      );
    } finally {
      setIsWorking(false);
      setStatusText('');
    }
  }

  function handleOfflineFallback() {
    if (!messageText.trim()) return;
    setErrorMessage(null);
    setErrorCode(null);
    setIsTimedOut(false);
    onResultReady(buildMockScamAnalysis(messageText, { alreadyPaid }));
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12" data-testid="scam-check-page">
      <section className="safesnap-surface-elevated p-5 sm:p-7 lg:col-span-8">
        <span
          className="inline-flex items-center gap-1.5 text-xs font-bold"
          style={{ color: 'var(--color-scam-violet)' }}
        >
          <ShieldAlert size={15} aria-hidden="true" />
          <span>Scam Check</span>
        </span>

        <h1
          className="mt-2 mb-1.5 text-2xl font-bold sm:text-3xl"
          style={{ color: 'var(--color-text)' }}
        >
          Check a message, screenshot, or call
        </h1>
        <p
          className="m-0 max-w-xl text-sm"
          style={{ color: 'var(--color-text-muted)' }}
        >
          Spot extortion, fake arrest threats, and urgent payment pressure in seconds.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
          <div>
            <div
              className="mb-2 flex items-center gap-1.5 text-xs font-semibold"
              style={{ color: 'var(--color-text-muted)' }}
            >
              <ListChecks size={14} aria-hidden="true" />
              <span>Quick scenarios</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {SAMPLE_CHIPS.map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  disabled={isWorking}
                  onClick={() => {
                    setMessageText(chip.text);
                    setSourceNote(`Sample loaded: ${chip.label}`);
                    setErrorMessage(null);
                    setErrorCode(null);
                    setIsTimedOut(false);
                  }}
                  className="tap-target cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
                  style={{
                    backgroundColor: 'var(--color-surface-subtle)',
                    borderColor: 'var(--color-border-strong)',
                    color: 'var(--color-text)',
                  }}
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <input
                id={screenshotInputId}
                type="file"
                accept="image/jpeg,image/png"
                onChange={handleScreenshotUpload}
                className="sr-only"
                disabled={isWorking}
              />
              <label
                htmlFor={screenshotInputId}
                className="tap-target flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-3 text-sm font-semibold"
                style={{
                  backgroundColor: 'var(--color-surface-subtle)',
                  borderColor: 'var(--color-scam-violet-border)',
                  color: 'var(--color-scam-violet)',
                }}
              >
                <ImageUp size={18} aria-hidden="true" />
                <span>Upload Screenshot</span>
              </label>
            </div>

            <div>
              <input
                id={recordingInputId}
                type="file"
                accept="audio/*,.mp3,.wav,.ogg,.webm,.m4a"
                onChange={handleRecordingUpload}
                className="sr-only"
                disabled={isWorking}
              />
              <label
                htmlFor={recordingInputId}
                className="tap-target flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-3 text-sm font-semibold"
                style={{
                  backgroundColor: 'var(--color-surface-subtle)',
                  borderColor: 'var(--color-scam-violet-border)',
                  color: 'var(--color-scam-violet)',
                }}
              >
                <Mic size={18} aria-hidden="true" />
                <span>Upload Recording</span>
              </label>
            </div>
          </div>

          {sourceNote && (
            <div
              role="status"
              className="rounded-xl border px-3.5 py-2.5 text-xs font-medium sm:text-sm"
              style={{
                backgroundColor: 'var(--color-info-soft)',
                borderColor: 'var(--color-info-border)',
                color: 'var(--color-info)',
              }}
            >
              {sourceNote}
            </div>
          )}

          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor={textareaId}
                className="block text-sm font-semibold"
                style={{ color: 'var(--color-text)' }}
              >
                Message text or call transcript
              </label>

              <div
                data-testid="live-signal-preview"
                className="flex flex-wrap items-center gap-1.5 text-[11px]"
                style={{ color: 'var(--color-text-muted)' }}
              >
                {liveSignals.map((sig) => (
                  <span
                    key={sig}
                    className="rounded-md border px-2 py-0.5 font-semibold"
                    style={{
                      backgroundColor: 'var(--color-warn-soft)',
                      borderColor: 'var(--color-warn-border)',
                      color: 'var(--color-warn)',
                    }}
                  >
                    {sig}
                  </span>
                ))}
              </div>
            </div>
            <textarea
              id={textareaId}
              rows={5}
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              disabled={isWorking}
              placeholder='Paste SMS, WhatsApp/Telegram text, or upload a screenshot or call recording above...'
              className="w-full rounded-2xl border p-3.5 text-sm leading-relaxed sm:text-base"
              style={{
                backgroundColor: 'var(--color-surface)',
                borderColor: 'var(--color-border-strong)',
                color: 'var(--color-text)',
              }}
            />
          </div>

          <label
            htmlFor={paidToggleId}
            className="tap-target flex cursor-pointer items-start gap-3 rounded-2xl border p-4"
            style={{
              backgroundColor: alreadyPaid
                ? 'var(--color-risk-soft)'
                : 'var(--color-surface-subtle)',
              borderColor: alreadyPaid
                ? 'var(--color-risk-border)'
                : 'var(--color-border-strong)',
            }}
          >
            <input
              id={paidToggleId}
              type="checkbox"
              checked={alreadyPaid}
              onChange={(e) => setAlreadyPaid(e.target.checked)}
              disabled={isWorking}
              className="mt-1 h-5 w-5 shrink-0 cursor-pointer"
              style={{ accentColor: 'var(--color-risk)' }}
            />
            <span>
              <span
                className="block text-sm font-bold"
                style={{
                  color: alreadyPaid ? 'var(--color-risk)' : 'var(--color-text)',
                }}
              >
                Have I already paid?
              </span>
              <span
                className="block text-xs sm:text-sm"
                style={{ color: 'var(--color-text-muted)' }}
              >
                Turn this on if money was sent, a UPI PIN/QR was entered, or an OTP/remote app access was shared.
              </span>
            </span>
          </label>

          {isWorking && (
            <LoadingState
              title="Analyzing message…"
              description={statusText}
              testId="scam-check-loading"
            />
          )}

          {errorMessage && (
            <ErrorState
              title={
                isTimedOut
                  ? 'Scam check timed out'
                  : errorCode
                  ? `API Error (${errorCode})`
                  : 'Scam check failed'
              }
              description={errorMessage}
              isTimeout={isTimedOut}
              onRetry={
                messageText.trim()
                  ? () => runAnalysis(messageText, alreadyPaid)
                  : undefined
              }
              retryLabel="Retry Analysis"
              testId={isTimedOut ? 'scam-check-timeout' : 'scam-check-error'}
              actions={
                messageText.trim() && (
                  <button
                    type="button"
                    onClick={handleOfflineFallback}
                    className="tap-target inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white"
                    style={{ backgroundColor: 'var(--color-scam-violet)' }}
                  >
                    <FileText size={16} aria-hidden="true" />
                    <span>Use Offline Sample Check</span>
                  </button>
                )
              }
            />
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={!messageText.trim() || isWorking}
              className="tap-target inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50"
              style={{ backgroundColor: 'var(--color-scam-violet)' }}
            >
              {isWorking ? (
                <Loader2 size={17} aria-hidden="true" className="animate-spin" />
              ) : (
                <ShieldAlert size={17} aria-hidden="true" />
              )}
              <span>{isWorking ? 'Checking…' : 'Check for Scam Signals'}</span>
            </button>

            <button
              type="button"
              disabled={isWorking || (!messageText && !alreadyPaid && !sourceNote)}
              onClick={() => {
                setMessageText('');
                setAlreadyPaid(false);
                setSourceNote(null);
                setErrorMessage(null);
                setErrorCode(null);
                setIsTimedOut(false);
              }}
              className="tap-target inline-flex cursor-pointer items-center justify-center rounded-xl border px-4 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
              style={{
                backgroundColor: 'var(--color-surface)',
                borderColor: 'var(--color-border-strong)',
                color: 'var(--color-text)',
              }}
            >
              Clear
            </button>
          </div>
        </form>
      </section>

      <aside className="lg:col-span-4" aria-label="Scam check guidance">
        <section
          className="safesnap-card divide-y p-5"
          style={{ borderColor: 'var(--color-border)' }}
        >
          <div className="pb-4">
            <h2
              className="mt-0 mb-3 text-sm font-bold"
              style={{ color: 'var(--color-scam-violet)' }}
            >
              Covered scam patterns
            </h2>
            <div className="flex flex-wrap gap-2">
              {['Digital arrest', 'Job fee trap', 'Image blackmail', 'KYC block', 'UPI / QR fraud'].map((tag) => (
                <span
                  key={tag}
                  className="rounded-lg border px-2.5 py-1 text-xs font-semibold"
                  style={{
                    backgroundColor: 'var(--color-scam-violet-soft)',
                    borderColor: 'var(--color-scam-violet-border)',
                    color: 'var(--color-scam-violet)',
                  }}
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <div className="pt-4">
            <h2
              className="mt-0 mb-1 text-sm font-bold"
              style={{ color: 'var(--color-ok)' }}
            >
              Zero victim storage
            </h2>
            <p className="m-0 text-xs leading-relaxed" style={{ color: 'var(--color-text-muted)' }}>
              Screenshots and call audio are discarded right after analysis and never saved.
            </p>
          </div>
        </section>
      </aside>
    </div>
  );
}
