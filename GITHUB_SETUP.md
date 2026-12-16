# VYBE GitHub Integration & CI Workflow

- **Repository URL:** `https://github.com/VanshMalhotra1301/campus-people-connect.git`
- **Primary Branch:** `main`
- **CI Workflow:** `.github/workflows/ci.yml`

---

## 1. Repository & Remote Setup

```bash
# Inspect existing remote
git remote -v

# Configure origin if not linked yet
git remote add origin https://github.com/VanshMalhotra1301/campus-people-connect.git
# (Or update an existing origin URL safely:)
# git remote set-url origin https://github.com/VanshMalhotra1301/campus-people-connect.git

# Ensure main branch is active
git branch -M main
```

---

## 2. Pre-Push Safety Checklist

Always confirm sensitive local files remain ignored before staging:

```bash
git status --ignored
```

Verify `.gitignore` excludes:
- `.env`, `.env.local`, `.env.*.local`
- `.vercel/`
- `node_modules/`, `.next/`, `build/`, `out/`
- `*.log`, `*.pem`, `*.key`, `*.sqlite`, `*.db`

Scan staged files before pushing so no passwords, service-role keys, or tokens enter Git history.

---

## 3. Standard Commit & Push Flow

```bash
git add -A
git status
git commit -m "Finalize VYBE platform for production deployment"
git push -u origin main
```

Never run `git push --force` against shared branches unless explicitly authorized.

---

## 4. Continuous Integration (`.github/workflows/ci.yml`)

Every push or pull request targeting `main` automatically executes:
1. `npm ci`
2. `npm run lint`
3. `npm run typecheck`
4. `npm test`
5. `npm run build` (using safe non-secret placeholder build values only)

Production deployments remain cleanly delegated to Vercel's native Git integration and `vercel --prod`.
