# Error Fix Guide: Unexpected token '<', '<!DOCTYPE' is not valid JSON

## Problem
Website scan করার সময় এই error দেখা যায়:

```txt
Unexpected token '<', "<!DOCTYPE "... is not valid JSON
```

এর মানে browser JSON result আশা করেছিল, কিন্তু server HTML page ফেরত দিয়েছে। সাধারণত ৩ কারণে হয়:

1. `/api/scan` API route ঠিকভাবে deploy হয়নি।
2. Project Cloudflare Workers হিসেবে deploy না হয়ে static upload/Pages হিসেবে deploy হয়েছে।
3. scan করা website বেশি heavy হওয়ায় Worker request fail হয়েছে।

## এই fixed version-এ যা ঠিক করা হয়েছে

- Scan request এখন POST method দিয়ে যাবে।
- API route `/api/scan` এবং `/api/scan/` দুইটাই support করবে।
- `/api/health` test route যোগ করা হয়েছে।
- JSON না এলে raw technical error দেখাবে না। Friendly message দেখাবে।
- Cloudflare free plan-এর জন্য scan limit কমানো হয়েছে যাতে heavy website scan করলেও Worker crash কম হয়।
- Direct links output আগের মতো থাকবে।

## সবচেয়ে সহজ Fix Process

### Step 1: এই নতুন ZIP extract করুন

ZIP extract করলে folder পাবেন:

```txt
website-link-extractor-fixed-v2
```

### Step 2: GitHub repo খুলুন

আপনার আগের repo খুলুন:

```txt
website-link-extractor
```

### Step 3: Fixed files upload করুন

GitHub repo-এর main page-এ যান:

```txt
Add file → Upload files
```

তারপর fixed folder-এর ভিতরের সব files/folders upload করুন:

```txt
public
src
package.json
wrangler.jsonc
README.md
```

যদি GitHub replace করতে বলে, replace/commit করুন।

### Step 4: Commit changes করুন

নিচে গিয়ে লিখুন:

```txt
Fix API JSON error
```

তারপর click করুন:

```txt
Commit changes
```

### Step 5: Cloudflare-এ redeploy করুন

Cloudflare Dashboard খুলুন।

```txt
Workers & Pages → website-link-extractor → Deployments
```

তারপর latest GitHub commit থেকে deploy/redeploy করুন।

যদি deploy button দিয়ে করেছিলেন, তাহলে GitHub README থেকে আবার:

```txt
Deploy to Cloudflare
```

button চাপুন।

## Deploy হওয়ার পর test করুন

আপনার live website URL-এর শেষে `/api/health` দিন।

Example:

```txt
https://website-link-extractor.yourname.workers.dev/api/health
```

সঠিক হলে এরকম দেখাবে:

```json
{
  "ok": true,
  "app": "Website Link Extractor",
  "version": "2.0-fixed-api"
}
```

যদি এটা না দেখায়, তাহলে project static হিসেবে deploy হয়েছে। Workers হিসেবে redeploy করতে হবে।

## তারপর scan করুন

Website open করুন:

```txt
https://website-link-extractor.yourname.workers.dev
```

তারপর যেকোনো public website URL দিন এবং Scan Website চাপুন।

## Important

Backlink data free version-এ থাকবে না। Real backlink data পেতে external backlink API লাগে।
