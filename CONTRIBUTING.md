# Contributing to SmartLight Home

Thanks for your interest in contributing. Here's how to get started.

## Development Setup

```bash
git clone https://github.com/your-username/SmartLightHome.git
cd SmartLightHome
npm install
npx expo install --fix
npm run start
```

## Code Style

This project uses ESLint with the Expo config:

```bash
npm run lint
```

Please fix all lint errors before submitting a PR.

## Submitting Changes

1. Fork the repo and create a branch from `main`:
   ```bash
   git checkout -b feat/your-feature-name
   ```
2. Make your changes and commit with a clear message:
   ```bash
   git commit -m "feat: add lamp scheduling screen"
   ```
3. Push and open a Pull Request against `main`.

## Commit Convention

Use [Conventional Commits](https://www.conventionalcommits.org/):

| Prefix | Use for |
|--------|---------|
| `feat:` | New feature |
| `fix:` | Bug fix |
| `docs:` | Documentation only |
| `refactor:` | Code change without feature/fix |
| `chore:` | Build, deps, config |

## Reporting Issues

Open a GitHub Issue with:
- Steps to reproduce
- Expected vs actual behavior
- Device / OS / Expo SDK version
