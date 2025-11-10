# GitHub Setup Guide

Complete guide to push your Gospel Movies project to GitHub.

## Files Prepared ✅

The following files have been created to make your repository GitHub-ready:

### Core Documentation
- ✅ **README.md** - Comprehensive project documentation with badges, features, setup instructions
- ✅ **LICENSE** - MIT License for open source
- ✅ **CHANGELOG.md** - Version history and changes
- ✅ **CONTRIBUTING.md** - Contribution guidelines
- ✅ **CODE_OF_CONDUCT.md** - Community guidelines
- ✅ **SECURITY.md** - Security policy and vulnerability reporting
- ✅ **DEPLOYMENT.md** - Deployment guide for various platforms
- ✅ **API_DOCUMENTATION.md** - Complete API reference

### GitHub-Specific Files
- ✅ **.gitignore** - Ignores unnecessary files
- ✅ **.dockerignore** - Ignores files in Docker builds
- ✅ **.github/ISSUE_TEMPLATE/bug_report.md** - Bug report template
- ✅ **.github/ISSUE_TEMPLATE/feature_request.md** - Feature request template
- ✅ **.github/PULL_REQUEST_TEMPLATE.md** - Pull request template
- ✅ **.github/workflows/ci.yml** - CI/CD pipeline

### Development Tools
- ✅ **setup.py** - Automated development environment setup script

## Pre-Push Checklist

Before pushing to GitHub, ensure:

### 1. Sensitive Data Protection ⚠️

Check that NO sensitive data is in your files:

```bash
# Check for potential secrets
grep -r "password" .
grep -r "secret" .
grep -r "api_key" .
```

**Important:** 
- Ensure `.env` file is in `.gitignore` (✅ Already done)
- Never commit API keys, passwords, or secrets
- Use `.env.example` as template only

### 2. Database Files

The `.gitignore` already excludes:
- `*.db`
- `*.sqlite`
- `*.sqlite3`
- `instance/` folder

Your database won't be pushed to GitHub. ✅

### 3. Virtual Environment

The `venv/` folder is already excluded in `.gitignore`. ✅

## Step-by-Step: Push to GitHub

### Option 1: First Time Setup (New Repository)

#### 1. Initialize Git Repository

```bash
cd "c:\Users\pc\Documents\Gospel Movie app"
git init
```

#### 2. Add All Files

```bash
git add .
```

#### 3. Check What Will Be Committed

```bash
git status
```

Verify that sensitive files are NOT listed (should see .env excluded).

#### 4. Make Initial Commit

```bash
git commit -m "Initial commit: Gospel Movies streaming platform

- Complete Netflix-style streaming platform
- User authentication and social features
- Reviews, ratings, and recommendations
- Analytics dashboard
- Mobile React Native app
- Payment integration with Stripe
- Docker deployment setup
- Comprehensive documentation"
```

#### 5. Add Remote Repository

```bash
git remote add origin https://github.com/lanretuase/Gospel_Movie_app.git
```

#### 6. Push to GitHub

```bash
git branch -M main
git push -u origin main
```

### Option 2: Existing Repository (Update)

If repository already exists:

```bash
cd "c:\Users\pc\Documents\Gospel Movie app"

# Add all new files
git add .

# Commit changes
git commit -m "Add comprehensive documentation and GitHub setup"

# Push to existing repository
git push origin main
```

## GitHub Repository Settings

### 1. Repository Description

Add this description on GitHub:

```
🎬 Professional Netflix-style gospel movie streaming platform built with Flask. Features social interactions, reviews, analytics, mobile apps, and payment integration.
```

### 2. Topics (Tags)

Add these topics to help people discover your project:

```
flask, python, streaming, video-platform, netflix, gospel, movies, 
react-native, mobile-app, stripe, social-media, analytics, docker, 
web-application, postgresql, redis, celery
```

### 3. Enable Features

On GitHub repository settings, enable:
- ✅ Issues
- ✅ Discussions (optional)
- ✅ Projects (optional)
- ✅ Wiki (optional)

### 4. Branch Protection

For `main` branch, consider:
- Require pull request reviews
- Require status checks to pass
- Require branches to be up to date

## Automated CI/CD

