/**
 * Honest claims and known limits aligned strictly with docs/CLAIMS.md.
 */

export const HONEST_SCOPE_SUMMARY =
  'SafeSnap makes AI edits harder on tested open-source editors and shows measured results, including where protection fails.';

export const PROVENANCE_SUMMARY =
  'Helps prove which image is the original (evidence, not legal proof).';

export const KNOWN_LIMITS = [
  'Protection is model-specific and weakened by JPEG compression, resizing, screenshots and denoisers.',
  'Enforced only in compliant tools such as SafeSnap’s own editor; closed models (ChatGPT etc.) are not targeted and are not expected to be affected.',
  'Source Finder and fingerprint matching give confidence, not proof.',
];

export const VICTIM_GUIDANCE = {
  helpline: '1930',
  portal: 'https://cybercrime.gov.in',
  portalLabel: 'cybercrime.gov.in',
  chakshuPortal: 'https://sancharsaathi.gov.in/sfc',
  chakshuLabel: 'sancharsaathi.gov.in/sfc',
};

export const UPLOAD_CONSENT_NOTE =
  'Only upload consenting photos. Uploads are deleted on the server after processing.';
