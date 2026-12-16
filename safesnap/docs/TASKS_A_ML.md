# Member A - ML and GPU lead
**Owns:** `workers/gpu/`, `packages/evaluation/`. You have the riskiest job; B and C will help with the test set and demo.

## Day 1
- [ ] Create Kaggle account, enable GPU. Check licences of PhotoGuard and Mist repos and model weights; record in docs/LICENCES.md.
- [ ] Run the PhotoGuard (encoder attack first) or Mist notebook on ONE photo. Save the notebook in `workers/gpu/notebooks/`.
- [ ] Edit the original and the protected photo with the same prompt and seed. Compare by eye.

## Day 2
- [ ] Make a test set of ~10 consenting team photos at 512 px in `data/testset/` (not committed).
- [ ] Run protection and harmless edits ("change the background to a beach", "make the shirt blue") on all of them.
- [ ] Write the success rule with the team, e.g. "edits visibly degrade in X of Y tests at JPEG 95".

## Day 3 - DECISION GATE
- [ ] If no visible effect after 6-8 hours of effort, tell the team. Protection becomes "experimental, with honest results" and the core shifts to provenance, Source Finder and Scam Shield.

## Then
- [ ] `workers/gpu/protect/`: function `protect(image_path) -> protected_path`.
- [ ] `workers/gpu/edit_lab/`: function `edit(image_path, prompt, seed) -> edited_path` using an open-source model.
- [ ] `packages/evaluation/`: PSNR/SSIM (invisibility), SSIM/LPIPS between the two edits, CLIP score; repeat after JPEG 95/85/75 and resize; output the Report `tests` list and `grade`.
- [ ] `workers/gpu/modal_app.py`: deploy the worker on Modal for the demo.
- [ ] Precompute demo results into `data/results/` and tell C the file names.

## Done means
Given an image, your code returns the protected image and the `tests` + `grade` JSON from API_CONTRACT.md, with tests passing.