The `.github/workflows/ci.yml` file will automatically:
- ✅ Run tests on push/PR
- ✅ Check code quality
- ✅ Scan for security issues
- ✅ Build Docker images
- ✅ Generate coverage reports

## GitHub Actions Badge

After first push, add this badge to README.md:

```markdown
[![CI/CD](https://github.com/lanretuase/Gospel_Movie_app/workflows/CI%2FCD%20Pipeline/badge.svg)](https://github.com/lanretuase/Gospel_Movie_app/actions)
```

## After Pushing

### 1. Verify on GitHub

Visit: https://github.com/lanretuase/Gospel_Movie_app

Check:
- ✅ README displays correctly
- ✅ All files are present
- ✅ No sensitive data visible
- ✅ .env file is NOT visible (should be excluded)
- ✅ Database files are NOT visible

### 2. Set Up GitHub Pages (Optional)

For project documentation:
1. Go to Settings > Pages
2. Select branch: `main`
3. Select folder: `/docs` or `/` (root)
4. Save

### 3. Add Collaborators (Optional)

Settings > Collaborators > Add people

### 4. Create First Release

1. Go to Releases
2. Click "Create a new release"
3. Tag: `v1.0.0`
4. Title: `Gospel Movies v1.0.0 - Initial Release`
5. Description: Copy from CHANGELOG.md
6. Publish release

## Clone Repository Elsewhere

To clone on another machine:

```bash
git clone https://github.com/lanretuase/Gospel_Movie_app.git
cd Gospel_Movie_app

# Run automated setup
python setup.py

# Or manual setup
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
# Edit .env with your settings
python main.py
```

## Common Git Commands

### Check Status
```bash
git status
```

### Add Files
```bash
git add .                    # Add all files
git add filename.py         # Add specific file
```

### Commit Changes
```bash
git commit -m "Description of changes"
```

### Push Changes
```bash
git push origin main
```

### Pull Latest Changes
```bash
git pull origin main
```

### Create Branch
```bash
git checkout -b feature/new-feature
```

### Switch Branch
```bash
git checkout main
```

### Merge Branch
```bash
git checkout main
git merge feature/new-feature
```

### View Commit History
```bash
git log
git log --oneline
```

## Troubleshooting

### Large Files

If you get errors about large files:

```bash
# Check file sizes
find . -type f -size +50M

# Remove large files from tracking
git rm --cached path/to/large/file
```

### Accidentally Committed Secrets

If you accidentally committed secrets:

1. **Rotate the secrets immediately** (change passwords, regenerate API keys)
2. Remove from history:
```bash
git filter-branch --force --index-filter \
  "git rm --cached --ignore-unmatch path/to/secret/file" \
  --prune-empty --tag-name-filter cat -- --all
```
3. Force push:
```bash
git push origin --force --all
```

### Merge Conflicts

```bash
# Pull latest
git pull origin main

# Fix conflicts in files
# Then:
git add .
git commit -m "Resolve merge conflicts"
git push origin main
```

## Security Reminders ⚠️

**NEVER commit:**
- ❌ `.env` file
- ❌ Database files (*.db, *.sqlite)
- ❌ API keys or secrets
- ❌ Passwords
- ❌ Private keys (.pem, .key)
- ❌ User uploads (if containing sensitive data)
- ❌ Virtual environment (venv/)

**ALWAYS:**
- ✅ Use `.gitignore`
- ✅ Use environment variables
- ✅ Use `.env.example` as template
- ✅ Rotate secrets if accidentally exposed
- ✅ Review commits before pushing

## Next Steps

1. ✅ Push to GitHub
2. ✅ Verify repository looks good
3. ✅ Set up branch protection
4. ✅ Add topics/tags
5. ✅ Create first release
6. ✅ Share with community
7. ✅ Monitor CI/CD pipeline
8. ✅ Respond to issues/PRs

## Support

Questions? Check:
- GitHub Docs: https://docs.github.com
- Git Documentation: https://git-scm.com/doc
- This README: README.md

---

**Ready to push!** 🚀

Run these commands now:

```bash
cd "c:\Users\pc\Documents\Gospel Movie app"
git init
git add .
git commit -m "Initial commit: Gospel Movies streaming platform"
git remote add origin https://github.com/lanretuase/Gospel_Movie_app.git
git branch -M main
git push -u origin main
```
