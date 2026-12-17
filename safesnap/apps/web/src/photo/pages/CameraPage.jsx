import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Loader2,
  Lock,
  RefreshCw,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { KNOWN_LIMITS, UPLOAD_CONSENT_NOTE } from '../../shared/claims';
import { ErrorState } from '../../shared/StateNotice';

export function CameraPage({
  onSubmitFile,
  onBackToUpload,
  isSubmitting = false,
  errorMessage = null,
}) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  const [cameraState, setCameraState] = useState('starting');
  const [errorText, setErrorText] = useState(null);
  const [facingMode, setFacingMode] = useState('user');
  const [retryCount, setRetryCount] = useState(0);
  const [capturedFile, setCapturedFile] = useState(null);
  const [capturedUrl, setCapturedUrl] = useState(null);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function startCamera() {
      stopStream();
      setErrorText(null);
      setCameraState('starting');

      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraState('error');
        setErrorText(
          'Camera capture is unavailable in this browser or context. Try HTTPS/localhost or upload a file instead.'
        );
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode },
          audio: false,
        });

        if (!active) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setCameraState('ready');
      } catch (err) {
        if (!active) return;
        setCameraState('error');
        setErrorText(
          err?.name === 'NotAllowedError'
            ? 'Camera permission was denied. Allow camera access or upload a photo instead.'
            : 'Could not start camera. Check that no other app is using it.'
        );
      }
    }

    if (!capturedUrl) {
      startCamera();
    }

    return () => {
      active = false;
      stopStream();
    };
  }, [facingMode, capturedUrl, retryCount, stopStream]);

  useEffect(() => {
    return () => {
      if (capturedUrl && typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(capturedUrl);
      }
    };
  }, [capturedUrl]);

  function handleCapture() {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    const width = video.videoWidth || 640;
    const height = video.videoHeight || 480;
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, width, height);

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setErrorText('Could not capture frame from camera.');
          return;
        }
        const file = new File([blob], `safesnap-camera-${Date.now()}.jpg`, {
          type: 'image/jpeg',
        });
        const objectUrl = URL.createObjectURL(blob);
        stopStream();
        setCapturedFile(file);
        setCapturedUrl(objectUrl);
        setCameraState('captured');
      },
      'image/jpeg',
      0.92
    );
  }

  function handleRetake() {
    setCapturedFile(null);
    setCapturedUrl(null);
    setCameraState('starting');
  }

  const displayedError = errorText || errorMessage;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12" data-testid="photo-camera-page">
      <section
        className="safesnap-surface-elevated p-5 sm:p-7 lg:col-span-8"
        aria-labelledby="camera-heading"
      >
        <span
          className="inline-flex items-center gap-1.5 text-xs font-bold"
          style={{ color: 'var(--color-photo-teal)' }}
        >
          <Camera size={15} aria-hidden="true" />
          <span>Browser Camera Capture</span>
        </span>

        <h1
          id="camera-heading"
          className="mt-2 mb-1.5 text-2xl font-bold sm:text-3xl"
          style={{ color: 'var(--color-text)' }}
        >
          Take a photo with your camera
        </h1>
        <p className="m-0 text-sm sm:text-base" style={{ color: 'var(--color-text-muted)' }}>
          Capture a consenting photo directly in the browser, then strip EXIF metadata and run protection checks.
        </p>

        <div className="mt-4">
          {cameraState === 'error' && !capturedUrl ? (
            <ErrorState
              title="Camera preview unavailable"
              description={displayedError}
              onRetry={() => setRetryCount((prev) => prev + 1)}
              retryLabel="Retry Camera"
              testId="camera-error-panel"
              actions={
                <button
                  type="button"
                  onClick={onBackToUpload}
                  disabled={isSubmitting}
                  className="tap-target inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white"
                  style={{ backgroundColor: 'var(--color-photo-teal)' }}
                >
                  <Upload size={16} aria-hidden="true" />
                  <span>Upload Photo Instead</span>
                </button>
              }
            />
          ) : (
            <div
              className="relative flex min-h-72 items-center justify-center overflow-hidden rounded-2xl border"
              style={{
                backgroundColor: 'var(--color-surface-subtle)',
                borderColor: 'var(--color-border-strong)',
              }}
            >
              {capturedUrl ? (
                <img
                  src={capturedUrl}
                  alt="Captured camera preview"
                  className="max-h-96 w-full object-contain"
                />
              ) : (
                <>
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="max-h-96 w-full object-contain"
                  />
                  {cameraState === 'starting' && (
                    <div
                      role="status"
                      className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-50/90 text-sm font-medium"
                      style={{ color: 'var(--color-text-muted)' }}
                    >
                      <Loader2
                        size={24}
                        aria-hidden="true"
                        className="animate-spin"
                        style={{ color: 'var(--color-photo-teal)' }}
                      />
                      <span>Starting camera…</span>
                    </div>
                  )}
                </>
              )}
              <canvas ref={canvasRef} className="sr-only" />
            </div>
          )}
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          {!capturedUrl ? (
            <>
              <button
                type="button"
                onClick={handleCapture}
                disabled={cameraState !== 'ready' || isSubmitting}
                className="tap-target inline-flex cursor-pointer items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                style={{ backgroundColor: 'var(--color-photo-teal)' }}
              >
                <Camera size={17} aria-hidden="true" />
                <span>Capture Photo</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setFacingMode((prev) =>
                    prev === 'user' ? 'environment' : 'user'
                  )
                }
                disabled={cameraState !== 'ready' || isSubmitting}
                className="tap-target inline-flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
                style={{
                  backgroundColor: 'var(--color-surface)',
                  borderColor: 'var(--color-border-strong)',
                  color: 'var(--color-text)',
                }}
              >
                <RefreshCw size={16} aria-hidden="true" />
                <span>Switch Camera</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => capturedFile && onSubmitFile(capturedFile)}
                disabled={isSubmitting}
                className="tap-target inline-flex cursor-pointer items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                style={{ backgroundColor: 'var(--color-photo-teal)' }}
              >
                <ShieldCheck size={17} aria-hidden="true" />
                <span>
                  {isSubmitting ? 'Processing…' : 'Protect Captured Photo'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleRetake}
                disabled={isSubmitting}
                className="tap-target inline-flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold"
                style={{
                  backgroundColor: 'var(--color-surface)',
                  borderColor: 'var(--color-border-strong)',
                  color: 'var(--color-text)',
                }}
              >
                <RefreshCw size={16} aria-hidden="true" />
                <span>Retake</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onBackToUpload}
            disabled={isSubmitting}
            className="tap-target inline-flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold"
            style={{
              backgroundColor: 'var(--color-surface-subtle)',
              borderColor: 'var(--color-border)',
              color: 'var(--color-text)',
            }}
          >
            <Upload size={16} aria-hidden="true" />
            <span>Back to Upload</span>
          </button>
        </div>
      </section>

      <aside className="flex flex-col gap-4 lg:col-span-4" aria-label="Camera guidance and privacy">
        <section
          className="safesnap-card p-5"
          style={{
            backgroundColor: 'var(--color-ok-soft)',
            borderColor: 'var(--color-ok-border)',
          }}
        >
          <div
            className="flex items-center gap-2 text-sm font-bold"
            style={{ color: 'var(--color-ok)' }}
          >
            <Lock size={16} aria-hidden="true" />
            <span>Camera &amp; Upload Privacy</span>
          </div>
          <p className="mt-1.5 mb-0 text-sm" style={{ color: 'var(--color-text)' }}>
            {UPLOAD_CONSENT_NOTE} Camera tracks stop immediately after capture or leaving this screen.
          </p>
        </section>

        <section className="safesnap-card p-5">
          <h2 className="mt-0 mb-1.5 text-base font-bold">Honest Scope</h2>
          <p className="m-0 text-sm" style={{ color: 'var(--color-text-muted)' }}>
            {KNOWN_LIMITS[0]}
          </p>
        </section>
      </aside>
    </div>
  );
}
