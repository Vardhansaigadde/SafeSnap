/**
 * Environment helper reading VITE_API_URL and VITE_DEMO_MODE from import.meta.env.
 */

export function getEnvConfig(envSource = import.meta.env) {
  const rawApiUrl = String(envSource?.VITE_API_URL || '').trim();
  const apiUrl = rawApiUrl.replace(/\/+$/, '');
  const rawDemo = envSource?.VITE_DEMO_MODE;
  const demoMode =
    rawDemo === undefined || rawDemo === ''
      ? true
      : String(rawDemo).toLowerCase() === 'true';

  return {
    apiUrl,
    demoMode,
  };
}

export function getApiBaseUrl(envSource = import.meta.env) {
  return getEnvConfig(envSource).apiUrl;
}

export function isDemoModeEnabled(envSource = import.meta.env) {
  return getEnvConfig(envSource).demoMode;
}
