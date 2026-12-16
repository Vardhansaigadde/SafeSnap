# Git workflow for 3 people

## One-time setup (Member B or whoever creates the repo)
```bash
cd safesnap
git init
git add .
git commit -m "Initial SafeSnap scaffold"
git branch -M main
git remote add origin https://github.com/<your-username>/safesnap.git
git push -u origin main
```
Create the empty repo on github.com first (no README). Then add the other two under Settings > Collaborators.

## Everyone else
```bash
git clone https://github.com/<your-username>/safesnap.git
cd safesnap
git checkout -b feature/<your-name>-<task>
```

## Daily routine
```bash
git checkout main && git pull
git checkout feature/<your-branch>
git merge main                  # bring in teammates' work
# ... work ...
git add <your-folder>/
git commit -m "Add strip_exif with test"
git push -u origin feature/<your-branch>
```
Then open a Pull Request on GitHub, ask one teammate to review, and merge into `main`.

## Rules
- Each person edits only their own folders (see README).
- Small commits, small pull requests, pull `main` every morning.
- Never commit: photos, `.env`, keys, tokens, model weights (.gitignore covers most).
- Do not edit docs/API_CONTRACT.md alone; agree as a team.
- Protect `main`: Settings > Branches > require a pull request before merging.
