/**
 * SafeSnap API TypeScript contract definitions.
 * Placeholder aligned with docs/API_CONTRACT.md + /api/photo/* and /api/scam/* routes
 * until replaced by `npm run gen:api-types` from Member B's OpenAPI schema.
 */

export interface ApiErrorResponse {
  error: string;
  message: string;
}

export type PhotoJobStatus = 'queued' | 'running' | 'done' | 'failed';
export type ProtectionGrade = 'Strong' | 'Partial' | 'Weak';
export type TestResultOutcome = 'pass' | 'partial' | 'fail';

export interface PhotoProtectResponse {
  job_id: string;
  status: PhotoJobStatus;
}

export interface PhotoHashes {
  original_sha256: string;
  protected_sha256: string;
}

export interface PhotoTimestamp {
  time: string;
  signature: string;
  label?: string;
  authority?: string;
  is_rfc3161?: boolean;
  source?: 'rfc3161' | 'ed25519' | 'server' | string;
  is_fallback?: boolean;
}

export interface PhotoInvisibilityMetrics {
  psnr: number;
  ssim: number;
}

export interface PhotoEditTestRow {
  condition: string;
  model: string;
  prompt: string;
  edit_diff_ssim: number;
  clip_score: number;
  result: TestResultOutcome;
}

export interface PhotoReportImages {
  original_url: string;
  protected_url: string;
  diff_map_url?: string;
  edited_original_url?: string;
  edited_protected_url?: string;
  edit_source?: 'precomputed' | 'live' | string;
}

export interface PhotoPolicyRules {
  ai_editing: 'notAllowed' | 'allowed' | string;
  ai_training: 'notAllowed' | 'allowed' | string;
}

export interface PhotoProtectionPolicy {
  version: string;
  policy_id: string;
  policy: PhotoPolicyRules;
  fingerprint: string;
  created: string;
  expires_at?: string;
  key_id: string;
}

export interface PhotoRobustnessRow {
  condition: string;
  recovered: boolean;
  method: string;
  decode_rate: number;
  status: string;
}

export interface CommercialTestEntry {
  tool: string;
  date: string;
  photo_id: string;
  prompt: string;
  original_result: string;
  protected_result: string;
  notes?: string;
}

export interface PhotoVerifyResponse {
  status: 'valid' | 'recovered' | 'probable' | 'invalid' | 'not_found' | string;
  method: 'manifest' | 'watermark' | 'fingerprint' | 'none' | string;
  confidence: number;
  policy: Record<string, unknown>;
  policy_id: string;
  notes: string;
}

export interface PhotoEditGateResponse {
  allowed: boolean;
  restricted?: boolean;
  error?: string;
  message?: string;
  status?: string;
  method?: string;
  policy_id: string;
  warning?: string | null;
  notes?: string;
  prompt?: string;
  edit_mode?: 'sd-inpaint' | 'cpu-preview' | string | null;
  edited_image_url?: string | null;
}

export interface PhotoReport {
  job_id: string;
  worker_mode?: 'modal' | 'local' | 'mock' | 'mock-fallback' | string;
  is_mock?: boolean;
  hashes: PhotoHashes;
  timestamp: PhotoTimestamp;
  invisibility: PhotoInvisibilityMetrics;
  tests: PhotoEditTestRow[];
  grade: ProtectionGrade;
  images: PhotoReportImages;
  policy_id?: string | null;
  policy?: PhotoProtectionPolicy | null;
  robustness?: PhotoRobustnessRow[] | null;
  commercial_tests?: CommercialTestEntry[] | null;
}

export interface PhotoJobResponse {
  job_id: string;
  status: PhotoJobStatus;
  report: PhotoReport | null;
  error?: string | null;
}

export interface SourceFinderResponse {
  match: boolean;
  confidence: number;
  phash_distance?: number;
  ssim?: number;
  inliers?: number;
  matched_original_id?: string;
  diff_map_url?: string | null;
}

export interface ScamAnalyzeRequest {
  text: string;
  already_paid: boolean;
  language?: string;
  source?: 'text' | 'ocr' | 'stt';
}

export interface ScamTacticHighlight {
  phrase: string;
  tactic: 'urgency' | 'authority' | 'payment_trap' | 'extortion' | 'remote_access' | string;
  tacticLabel?: string;
  explanation: string;
}

export interface ScamMatchedSignal {
  id: string;
  tactic?: string;
  label: string;
  matched_terms: string[];
}

export interface ScamMatchedPlaybook {
  id: string;
  title: string;
  severity: 'critical' | 'high' | 'medium' | 'low' | string;
  summary: string;
  score?: number;
  matched_signals: ScamMatchedSignal[];
  actions: string[];
  dont_do: string[];
}

export interface ScamReportRoute {
  id: string;
  label: string;
  sublabel: string;
  href: string;
  external: boolean;
  urgentWhenPaid?: boolean;
}

export interface ScamAnalyzeResponse {
  category?: string;
  signals?: string[];
  do_this_now?: string[];
  helpline?: string;
  engine?: string;
  is_mock?: boolean;
  flagged: boolean;
  already_paid: boolean;
  pressure_score: number;
  risk_level: 'critical' | 'high' | 'medium' | 'low' | 'none' | string;
  input_text: string;
  explanation?: string;
  tactics: ScamTacticHighlight[];
  matched_playbooks: ScamMatchedPlaybook[];
  actions: string[];
  report_routes?: ScamReportRoute[];
  no_red_flags_note?: string;
}

export interface ScamOcrResponse {
  text: string;
  extracted_text?: string;
}

export interface ScamTranscribeResponse {
  text: string;
  transcript?: string;
}

export interface EditLabDetectResponse {
  status: 'protected' | 'original' | string;
  method: 'watermark' | 'fingerprint' | 'none' | string;
  confidence?: number;
  policy_id?: string;
  notes?: string;
}

export interface EditLabEditResponse {
  status: 'protected' | 'edited' | string;
  message?: string;
  image?: string | null;
  method?: 'watermark' | 'fingerprint' | 'none' | string | null;
  confidence?: number | null;
  policy_id?: string;
  prompt?: string;
  edit_mode?: string | null;
  is_mock?: boolean;
  label?: string | null;
}

export interface HealthResponse {
  ok: boolean;
}
