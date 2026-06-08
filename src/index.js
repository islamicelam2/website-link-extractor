const MAX_INTERNAL_PAGES = 4;
const MAX_STATUS_CHECKS = 20;
const MAX_REDIRECT_HOPS = 4;
const FETCH_TIMEOUT_MS = 6500;
const MAX_HTML_BYTES = 800000;

const SOCIAL_HOSTS = [
  'facebook.com', 'fb.com', 'instagram.com', 'linkedin.com', 'youtube.com', 'youtu.be',
  'tiktok.com', 'twitter.com', 'x.com', 'pinterest.com', 'reddit.com', 'medium.com',
  'telegram.me', 't.me', 'whatsapp.com', 'wa.me', 'threads.net', 'snapchat.com',
  'discord.gg', 'discord.com', 'github.com', 'dribbble.com', 'behance.net'
];

const SHORTENER_HOSTS = [
  'bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'is.gd', 'buff.ly', 'ow.ly', 'cutt.ly',
  'rebrand.ly', 'shorturl.at', 's.id', 'rb.gy', 'lnkd.in'
];

const POLICY_KEYWORDS = [
  'privacy', 'terms', 'condition', 'refund', 'return', 'shipping', 'cookie', 'disclaimer',
  'legal', 'policy', 'gdpr', 'ccpa', 'accessibility'
];

const CONTACT_KEYWORDS = [
  'contact', 'about', 'support', 'help', 'customer-service', 'customer_service', 'location',
  'address', 'team', 'company', 'office', 'appointment'
];

const FEED_KEYWORDS = ['feed', 'rss', 'atom', 'xml'];

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
      'access-control-allow-origin': '*'
    }
  });
}

function cleanText(value = '') {
  return String(value)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeInputUrl(input) {
  let raw = String(input || '').trim();
  if (!raw) throw new Error('Please enter a website URL.');
  if (!/^https?:\/\//i.test(raw)) raw = `https://${raw}`;
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new Error('Please enter a valid website URL.');
  }
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('Only HTTP and HTTPS website URLs are supported.');
  }
  url.hash = '';
  return url;
}

function isPrivateOrBlockedHost(hostname) {
  const host = hostname.toLowerCase();
  if (!host || host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) return true;
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) {
    const parts = host.split('.').map(Number);
    if (parts[0] === 10) return true;
    if (parts[0] === 127) return true;
    if (parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] >= 224) return true;
  }
  if (host === '[::1]' || host.startsWith('fc') || host.startsWith('fd')) return true;
  return false;
}

function rootHost(hostname = '') {
  return hostname.toLowerCase().replace(/^www\./, '');
}

function sameSite(urlA, urlB) {
  try {
    const a = rootHost(new URL(urlA).hostname);
    const b = rootHost(new URL(urlB).hostname);
    return a === b || a.endsWith(`.${b}`) || b.endsWith(`.${a}`);
  } catch {
    return false;
  }
}

