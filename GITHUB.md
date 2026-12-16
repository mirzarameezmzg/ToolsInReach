# Publish the ToolsInReach source to GitHub

Target account: `mirzarameezmzg` (verify this is the account you intend to use).
Repository name: `ToolsInReach`. Use a private repository unless you explicitly intend to publish the source publicly.

## Option A: GitHub CLI

Install Git and the GitHub CLI if not already installed. Extract the ZIP, open a terminal in the `ToolsInReach` folder, and run:

```sh
gh auth login
gh auth status
git init -b main
git add .
git commit -m "Initial ToolsInReach branded website"
gh repo create mirzarameezmzg/ToolsInReach --private --source=. --remote=origin --push
```

If Git requests an author name or email, configure your Git identity before committing. If the repository already exists, do not overwrite it; inspect it and use the appropriate remote and branch.

## Option B: GitHub website

Open https://github.com/new, choose your account, name the repository `ToolsInReach`, select Private, and create an empty repository (no README or license). Use GitHub Desktop or Git to commit and push the extracted source tree. Do not upload just the ZIP if you want GitHub to track individual source files.

## Deployment and confidentiality

The repository is source storage, not a PHP/Python hosting service. GitHub Pages cannot run the server-side tools. Deploy using README.md and RELEASE.md, with `public/` as the document root. Keep real credentials, user data, and runtime settings outside Git; `.gitignore` covers the project's local state and environment files. The domain, server, and optional services must still be configured. The earlier core sample test reports are included as historical reports; branding checks are in `tests/branding-report.json`.
