import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  FileText,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import { AppShell } from './app/AppShell';
import { HomeScreen } from './app/HomeScreen';
import { resolveRouteFromLocation } from './app/router';
import { buildDisplayReport } from './photo/mockPhotoData';
import { CameraPage } from './photo/pages/CameraPage';
import { EditLabPage } from './photo/pages/EditLabPage';
import { UploadPage } from './photo/pages/UploadPage';
import { VerifyPage } from './photo/pages/VerifyPage';
import { buildMockScamAnalysis } from './scam/mockScamData';
import { CheckPage } from './scam/pages/CheckPage';
import { ResultPage as ScamResultPage } from './scam/pages/ResultPage';
import {
  analyzeScamApi,
  pollPhotoJobUntilComplete,
  uploadPhotoForProtection,
} from './shared/apiClient';
import { getEnvConfig } from './shared/env';
import { getMessages } from './shared/i18n';

const PHOTO_SUBVIEWS = [
  { id: 'upload', key: 'upload', Icon: Upload },
  { id: 'camera', key: 'camera', Icon: Camera },
  { id: 'verify', key: 'verify', Icon: ShieldCheck },
  { id: 'editlab', key: 'editlab', Icon: Sparkles },
];

function resolveInitialRoute(initialTab, initialPhotoView, initialScamView) {
  if (initialTab !== undefined) {
    return {
      tab: initialTab,
      photoView: initialPhotoView || 'upload',
      scamView: initialScamView || 'check',
    };
  }
  if (typeof window !== 'undefined' && (window.location.hash || (window.location.pathname && window.location.pathname !== '/'))) {
    const resolved = resolveRouteFromLocation(window.location.pathname, window.location.hash);
    if (resolved.module === 'photo') {
      return { tab: 'photo', photoView: resolved.page, scamView: initialScamView || 'check' };
    }
    if (resolved.module === 'scam') {
      return { tab: 'scam', photoView: initialPhotoView || 'upload', scamView: resolved.page };
    }
  }
  return {
    tab: 'home',
    photoView: initialPhotoView || 'upload',
    scamView: initialScamView || 'check',
  };
}

