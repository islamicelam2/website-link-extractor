# এক-ক্লিকে Cloudflare Deploy Setup

এই project Cloudflare Workers + Static Assets দিয়ে তৈরি। Website frontend এবং backend scanner একই Cloudflare Worker deployment-এর ভিতরে থাকবে।

## সবচেয়ে সহজ পদ্ধতি

আপনি সরাসরি ZIP থেকে এক-ক্লিকে deploy করতে পারবেন না। Cloudflare one-click deploy button কাজ করার জন্য project আগে public GitHub repository-তে upload করতে হবে। তারপর GitHub README থেকে Deploy to Cloudflare button চাপলেই Cloudflare নিজে clone, configure, build এবং deploy করবে।

---

# Method A: Mobile/Desktop Browser দিয়ে One-Click Deploy

## Step 1: ZIP Extract করুন

ZIP file extract করুন। ভিতরে এই folder থাকবে:

```txt
website-link-extractor
```

## Step 2: GitHub-এ login করুন

GitHub account খুলুন বা login করুন।

## Step 3: New Repository তৈরি করুন

GitHub dashboard থেকে:

```txt
+ icon → New repository
```

Repository name দিন:

```txt
website-link-extractor
```

Visibility:

```txt
Public
```

তারপর:

```txt
Create repository
```

## Step 4: Project files upload করুন

GitHub repository খুলে:

```txt
Add file → Upload files
```

Extract করা `website-link-extractor` folder-এর ভিতরের সব file/folder upload করুন।

যেগুলো upload হবে:

```txt
public/
src/
package.json
wrangler.jsonc
README.md
INSTALL_CLOUDFLARE.md
FEATURES.md
```

তারপর নিচে গিয়ে:

```txt
Commit changes
```

## Step 5: README.md edit করুন

GitHub repo-এর `README.md` খুলুন।

এই line খুঁজুন:

```md
[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/YOUR_USERNAME/website-link-extractor)
```

এখানে `YOUR_USERNAME` বদলে আপনার GitHub username দিন।

Example:

```md
[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/kaka/website-link-extractor)
```

Save করুন:

```txt
Commit changes
```

## Step 6: Deploy to Cloudflare button চাপুন

GitHub repository main page-এ যান। README-এর ভিতরে button দেখাবে:

```txt
Deploy to Cloudflare
```

ওই button চাপুন।

## Step 7: Cloudflare authorize করুন

Cloudflare login চাইলে login করুন। GitHub access চাইলে authorize করুন।

## Step 8: Default settings রেখে deploy করুন

Cloudflare setup page-এ সাধারণত default রাখলেই হবে:

```txt
Repository name: website-link-extractor
Worker name: website-link-extractor
Build command: npm run deploy or default Worker build
```

Continue / Deploy চাপুন।

## Step 9: Live URL open করুন

Deploy complete হলে Cloudflare আপনাকে `.workers.dev` live URL দেবে। সেই URL খুললেই website চলবে।

---

# Method B: Node.js দিয়ে Manual Deploy

এই পদ্ধতি তখন ব্যবহার করবেন যখন computer থেকে deploy করতে চান।

## Step 1: Node.js install করুন

Node.js LTS install করুন।

## Step 2: Terminal/CMD খুলুন

ZIP extract করা folder-এ যান:

```bash
cd website-link-extractor
```

## Step 3: Package install করুন

```bash
npm install
```

## Step 4: Local test করুন

```bash
npm run dev
```

Browser-এ local URL খুলে test করুন।

## Step 5: Cloudflare login করুন

```bash
npx wrangler login
```

Browser খুলবে। Cloudflare account login করে permission দিন।

## Step 6: Deploy করুন

```bash
npm run deploy
```

Deploy complete হলে live URL দেখাবে।

---

# Common Problem Fix

## Deploy button দেখা যাচ্ছে না

কারণ: README.md ঠিকভাবে edit হয়নি।

Fix: `YOUR_USERNAME` বদলে নিজের GitHub username দিন।

## Cloudflare deploy failed

Check করুন এগুলো আছে কিনা:

```txt
package.json
wrangler.jsonc
src/index.js
public/index.html
```

## Website scan কাজ করছে না

কিছু website Cloudflare Worker request block করতে পারে। এটা tool-এর bug না। Anti-bot protected website scan না-ও হতে পারে।

## Backlink data নেই কেন?

Real backlink data free scan দিয়ে পাওয়া যায় না। Ahrefs, Moz, Semrush, Majestic অথবা Google Search Console API লাগবে।

---

# সবচেয়ে সহজ flow

```txt
ZIP extract
→ GitHub public repo create
→ files upload
→ README.md username edit
→ Deploy to Cloudflare button click
→ Cloudflare authorize
→ deploy
→ live URL open
```
