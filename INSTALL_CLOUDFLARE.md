# Cloudflare Workers Installation Guide

This guide explains how to install and deploy the Website Link Extractor using Node.js, GitHub, and Cloudflare Workers.

## Requirements

Install these first:

- Node.js LTS
- npm
- Git
- A free Cloudflare account
- A GitHub account

## Method A: One-click Cloudflare deploy

Use this method after uploading the project to a public GitHub repository.

### Step 1: Create a GitHub repository

Create a new public GitHub repository named:

```txt
website-link-extractor
```

### Step 2: Upload all project files

Upload every file and folder from this project into that repository.

### Step 3: Edit the README button

Open `README.md` and replace this part:

```txt
YOUR_USERNAME
```

with your real GitHub username.

Example:

```md
[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/example-user/website-link-extractor)
```

### Step 4: Click the Deploy to Cloudflare button

Open the GitHub repository page and click:

```txt
Deploy to Cloudflare
```

### Step 5: Connect Cloudflare

Cloudflare will ask you to sign in and authorize GitHub.

### Step 6: Deploy

Keep the default project settings and continue until deployment is complete.

### Step 7: Open the live URL

Cloudflare will give you a live Workers URL. Open it and test the scanner.

## Method B: Deploy from your computer with Node.js

Use this method if you want to deploy manually from your own computer.

### Step 1: Extract the ZIP file

Extract the downloaded ZIP file.

### Step 2: Open the project folder in terminal

```bash
cd website-link-extractor
```

### Step 3: Install packages

```bash
npm install
```

### Step 4: Run locally

```bash
npm run dev
```

Then open the local URL shown in your terminal.

### Step 5: Login to Cloudflare

```bash
npx wrangler login
```

A browser window will open. Sign in to your Cloudflare account and approve Wrangler.

### Step 6: Deploy

```bash
npm run deploy
```

### Step 7: Open your live website

After deployment, Wrangler will show your live Cloudflare Workers URL.

## Important setup notes

The project uses Cloudflare Workers with Static Assets.

The frontend files are inside:

```txt
public/
```

The backend scanner is inside:

```txt
src/index.js
```

The Cloudflare configuration is inside:

```txt
wrangler.jsonc
```

## Common errors and fixes

### Error: command not found: npm

Install Node.js LTS and try again.

### Error: wrangler login failed

Check your internet connection and browser login session. Then run:

```bash
npx wrangler login
```

again.

### Error: deployment failed

Check that `wrangler.jsonc` exists and that the project folder contains `src/index.js` and `public/index.html`.

### Error: website could not be reached

The scanned website may be offline, private, blocked by anti-bot protection, or blocking Cloudflare Workers requests.

## Recommended custom domain

Use a short domain or subdomain such as:

```txt
link.yourdomain.com
checker.yourdomain.com
tools.yourdomain.com
```

## Best SEO page title

```txt
Website Link Extractor - Free Website Link Checker Tool
```

## Best homepage heading

```txt
Website Link Extractor
```

## Best URL slug

```txt
/free-website-link-checker
```
