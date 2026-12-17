import { describe, expect, it } from 'vitest';
import { getApiBaseUrl, getEnvConfig, isDemoModeEnabled } from './env';

describe('env config helper', () => {
  it('reads VITE_API_URL and strips trailing slashes', () => {
    const cfg = getEnvConfig({
      VITE_API_URL: 'http://127.0.0.1:8000/',
      VITE_DEMO_MODE: 'false',
    });
    expect(cfg).toEqual({
      apiUrl: 'http://127.0.0.1:8000',
      demoMode: false,
    });
    expect(getApiBaseUrl({ VITE_API_URL: 'https://api.example.com///' })).toBe(
      'https://api.example.com'
    );
  });

  it('defaults demoMode to true when VITE_DEMO_MODE is unset', () => {
    expect(isDemoModeEnabled({})).toBe(true);
    expect(isDemoModeEnabled({ VITE_DEMO_MODE: 'true' })).toBe(true);
    expect(isDemoModeEnabled({ VITE_DEMO_MODE: 'false' })).toBe(false);
  });
});
