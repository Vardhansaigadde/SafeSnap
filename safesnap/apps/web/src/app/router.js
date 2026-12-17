export const PHOTO_ROUTES = ['upload', 'camera', 'report', 'finder', 'evidence'];
export const SCAM_ROUTES = ['check', 'result'];

const LEGACY_MAP = {
  upload: { module: 'photo', page: 'upload' },
  camera: { module: 'photo', page: 'camera' },
  report: { module: 'photo', page: 'report' },
  finder: { module: 'photo', page: 'finder' },
  evidence: { module: 'photo', page: 'evidence' },
  scamshield: { module: 'scam', page: 'check' },
  check: { module: 'scam', page: 'check' },
  result: { module: 'scam', page: 'result' },
};

export function resolveRouteFromLocation(pathname = '/', hash = '') {
  const hashClean = hash.replace(/^#\/?/, '').replace(/\/+$/, '').trim().toLowerCase();
  const pathClean = pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
  const raw = hashClean || (pathClean && pathClean !== 'index.html' ? pathClean : '');

  if (!raw) {
    return { module: 'photo', page: 'upload' };
  }

  if (LEGACY_MAP[raw]) {
    return LEGACY_MAP[raw];
  }

  if (raw === 'photo') {
    return { module: 'photo', page: 'upload' };
  }
  if (raw === 'scam') {
    return { module: 'scam', page: 'check' };
  }

  const parts = raw.split('/');
  if (parts.length === 2) {
    const [mod, sub] = parts;
    if (mod === 'photo' && PHOTO_ROUTES.includes(sub)) {
      return { module: 'photo', page: sub };
    }
    if (mod === 'scam' && SCAM_ROUTES.includes(sub)) {
      return { module: 'scam', page: sub };
    }
  }

  return { module: 'not-found', page: 'not-found' };
}

export function routeToHash(module, page) {
  if (module === 'photo' && page === 'upload') return '';
  if (module === 'photo' || module === 'scam') {
    return `#/${module}/${page}`;
  }
  return '';
}
