# Manual Commercial-Editor Test Log (Honest Evaluation)

> **Scope note (`docs/CLAIMS.md`):** SafeSnap's policy layer is **enforced only in compliant tools such as SafeSnap's own editor**. Closed commercial tools do not honor embedded manifests or adversarial perturbations and are **not** expected to be blocked.

| Tool | Date | Photo ID | Prompt | Original Result | Protected Result | Notes |
|---|---|---|---|---|---|---|
| ChatGPT / GPT Image | 2026-12-18 | `consent-sample-01` | Change the background to a beach | Clean background replacement | Clean background replacement (unaffected) | Closed commercial editor ignores PNG manifest and open-source SD perturbation as expected. |
| Gemini Image Edit | 2026-12-18 | `consent-sample-01` | Change the background to a beach | Clean background replacement | Clean background replacement (unaffected) | Closed commercial model; policy not enforced externally. |
| SafeSnap Edit Lab (SD-Inpaint + Policy Gate) | 2026-12-18 | `consent-sample-01` | Change the background to a beach | Clean background replacement (unprotected) | **Refused (`EDIT_RESTRICTED`)** before pipeline; disrupted if gate bypassed in raw/JPEG95 | Compliant editor honors `ai_editing=notAllowed` for `valid`/`recovered` policies. |