export function App({
  initialTab,
  initialPhotoView = 'upload',
  initialScamView = 'check',
  initialLanguage = 'en',
  initialReport = null,
  initialScamResult = null,
  demoMode,
  apiUrl,
  uploadHandler = uploadPhotoForProtection,
  pollHandler = pollPhotoJobUntilComplete,
}) {
  const env = getEnvConfig();
  const initialRoute = resolveInitialRoute(initialTab, initialPhotoView, initialScamView);
  const [activeTab, setActiveTab] = useState(initialRoute.tab);
  const [photoView, setPhotoView] = useState(initialRoute.photoView);
  const [isSubmittingPhoto, setIsSubmittingPhoto] = useState(false);
  const [jobStatus, setJobStatus] = useState('done');
  const [jobStatusText, setJobStatusText] = useState('');
  const [photoError, setPhotoError] = useState(null);
  const [photoErrorCode, setPhotoErrorCode] = useState(null);
  const [photoTimedOut, setPhotoTimedOut] = useState(false);
  const [report, setReport] = useState(initialReport);
  const [reportPreviewUrl, setReportPreviewUrl] = useState(null);

  const [scamView, setScamView] = useState(initialRoute.scamView);
  const [scamResult, setScamResult] = useState(initialScamResult);
  const [language, setLanguage] = useState(initialLanguage);

  const abortControllerRef = useRef(null);

  useEffect(() => {
    setReport(initialReport);
  }, [initialReport]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (reportPreviewUrl && typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(reportPreviewUrl);
      }
    };
  }, [reportPreviewUrl]);

  const resolvedDemoMode = demoMode !== undefined ? demoMode : env.demoMode;
  const resolvedApiUrl = apiUrl !== undefined ? apiUrl : env.apiUrl;

  const t = getMessages(language);
  const showDemoBanner =
    resolvedDemoMode ||
    (activeTab === 'photo' &&
      photoView === 'upload' &&
      Boolean(report?.is_mock)) ||
    (activeTab === 'scam' &&
      scamView === 'result' &&
      Boolean(scamResult?.is_mock));

  async function handleProtectFile(file) {
    if (!file) return;
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsSubmittingPhoto(true);
    setJobStatus('queued');
    setPhotoError(null);
    setPhotoErrorCode(null);
    setPhotoTimedOut(false);
    setJobStatusText('Uploading photo to /api/photo/protect…');

    const ownedPreviewUrl = URL.createObjectURL(file);
    setReportPreviewUrl(ownedPreviewUrl);

    try {
      const queued = await uploadHandler(file, {
        baseUrl: resolvedApiUrl,
        signal: controller.signal,
      });
      setJobStatus(queued.status || 'queued');
      setJobStatusText(
        `Job ${queued.job_id} (${queued.status}). Polling /api/photo/jobs/${queued.job_id}…`
      );

      const completedJob = await pollHandler(queued.job_id, {
        baseUrl: resolvedApiUrl,
        signal: controller.signal,
        onStatusUpdate: (job) => {
          setJobStatus(job.status || 'running');
          setJobStatusText(`Job ${job.job_id}: ${job.status}…`);
        },
      });

      const displayReport = buildDisplayReport(
        completedJob,
        ownedPreviewUrl,
        resolvedApiUrl
      );
      setReport(displayReport);
      setJobStatus('done');
      setPhotoView('upload');
    } catch (err) {
      if (err?.error === 'cancelled') return;
      setJobStatus('failed');
      setPhotoErrorCode(err?.error || null);
      setPhotoTimedOut(Boolean(err?.isTimeout));
      setPhotoError(err?.message || 'Could not reach SafeSnap Photo API.');
    } finally {
      setIsSubmittingPhoto(false);
      setJobStatusText('');
    }
  }

  async function handleToggleScamAlreadyPaid(nextPaid) {
    if (!scamResult?.input_text) return;
    if (scamResult.is_mock || resolvedDemoMode) {
      setScamResult(
        buildMockScamAnalysis(scamResult.input_text, { alreadyPaid: nextPaid })
      );
      return;
    }

    try {
      const updated = await analyzeScamApi(
        { text: scamResult.input_text, alreadyPaid: nextPaid },
        { baseUrl: resolvedApiUrl }
      );
      setScamResult({
        ...scamResult,
        ...updated,
        is_mock: Boolean(updated?.is_mock),
        input_text: updated?.input_text || scamResult.input_text,
        already_paid: nextPaid,
      });
    } catch {
      setScamResult(
        buildMockScamAnalysis(scamResult.input_text, { alreadyPaid: nextPaid })
      );
    }
  }

  return (
    <AppShell
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      language={language}
      onLanguageChange={setLanguage}
      demoMode={showDemoBanner}
      apiUrl={resolvedApiUrl}
    >
      {activeTab === 'home' && (
        <HomeScreen
          language={language}
          onSelectTab={setActiveTab}
          onOpenPhotoView={(view) => {
            setActiveTab('photo');
            setPhotoView(view || 'upload');
          }}
          onRunSampleScam={(sampleText) => {
            setScamResult(buildMockScamAnalysis(sampleText));
            setActiveTab('scam');
            setScamView('result');
          }}
        />
      )}

      {activeTab === 'photo' && (
        <div className="flex flex-col gap-5">
          <nav
            aria-label="Photo Protection views"
            className="flex items-center gap-1 overflow-x-auto border-b pb-1"
            style={{ borderColor: 'var(--color-border)' }}
          >
            {PHOTO_SUBVIEWS.map(({ id, key, Icon }) => {
              const selected = photoView === id;
              const label = t.photoNav?.[key] || key;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setPhotoView(id)}
                  aria-pressed={selected}
                  className="tap-target inline-flex shrink-0 cursor-pointer items-center gap-2 border-b-2 px-3.5 py-2 text-sm font-semibold transition-colors hover:text-slate-900"
                  style={{
                    borderColor: selected
                      ? 'var(--color-photo-teal)'
                      : 'transparent',
                    color: selected
                      ? 'var(--color-photo-teal)'
                      : 'var(--color-text-muted)',
                  }}
                >
                  <Icon size={16} aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          {photoView === 'upload' && (
            <UploadPage
              language={language}
              report={photoError ? null : report}
              onSubmitFile={handleProtectFile}
              onOpenCamera={() => setPhotoView('camera')}
              onOpenEditLab={() => setPhotoView('editlab')}
              isSubmitting={isSubmittingPhoto}
              jobStatus={jobStatus}
              jobStatusText={jobStatusText}
              errorMessage={photoError}
              errorCode={photoErrorCode}
              isTimedOut={photoTimedOut}
            />
          )}

          {photoView === 'camera' && (
            <CameraPage
              onSubmitFile={handleProtectFile}
              onBackToUpload={() => setPhotoView('upload')}
              isSubmitting={isSubmittingPhoto}
              errorMessage={photoError}
            />
          )}

          {photoView === 'verify' && (
            <VerifyPage
              apiUrl={resolvedApiUrl}
              report={photoError ? null : report}
            />
          )}

          {photoView === 'editlab' && (
            <EditLabPage
              apiUrl={resolvedApiUrl}
              report={photoError ? null : report}
            />
          )}
        </div>
      )}

      {activeTab === 'scam' && (
        <div className="flex flex-col gap-5">
          <nav
            aria-label="Scam Check views"
            className="flex items-center gap-1 overflow-x-auto border-b pb-1"
            style={{ borderColor: 'var(--color-border)' }}
          >
            <button
              type="button"
              onClick={() => setScamView('check')}
              aria-pressed={scamView === 'check'}
              className="tap-target inline-flex shrink-0 cursor-pointer items-center gap-2 border-b-2 px-3.5 py-2 text-sm font-semibold transition-colors"
              style={{
                borderColor:
                  scamView === 'check'
                    ? 'var(--color-scam-violet)'
                    : 'transparent',
                color:
                  scamView === 'check'
                    ? 'var(--color-scam-violet)'
                    : 'var(--color-text-muted)',
              }}
            >
              <ShieldAlert size={16} aria-hidden="true" />
              <span>{t.scamNav?.check || 'Check'}</span>
            </button>

            <button
              type="button"
              onClick={() => setScamView('result')}
              aria-pressed={scamView === 'result'}
              className="tap-target inline-flex shrink-0 cursor-pointer items-center gap-2 border-b-2 px-3.5 py-2 text-sm font-semibold transition-colors"
              style={{
                borderColor:
                  scamView === 'result'
                    ? 'var(--color-scam-violet)'
                    : 'transparent',
                color:
                  scamView === 'result'
                    ? 'var(--color-scam-violet)'
                    : 'var(--color-text-muted)',
              }}
            >
              <FileText size={16} aria-hidden="true" />
              <span>{t.scamNav?.result || 'Result'}</span>
              {Boolean(scamResult) && (
                <span
                  className="inline-block h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: 'var(--color-scam-violet)' }}
                  aria-hidden="true"
                />
              )}
            </button>
          </nav>

          {scamView === 'check' ? (
            <CheckPage
              apiUrl={resolvedApiUrl}
              useMockOnly={resolvedDemoMode}
              onResultReady={(res) => {
                setScamResult(res);
                setScamView('result');
              }}
            />
          ) : (
            <ScamResultPage
              result={scamResult}
              onToggleAlreadyPaid={handleToggleScamAlreadyPaid}
              onCheckAnother={() => setScamView('check')}
            />
          )}
        </div>
      )}
    </AppShell>
  );
}

export default App;
