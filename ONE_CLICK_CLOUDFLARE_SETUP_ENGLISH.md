# One-Click Cloudflare Deploy Setup

This project is built for Cloudflare Workers with Static Assets. The frontend and backend scanner run together inside one Cloudflare Worker deployment.

## Important

You cannot deploy a local ZIP directly with the Deploy to Cloudflare button. The one-click button needs a public GitHub or GitLab repository. First upload this project to a public GitHub repository, then click the Deploy to Cloudflare button from the README.

---

# Method A: One-Click Deploy from GitHub

## Step 1: Extract the ZIP

Extract the ZIP file. You will see this folder:

```txt
website-link-extractor
```

## Step 2: Create a GitHub repository

Go to GitHub and create a new public repository:

```txt
website-link-extractor
```

## Step 3: Upload the project files

Open the repository and click:

```txt
Add file → Upload files
```

Upload everything inside the extracted `website-link-extractor` folder:

```txt
public/
src/
package.json
wrangler.jsonc
README.md
INSTALL_CLOUDFLARE.md
FEATURES.md
```

Then click:

```txt
Commit changes
```

## Step 4: Edit README.md

Open `README.md` and replace:

```txt
YOUR_USERNAME
```

with your real GitHub username.

Example:

```md
[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/kaka/website-link-extractor)
```

Save it by clicking:

```txt
Commit changes
```

## Step 5: Click Deploy to Cloudflare

Go back to the repository homepage. Click the button:

```txt
Deploy to Cloudflare
```

## Step 6: Authorize Cloudflare

Sign in to Cloudflare and authorize GitHub access when asked.

## Step 7: Deploy

Keep the default settings and continue until Cloudflare finishes the deployment.

## Step 8: Open the live URL

Cloudflare will give you a `.workers.dev` URL. Open it to use the website.

---

# Method B: Manual Node.js Deploy

Use this method if you want to deploy from your computer.

```bash
cd website-link-extractor
npm install
npm run dev
npx wrangler login
npm run deploy
```

---

# Common Fixes

## The deploy button does not work

Make sure the repository is public and the README button contains your real GitHub username.

## Deployment fails

Make sure these files exist:

```txt
package.json
wrangler.jsonc
src/index.js
public/index.html
```

## Some websites cannot be scanned

Some websites block automated requests or Cloudflare Worker traffic. This is expected for protected websites.

## Backlink data is missing

Real backlink data requires a backlink API such as Ahrefs, Moz, Semrush, Majestic, or Google Search Console.
