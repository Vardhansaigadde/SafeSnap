import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  FileText,
  ImagePlus,
  Search,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import { AppShell } from './app/AppShell';
import { HomeScreen } from './app/HomeScreen';
import { buildDisplayReport, MOCK_REPORT } from './photo/mockPhotoData';
import { CameraPage } from './photo/pages/CameraPage';
import { ReportPage } from './photo/pages/ReportPage';
import { ResultPage as PhotoResultPage } from './photo/pages/ResultPage';
import { SourceFinderPage } from './photo/pages/SourceFinderPage';
import { UploadPage } from './photo/pages/UploadPage';
import { buildMockScamAnalysis } from './scam/mockScamData';
import { CheckPage } from './scam/pages/CheckPage';
import { ResultPage as ScamResultPage } from './scam/pages/ResultPage';
import {
  analyzeScamApi,
  downloadEvidencePdf,
  pollPhotoJobUntilComplete,
  uploadPhotoForProtection,
} from './shared/apiClient';
import { getEnvConfig } from './shared/env';
import { getMessages } from './shared/i18n';

const PHOTO_SUBVIEWS = [
  { id: 'upload', key: 'upload', Icon: Upload },
  { id: 'camera', key: 'camera', Icon: Camera },
  { id: 'result', key: 'result', Icon: ImagePlus },
  { id: 'report', key: 'report', Icon: FileText },
  { id: 'finder', key: 'finder', Icon: Search },
];

export function App({
  initialTab = 'home',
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
  const [activeTab, setActiveTab] = useState(initialTab);
  const [photoView, setPhotoView] = useState(initialPhotoView);
  const [isSubmittingPhoto, setIsSubmittingPhoto] = useState(false);
  const [jobStatus, setJobStatus] = useState('done');
  const [jobStatusText, setJobStatusText] = useState('');
  const [photoError, setPhotoError] = useState(null);
  const [photoErrorCode, setPhotoErrorCode] = useState(null);
  const [photoTimedOut, setPhotoTimedOut] = useState(false);
  const [lastPhotoFile, setLastPhotoFile] = useState(null);
  const [report, setReport] = useState(initialReport);
  const [reportPreviewUrl, setReportPreviewUrl] = useState(null);

  const [scamView, setScamView] = useState(initialScamView);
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
      (photoView === 'result' || photoView === 'report') &&
      Boolean(report?.is_mock)) ||
    (activeTab === 'scam' &&
      scamView === 'result' &&
      Boolean(scamResult?.is_mock));

  async function handleProtectFile(file) {
    if (!file) return;
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setLastPhotoFile(file);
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
      setPhotoView('report');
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

  function handleLoadSampleReport() {
    setPhotoError(null);
    setPhotoErrorCode(null);
    setPhotoTimedOut(false);
    setJobStatus('done');
    setReport(MOCK_REPORT);
    setPhotoView('report');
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
            if (view === 'report') {
              handleLoadSampleReport();
            } else {
              setPhotoView(view);
            }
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
              const hasReady = (id === 'result' || id === 'report') && Boolean(report);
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
                  {hasReady && (
                    <span
                      className="inline-block h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: 'var(--color-photo-teal)' }}
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {photoView === 'upload' && (
            <UploadPage
              language={language}
              onSubmitFile={handleProtectFile}
              onOpenCamera={() => setPhotoView('camera')}
              onOpenSampleReport={handleLoadSampleReport}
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

          {photoView === 'result' && (
            <PhotoResultPage
              report={photoError ? null : report}
              jobStatus={jobStatus}
              isLoading={isSubmittingPhoto}
              errorMessage={photoError}
              isTimedOut={photoTimedOut}
              onOpenReport={() => setPhotoView('report')}
              onLoadSampleReport={handleLoadSampleReport}
              evidenceDownloader={(id) =>
                downloadEvidencePdf(id, { baseUrl: resolvedApiUrl })
              }
              onRetry={
                lastPhotoFile ? () => handleProtectFile(lastPhotoFile) : handleLoadSampleReport
              }
            />
          )}

          {photoView === 'report' && (
            <ReportPage
              report={photoError ? null : report}
              jobStatus={jobStatus}
              isLoading={isSubmittingPhoto}
              errorMessage={photoError}
              isTimedOut={photoTimedOut}
              onProtectAnother={() => setPhotoView('upload')}
              onOpenResult={() => setPhotoView('result')}
              onOpenFinder={() => setPhotoView('finder')}
              onLoadSampleReport={handleLoadSampleReport}
              evidenceDownloader={(id) =>
                downloadEvidencePdf(id, { baseUrl: resolvedApiUrl })
              }
              onRetry={
                lastPhotoFile ? () => handleProtectFile(lastPhotoFile) : handleLoadSampleReport
              }
            />
          )}

          {photoView === 'finder' && (
            <SourceFinderPage
              apiUrl={resolvedApiUrl}
              onOpenReport={() => setPhotoView('report')}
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