function normalizeFoundUrl(rawHref, baseUrl) {
  if (!rawHref) return null;
  let href = String(rawHref).trim().replace(/^['"]|['"]$/g, '');
  if (!href || href.startsWith('#')) return null;
  const lower = href.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('data:') || lower.startsWith('blob:')) return null;
  try {
    const url = new URL(href, baseUrl);
    if (!['http:', 'https:'].includes(url.protocol)) return null;
    url.hash = '';
    return url.toString();
  } catch {
    return null;
  }
}

function extractAttribute(tag, attr) {
  const re = new RegExp(`${attr}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i');
  const match = tag.match(re);
  return match ? (match[2] || match[3] || match[4] || '').trim() : '';
}

function extractTitle(html) {
  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return match ? cleanText(match[1]) : '';
}

function extractMeta(html, name) {
  const re = new RegExp(`<meta[^>]+(?:name|property)=["']${name}["'][^>]*>`, 'i');
  const tag = html.match(re)?.[0] || '';
  return tag ? extractAttribute(tag, 'content') : '';
}

function stripTrackingParams(urlString) {
  try {
    const url = new URL(urlString);
    [...url.searchParams.keys()].forEach((key) => {
      if (/^(utm_|fbclid|gclid|msclkid|mc_cid|mc_eid)/i.test(key)) url.searchParams.delete(key);
    });
    return url.toString();
  } catch {
    return urlString;
  }
}

function classifyUrl(urlString, baseUrl, extra = {}) {
  let url;
  try { url = new URL(urlString); } catch { return ['unknown']; }
  const host = rootHost(url.hostname);
  const path = `${url.pathname} ${url.search}`.toLowerCase();
  const href = urlString.toLowerCase();
  const text = String(extra.anchor || '').toLowerCase();
  const rel = String(extra.rel || '').toLowerCase();
  const classes = new Set();

  classes.add(sameSite(urlString, baseUrl) ? 'internal' : 'external');
  if (SOCIAL_HOSTS.some((domain) => host === domain || host.endsWith(`.${domain}`))) classes.add('social');
  if (SHORTENER_HOSTS.some((domain) => host === domain || host.endsWith(`.${domain}`))) classes.add('shortener');
  if (POLICY_KEYWORDS.some((keyword) => path.includes(keyword) || text.includes(keyword))) classes.add('policy');
  if (CONTACT_KEYWORDS.some((keyword) => path.includes(keyword) || text.includes(keyword))) classes.add('contact');
  if (FEED_KEYWORDS.some((keyword) => path.includes(keyword)) || rel.includes('alternate') || String(extra.type || '').includes('rss') || String(extra.type || '').includes('atom')) classes.add('feed');
  if (rel.includes('nofollow')) classes.add('nofollow');
  if (rel.includes('sponsored')) classes.add('sponsored');
  if (rel.includes('ugc')) classes.add('ugc');
  if (url.protocol === 'http:') classes.add('insecure_http');
  if (/\/wp-content\//i.test(href) || /\/wp-json\//i.test(href)) classes.add('wordpress');
  return [...classes];
}

function uniqByUrl(items) {
  const map = new Map();
  for (const item of items) {
    if (!item || !item.url) continue;
    const key = stripTrackingParams(item.url);
    if (!map.has(key)) map.set(key, { ...item, url: key });
    else {
      const existing = map.get(key);
      existing.sources = [...new Set([...(existing.sources || []), ...(item.sources || []), item.sourcePage].filter(Boolean))];
      existing.anchor = existing.anchor || item.anchor;
      existing.rel = existing.rel || item.rel;
      existing.target = existing.target || item.target;
      existing.categories = [...new Set([...(existing.categories || []), ...(item.categories || [])])];
    }
  }
  return [...map.values()];
}

function extractLinksFromHtml(html, pageUrl, baseUrl) {
  const items = [];
  const anchors = html.match(/<a\b[\s\S]*?<\/a>/gi) || [];
  for (const block of anchors) {
    const opening = block.match(/<a\b[^>]*>/i)?.[0] || '';
    const href = extractAttribute(opening, 'href');
    const normalized = normalizeFoundUrl(href, pageUrl);
    if (!normalized) continue;
    const rel = extractAttribute(opening, 'rel');
    const target = extractAttribute(opening, 'target');
    const anchor = cleanText(block).slice(0, 180);
    const item = { url: normalized, sourcePage: pageUrl, anchor, rel, target, tag: 'a' };
    item.categories = classifyUrl(item.url, baseUrl, item);
    items.push(item);
  }

  const linkTags = html.match(/<link\b[^>]*>/gi) || [];
  for (const tag of linkTags) {
    const href = extractAttribute(tag, 'href');
    const normalized = normalizeFoundUrl(href, pageUrl);
    if (!normalized) continue;
    const rel = extractAttribute(tag, 'rel');
    const type = extractAttribute(tag, 'type');
    const item = { url: normalized, sourcePage: pageUrl, anchor: rel || type || 'HTML link tag', rel, type, tag: 'link' };
    item.categories = classifyUrl(item.url, baseUrl, item);
    items.push(item);
  }

  return items;
}

function extractEmails(html) {
  const text = html.replace(/\s+/g, ' ');
  const emails = new Set();
  const mailtoMatches = [...text.matchAll(/mailto:([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})/gi)];
  for (const match of mailtoMatches) emails.add(match[1].toLowerCase());
  const normalMatches = [...text.matchAll(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi)];
  for (const match of normalMatches) emails.add(match[0].toLowerCase());
  return [...emails].sort();
}

function extractPhones(html) {
  const phones = new Set();
  const telMatches = [...html.matchAll(/tel:([+()0-9\-\s]{6,22})/gi)];
  for (const match of telMatches) phones.add(match[1].replace(/\s+/g, ' ').trim());
  const visible = cleanText(html);
  const normalMatches = [...visible.matchAll(/(?:\+?\d[\d\s().-]{7,}\d)/g)];
  for (const match of normalMatches) {
    const phone = match[0].replace(/\s+/g, ' ').trim();
    const digits = phone.replace(/\D/g, '');
    if (digits.length >= 8 && digits.length <= 16) phones.add(phone);
  }
  return [...phones].sort();
}

function extractSitemapUrls(xml, baseUrl) {
  const urls = new Set();
  const locMatches = [...xml.matchAll(/<loc>\s*([^<]+)\s*<\/loc>/gi)];
  for (const match of locMatches) {
    const normalized = normalizeFoundUrl(match[1], baseUrl);
    if (normalized) urls.add(stripTrackingParams(normalized));
  }
  return [...urls];
}

async function fetchWithTimeout(url, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort('timeout'), FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchText(url, options = {}) {
  const response = await fetchWithTimeout(url, options);
  const contentType = response.headers.get('content-type') || '';
  let text = await response.text();
  if (text.length > MAX_HTML_BYTES) text = text.slice(0, MAX_HTML_BYTES);
  return { response, text, contentType };
}

async function getRedirectChain(urlString) {
  const chain = [];
  let current = urlString;
  let finalStatus = null;
  let ok = false;

  for (let hop = 0; hop < MAX_REDIRECT_HOPS; hop++) {
    try {
      const response = await fetchWithTimeout(current, {
        method: hop === 0 ? 'HEAD' : 'GET',
        redirect: 'manual',
        headers: { 'user-agent': 'WebsiteLinkExtractor/1.0' }
      });
      finalStatus = response.status;
      const location = response.headers.get('location');
      chain.push({ url: current, status: response.status, location: location ? new URL(location, current).toString() : '' });
      if (response.status >= 300 && response.status < 400 && location) {
        current = new URL(location, current).toString();
        continue;
      }
      ok = response.status >= 200 && response.status < 400;
      return { originalUrl: urlString, finalUrl: current, finalStatus, ok, redirected: chain.length > 1 || current !== urlString, chain };
    } catch {
      try {
        const response = await fetchWithTimeout(current, {
          method: 'GET',
          redirect: 'manual',
          headers: { 'user-agent': 'WebsiteLinkExtractor/1.0' }
        });
        finalStatus = response.status;
        const location = response.headers.get('location');
        chain.push({ url: current, status: response.status, location: location ? new URL(location, current).toString() : '' });
        if (response.status >= 300 && response.status < 400 && location) {
          current = new URL(location, current).toString();
          continue;
        }
        ok = response.status >= 200 && response.status < 400;
        return { originalUrl: urlString, finalUrl: current, finalStatus, ok, redirected: chain.length > 1 || current !== urlString, chain };
      } catch {
        return { originalUrl: urlString, finalUrl: current, finalStatus: 0, ok: false, redirected: false, chain };
      }
    }
  }
  return { originalUrl: urlString, finalUrl: current, finalStatus: finalStatus || 0, ok: false, redirected: true, chain };
}

function buildRobotsUrl(baseUrl) {
  const url = new URL(baseUrl);
  return `${url.protocol}//${url.host}/robots.txt`;
}

function buildSitemapUrl(baseUrl) {
  const url = new URL(baseUrl);
  return `${url.protocol}//${url.host}/sitemap.xml`;
}

async function discoverSitemap(baseUrl) {
  const sitemapCandidates = new Set([buildSitemapUrl(baseUrl)]);
  let robotsUrl = buildRobotsUrl(baseUrl);
  let robotsFound = false;
  try {
    const { response, text } = await fetchText(robotsUrl, { headers: { 'user-agent': 'WebsiteLinkExtractor/1.0' } });
    robotsFound = response.ok;
    const lines = text.split(/\r?\n/);
    for (const line of lines) {
      const match = line.match(/^\s*sitemap:\s*(.+)$/i);
      if (match) {
        const normalized = normalizeFoundUrl(match[1].trim(), baseUrl);
        if (normalized) sitemapCandidates.add(normalized);
      }
    }
  } catch {
    robotsFound = false;
  }

  const sitemapUrls = [];
  const sitemapFiles = [];
  for (const sitemapUrl of [...sitemapCandidates].slice(0, 4)) {
    try {
      const { response, text } = await fetchText(sitemapUrl, { headers: { 'user-agent': 'WebsiteLinkExtractor/1.0' } });
      if (response.ok && /<urlset|<sitemapindex|<loc>/i.test(text)) {
        sitemapFiles.push(sitemapUrl);
        sitemapUrls.push(...extractSitemapUrls(text, baseUrl));
      }
    } catch {
      // Friendly output only. Internal network errors are not exposed to users.
    }
  }
  return { robotsUrl, robotsFound, sitemapFiles: [...new Set(sitemapFiles)], sitemapUrls: [...new Set(sitemapUrls)] };
}

async function scanWebsite(inputUrl) {
  const input = normalizeInputUrl(inputUrl);
  if (isPrivateOrBlockedHost(input.hostname)) {
    throw new Error('This URL is blocked for safety. Please scan a public website URL.');
  }

  const startedAt = new Date().toISOString();
  const entryUrl = input.toString();
  const homeRedirect = await getRedirectChain(entryUrl);
  const finalHomeUrl = homeRedirect.finalUrl || entryUrl;
  const baseUrl = finalHomeUrl;
  const base = new URL(baseUrl);

  if (isPrivateOrBlockedHost(base.hostname)) {
    throw new Error('The final URL is blocked for safety. Please scan a public website URL.');
  }

  let homeHtml = '';
  let homeStatus = homeRedirect.finalStatus || 0;
  let contentType = '';
  try {
    const fetched = await fetchText(finalHomeUrl, {
      redirect: 'follow',
      headers: { 'user-agent': 'WebsiteLinkExtractor/1.0' }
    });
    homeHtml = fetched.text;
    homeStatus = fetched.response.status;
    contentType = fetched.contentType;
  } catch {
    throw new Error('The website could not be reached. It may be offline, blocked, or protected by anti-bot rules.');
  }

  if (!/html|text\/plain|xml/i.test(contentType) && homeHtml.length < 20) {
    throw new Error('This URL does not look like a readable website page.');
  }

  const allItems = [];
  const pageSummaries = [];
  const pageEmails = new Set();
  const pagePhones = new Set();

  const title = extractTitle(homeHtml);
  const description = extractMeta(homeHtml, 'description');
  const canonical = extractAttribute((homeHtml.match(/<link\b[^>]*rel=["']canonical["'][^>]*>/i) || [''])[0], 'href');

  function addPage(url, html, status) {
    const links = extractLinksFromHtml(html, url, baseUrl);
    allItems.push(...links);
    extractEmails(html).forEach((email) => pageEmails.add(email));
    extractPhones(html).forEach((phone) => pagePhones.add(phone));
    pageSummaries.push({ url, status, linksFound: links.length });
  }

  addPage(finalHomeUrl, homeHtml, homeStatus);

  const discovery = await discoverSitemap(baseUrl);
  for (const sitemapLink of discovery.sitemapUrls.slice(0, 80)) {
    const item = { url: sitemapLink, sourcePage: discovery.sitemapFiles[0] || buildSitemapUrl(baseUrl), anchor: 'Sitemap URL', rel: '', target: '', tag: 'sitemap' };
    item.categories = classifyUrl(item.url, baseUrl, item);
    item.categories.push('sitemap');
    allItems.push(item);
  }

  const firstPass = uniqByUrl(allItems);
  const crawlTargets = firstPass
    .filter((item) => item.categories.includes('internal'))
    .filter((item) => !item.categories.includes('feed'))
    .map((item) => item.url)
    .filter((url) => url !== finalHomeUrl)
    .slice(0, MAX_INTERNAL_PAGES - 1);

  for (const targetUrl of crawlTargets) {
    try {
      if (!sameSite(targetUrl, baseUrl)) continue;
      const { response, text, contentType: pageType } = await fetchText(targetUrl, {
        redirect: 'follow',
        headers: { 'user-agent': 'WebsiteLinkExtractor/1.0' }
      });
      if (response.ok && /html|text\/plain/i.test(pageType)) addPage(targetUrl, text, response.status);
    } catch {
      // Keep scanning other pages. Do not expose noisy technical errors.
    }
  }

  const uniqueItems = uniqByUrl(allItems).map((item) => ({
    ...item,
    categories: [...new Set(classifyUrl(item.url, baseUrl, item).concat(item.categories || []))]
  }));

  const statusTargets = uniqueItems.slice(0, MAX_STATUS_CHECKS);
  const statusMap = new Map();
  for (const item of statusTargets) {
    const status = await getRedirectChain(item.url);
    statusMap.set(item.url, status);
  }

  const details = uniqueItems.map((item) => {
    const status = statusMap.get(item.url);
    const categories = new Set(item.categories || []);
    if (status) {
      if (!status.ok) categories.add('broken');
      if (status.redirected || (status.chain || []).some((hop) => hop.status >= 300 && hop.status < 400)) categories.add('redirect');
    }
    return {
      url: item.url,
      finalUrl: status?.finalUrl || item.url,
      status: status?.finalStatus ?? null,
      ok: status?.ok ?? null,
      redirectChain: status?.chain || [],
      categories: [...categories].sort(),
      anchor: item.anchor || '',
      rel: item.rel || '',
      target: item.target || '',
      sourcePage: item.sourcePage || '',
      tag: item.tag || 'a'
    };
  });

  const byCategory = (category) => details
    .filter((item) => item.categories.includes(category))
    .map((item) => item.url);

  const socialProfiles = details
    .filter((item) => item.categories.includes('social'))
    .map((item) => ({ url: item.url, platform: detectSocialPlatform(item.url) }));

  const redirectLinks = details
    .filter((item) => item.categories.includes('redirect'))
    .map((item) => ({
      url: item.url,
      finalUrl: item.finalUrl,
      status: item.status,
      chain: item.redirectChain.map((hop) => `${hop.url} -> ${hop.status}${hop.location ? ` -> ${hop.location}` : ''}`)
    }));

  const brokenLinks = details
    .filter((item) => item.categories.includes('broken'))
    .map((item) => ({ url: item.url, status: item.status, sourcePage: item.sourcePage }));

  const warningMessages = [];
  if (brokenLinks.length) warningMessages.push('Broken links were found. Review these links before publishing or sharing the website.');
  if (redirectLinks.length) warningMessages.push('Redirect links were found. Check final destinations before trusting them.');
  if (byCategory('shortener').length) warningMessages.push('Shortened links were found. They can hide the real destination.');
  if (byCategory('insecure_http').length) warningMessages.push('HTTP links were found. HTTPS is safer and preferred.');
  if (!description) warningMessages.push('Meta description was not detected on the homepage.');
  if (!title) warningMessages.push('Page title was not detected on the homepage.');

  const directLinks = {
    allLinks: details.map((item) => item.url),
    internalLinks: byCategory('internal'),
    externalLinks: byCategory('external'),
    redirectLinks,
    brokenLinks,
    feedLinks: byCategory('feed'),
    socialMediaLinks: socialProfiles,
    emailAddresses: [...pageEmails],
    phoneNumbers: [...pagePhones],
    contactLinks: byCategory('contact'),
    policyLinks: byCategory('policy'),
    sitemapLinks: discovery.sitemapUrls,
    insecureHttpLinks: byCategory('insecure_http'),
    shortenedLinks: byCategory('shortener')
  };

  return {
    app: 'Website Link Extractor',
    scannedAt: startedAt,
    inputUrl: entryUrl,
    finalUrl: finalHomeUrl,
    homepageStatus: homeStatus,
    pageTitle: title,
    metaDescription: description,
    canonicalUrl: canonical ? normalizeFoundUrl(canonical, finalHomeUrl) : '',
    robots: { url: discovery.robotsUrl, found: discovery.robotsFound },
    sitemapFiles: discovery.sitemapFiles,
    crawlLimitNotice: `This free scan checks the homepage, sitemap URLs, and up to ${MAX_INTERNAL_PAGES} internal pages to keep the tool fast on Cloudflare Workers.`,
    backlinkNotice: 'Backlink data is not included in the free scanner. Real backlink data needs a backlink index API such as Ahrefs, Moz, Semrush, or Google Search Console.',
    summary: {
      totalLinks: directLinks.allLinks.length,
      internalLinks: directLinks.internalLinks.length,
      externalLinks: directLinks.externalLinks.length,
      redirectLinks: directLinks.redirectLinks.length,
      brokenLinks: directLinks.brokenLinks.length,
      feedLinks: directLinks.feedLinks.length,
      socialLinks: directLinks.socialMediaLinks.length,
      emails: directLinks.emailAddresses.length,
      phones: directLinks.phoneNumbers.length,
      contactLinks: directLinks.contactLinks.length,
      policyLinks: directLinks.policyLinks.length,
      sitemapLinks: directLinks.sitemapLinks.length
    },
    directLinks,
    details,
    pagesScanned: pageSummaries,
    warnings: warningMessages,
    verdict: buildVerdict(warningMessages, directLinks)
  };
}

function detectSocialPlatform(urlString) {
  try {
    const host = rootHost(new URL(urlString).hostname);
    if (host.includes('facebook') || host === 'fb.com') return 'Facebook';
    if (host.includes('instagram')) return 'Instagram';
    if (host.includes('linkedin') || host === 'lnkd.in') return 'LinkedIn';
    if (host.includes('youtube') || host === 'youtu.be') return 'YouTube';
    if (host.includes('tiktok')) return 'TikTok';
    if (host === 'x.com' || host.includes('twitter')) return 'X / Twitter';
    if (host.includes('pinterest')) return 'Pinterest';
    if (host.includes('telegram') || host === 't.me') return 'Telegram';
    if (host.includes('whatsapp') || host === 'wa.me') return 'WhatsApp';
    if (host.includes('reddit')) return 'Reddit';
    if (host.includes('medium')) return 'Medium';
    if (host.includes('github')) return 'GitHub';
    return host;
  } catch {
    return 'Social';
  }
}

function buildVerdict(warnings, directLinks) {
  if (directLinks.brokenLinks.length > 10 || directLinks.shortenedLinks.length > 5) {
    return 'Needs urgent review';
  }
  if (warnings.length || directLinks.redirectLinks.length) return 'Needs review';
  return 'Looks clean';
}


async function getScanTargetFromRequest(request, url) {
  if (request.method === 'GET') return url.searchParams.get('url') || '';
  if (request.method === 'POST') {
    const body = await request.json().catch(() => ({}));
    return body.url || body.website || body.targetUrl || '';
  }
  return '';
}

async function handleTranslate(request) {
  const body = await request.json().catch(() => ({}));
  const text = String(body.text || '').slice(0, 3500);
  const target = String(body.target || 'bn').toLowerCase().replace(/[^a-z-]/g, '').slice(0, 10) || 'bn';
  if (!text) return jsonResponse({ translatedText: '', provider: 'none' });

  const translateUrl = `https://translate.google.com/?sl=auto&tl=${encodeURIComponent(target)}&text=${encodeURIComponent(text)}&op=translate`;
  return jsonResponse({
    translatedText: '',
    provider: 'google-translate-link',
    translateUrl,
    note: 'Open the translate URL to translate the report. This avoids API keys and keeps the free Cloudflare setup simple.'
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'access-control-allow-origin': '*',
          'access-control-allow-methods': 'GET,POST,OPTIONS',
          'access-control-allow-headers': 'content-type'
        }
      });
    }

    if (url.pathname === '/api/health') {
      return jsonResponse({ ok: true, app: 'Website Link Extractor', version: '2.0-fixed-api' });
    }

    if (url.pathname === '/api/scan' || url.pathname === '/api/scan/') {
      try {
        const targetUrl = await getScanTargetFromRequest(request, url);
        const result = await scanWebsite(targetUrl);
        return jsonResponse(result);
      } catch (error) {
        return jsonResponse({
          error: true,
          message: error?.message || 'The scan could not be completed. Please try another public website URL.'
        }, 400);
      }
    }

    if (url.pathname === '/api/translate' && request.method === 'POST') {
      return handleTranslate(request);
    }

    if (url.pathname.startsWith('/api/')) {
      return jsonResponse({
        error: true,
        message: 'API route not found. Please redeploy the fixed Cloudflare Workers project.'
      }, 404);
    }

    if (env.ASSETS) return env.ASSETS.fetch(request);
    return new Response('Website Link Extractor is running.', { headers: { 'content-type': 'text/plain' } });
  }
};
