# Website Link Extractor

A free Cloudflare Workers website link checker that extracts direct copy-ready links from any public website URL.

## What it shows

- All detected links
- Internal links
- External links
- Redirect links
- Broken links
- Feed links
- Social media links
- Email addresses
- Phone numbers
- Contact information links
- Policy page links
- Sitemap links
- Insecure HTTP links
- Shortened links
- Copy full report
- Copy any section
- Download CSV
- Download JSON
- Translate full report with a Google Translate link

## Honest backlink note

This free tool does not show real backlink data. Real backlink data needs an external backlink index API such as Ahrefs, Moz, Semrush, or Google Search Console.

The tool only checks links found inside the submitted website, sitemap, and limited internal pages.

## One-click deploy

Replace `YOUR_USERNAME` with your GitHub username after uploading this project to GitHub.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/YOUR_USERNAME/website-link-extractor)


## Beginner one-click setup

For the easiest setup, read:

- `ONE_CLICK_CLOUDFLARE_SETUP_ENGLISH.md`
- `ONE_CLICK_CLOUDFLARE_SETUP_BANGLA.md`

Fast flow:

```txt
Upload project to a public GitHub repository
→ Replace YOUR_USERNAME in README.md
→ Click Deploy to Cloudflare
→ Authorize Cloudflare
→ Deploy
→ Open the .workers.dev URL
```

## Local setup

```bash
npm install
npm run dev
```

## Deploy to Cloudflare Workers

```bash
npm run deploy
```

## Project structure

```txt
website-link-extractor/
  public/
    index.html
    style.css
    app.js
  src/
    index.js
  package.json
  wrangler.jsonc
  INSTALL_CLOUDFLARE.md
  FEATURES.md
```

## Limits

The scanner is intentionally limited so it can run on Cloudflare Workers without becoming slow or unstable.

- It scans the homepage
- It checks sitemap URLs when available
- It crawls a limited number of internal pages
- It checks a limited number of link statuses and redirects
- It blocks local/private IP ranges for safety
- It shows friendly errors instead of technical stack traces

## Best SEO title

Website Link Extractor - Free Website Link Checker Tool

## Best meta description

Free Website Link Extractor to find internal links, external links, redirect links, feed links, social media links, emails, contact pages, and policy pages from any website.
