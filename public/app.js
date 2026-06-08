const form = document.getElementById('scanForm');
const urlInput = document.getElementById('urlInput');
const scanButton = document.getElementById('scanButton');
const statusBox = document.getElementById('statusBox');
const results = document.getElementById('results');
const summaryGrid = document.getElementById('summaryGrid');
const reportTitle = document.getElementById('reportTitle');
const reportMeta = document.getElementById('reportMeta');
const warningBox = document.getElementById('warningBox');
const tabs = document.getElementById('tabs');
const linkPanel = document.getElementById('linkPanel');
const filterInput = document.getElementById('filterInput');
const copyReportBtn = document.getElementById('copyReportBtn');
const downloadCsvBtn = document.getElementById('downloadCsvBtn');
const downloadJsonBtn = document.getElementById('downloadJsonBtn');
const copyVisibleBtn = document.getElementById('copyVisibleBtn');
const translateBtn = document.getElementById('translateBtn');
const languageSelect = document.getElementById('languageSelect');
const customLang = document.getElementById('customLang');

let scanData = null;
let activeCategory = 'allLinks';

const categoryLabels = {
  allLinks: 'All Links',
  internalLinks: 'Internal Links',
  externalLinks: 'External Links',
  redirectLinks: 'Redirect Links',
  brokenLinks: 'Broken Links',
  feedLinks: 'Feed Links',
  socialMediaLinks: 'Social Media Links',
  emailAddresses: 'Email Addresses',
  phoneNumbers: 'Phone Numbers',
  contactLinks: 'Contact Links',
  policyLinks: 'Policy Links',
  sitemapLinks: 'Sitemap Links',
  insecureHttpLinks: 'HTTP Links',
  shortenedLinks: 'Shortened Links'
};

const categoryDescriptions = {
  allLinks: 'Every direct URL detected from the scan. Copy these links and use them anywhere.',
  internalLinks: 'Links that point inside the scanned website or its subdomains.',
  externalLinks: 'Links that point to other websites.',
  redirectLinks: 'Links that redirect to another destination. Check the final URL before trusting them.',
  brokenLinks: 'Links that returned an error, timeout, or unreachable status during the scan.',
  feedLinks: 'RSS, Atom, XML, or feed-style links detected from the site.',
  socialMediaLinks: 'Social profile links detected from the website.',
  emailAddresses: 'Email addresses found directly on the page source or mailto links.',
  phoneNumbers: 'Phone numbers found directly on the page source or tel links.',
  contactLinks: 'Contact, about, support, location, or company information links.',
  policyLinks: 'Privacy, terms, refund, cookie, disclaimer, and legal policy links.',
  sitemapLinks: 'URLs discovered from sitemap files.',
  insecureHttpLinks: 'HTTP links. HTTPS is safer and preferred.',
  shortenedLinks: 'Shortened links that may hide the final destination.'
};

function showStatus(message, type = '') {
  statusBox.className = `status ${type}`.trim();
  statusBox.textContent = message;
  statusBox.classList.remove('hidden');
}

function hideStatus() {
  statusBox.classList.add('hidden');
}

function safeText(value) {
  return String(value ?? '').replace(/[&<>'"]/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
  }[char]));
}

function linkValue(item) {
  if (!item) return '';
  if (typeof item === 'string') return item;
  if (item.url) return item.url;
  if (item.finalUrl) return item.finalUrl;
  return String(item);
}

function normalizeItems(items = []) {
  return items.map(item => {
    if (typeof item === 'string') return { url: item };
    return item;
  });
}

function categoryItems(category) {
  if (!scanData?.directLinks) return [];
  return normalizeItems(scanData.directLinks[category] || []);
}

function filteredItems() {
  const q = filterInput.value.trim().toLowerCase();
  const items = categoryItems(activeCategory);
  if (!q) return items;
  return items.filter(item => JSON.stringify(item).toLowerCase().includes(q));
}

function copyText(text) {
  navigator.clipboard.writeText(text).then(() => {
    showStatus('Copied successfully.', 'success');
    setTimeout(hideStatus, 1800);
  }).catch(() => {
    showStatus('Copy failed. Select the text manually and copy it.', 'error');
  });
}


async function readApiJson(response) {
  const contentType = response.headers.get('content-type') || '';
  const text = await response.text();
  if (!contentType.toLowerCase().includes('application/json')) {
    throw new Error('The scanner API is not connected correctly. Please redeploy the fixed Cloudflare Workers project, not a static Pages upload.');
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('The scanner response was not readable. Please try again or redeploy the fixed version.');
  }
}

function downloadFile(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function buildReportText() {
  if (!scanData) return '';
  const lines = [];
  lines.push('Website Link Extractor Report');
  lines.push('Scanned Website: ' + scanData.finalUrl);
  lines.push('Scan Date: ' + scanData.scannedAt);
  lines.push('Verdict: ' + scanData.verdict);
  lines.push('Page Title: ' + (scanData.pageTitle || 'Not detected'));
  lines.push('Meta Description: ' + (scanData.metaDescription || 'Not detected'));
  lines.push('Canonical URL: ' + (scanData.canonicalUrl || 'Not detected'));
  lines.push('Backlink Notice: ' + scanData.backlinkNotice);
  lines.push('Crawl Notice: ' + scanData.crawlLimitNotice);
  lines.push('');
  lines.push('Summary');
  for (const [key, value] of Object.entries(scanData.summary || {})) {
    lines.push(`${key}: ${value}`);
  }
  lines.push('');
  for (const key of Object.keys(categoryLabels)) {
    const items = categoryItems(key);
    lines.push(categoryLabels[key]);
    if (!items.length) {
      lines.push('No data detected.');
    } else {
      for (const item of items) {
        if (key === 'redirectLinks') {
          lines.push(`Original: ${item.url}`);
          lines.push(`Final: ${item.finalUrl || ''}`);
          if (item.chain?.length) lines.push(`Chain: ${item.chain.join(' | ')}`);
        } else if (key === 'brokenLinks') {
          lines.push(`${item.url} | Status: ${item.status ?? 'Unknown'} | Source: ${item.sourcePage || ''}`);
        } else if (key === 'socialMediaLinks') {
          lines.push(`${item.platform || 'Social'}: ${item.url}`);
        } else {
          lines.push(linkValue(item));
        }
      }
    }
    lines.push('');
  }
  return lines.join('\n');
}

function renderSummary() {
  const data = scanData.summary || {};
  const cards = [
    ['totalLinks', 'Total Links'],
    ['internalLinks', 'Internal Links'],
    ['externalLinks', 'External Links'],
    ['redirectLinks', 'Redirect Links'],
    ['brokenLinks', 'Broken Links'],
    ['feedLinks', 'Feed Links'],
    ['socialLinks', 'Social Links'],
    ['emails', 'Emails'],
    ['phones', 'Phones'],
    ['contactLinks', 'Contact Links'],
    ['policyLinks', 'Policy Links'],
    ['sitemapLinks', 'Sitemap Links']
  ];

  summaryGrid.innerHTML = cards.map(([key, label]) => `
    <div class="summary-card">
      <strong>${safeText(data[key] ?? 0)}</strong>
      <span>${safeText(label)}</span>
    </div>
  `).join('');
}

function renderWarnings() {
  const warnings = scanData.warnings || [];
  if (!warnings.length) {
    warningBox.classList.add('hidden');
    return;
  }
  warningBox.innerHTML = `<h3>Review Notes</h3>${warnings.map(w => `<p>${safeText(w)}</p>`).join('')}`;
  warningBox.classList.remove('hidden');
}

function renderTabs() {
  tabs.innerHTML = Object.entries(categoryLabels).map(([key, label]) => {
    const items = categoryItems(key);
    return `<button type="button" class="tab ${activeCategory === key ? 'active' : ''}" data-category="${key}">${safeText(label)} · ${items.length}</button>`;
  }).join('');

  tabs.querySelectorAll('.tab').forEach(btn => {
    btn.addEventListener('click', () => {
      activeCategory = btn.dataset.category;
      filterInput.value = '';
      renderTabs();
      renderPanel();
    });
  });
}

function renderItem(item) {
  const url = linkValue(item);
  let meta = [];
  if (item.platform) meta.push(item.platform);
  if (item.status !== undefined && item.status !== null) meta.push(`Status: ${item.status || 'Unknown'}`);
  if (item.finalUrl && item.finalUrl !== item.url) meta.push(`Final: ${item.finalUrl}`);
  if (item.sourcePage) meta.push(`Source: ${item.sourcePage}`);

  const pillClass = item.status === 0 || (item.status && item.status >= 400) ? 'bad' : (item.finalUrl && item.finalUrl !== item.url ? 'warn' : '');
  return `
    <div class="link-row" data-search="${safeText(JSON.stringify(item).toLowerCase())}">
      <div>
        ${url.startsWith('http') ? `<a class="link-url" href="${safeText(url)}" target="_blank" rel="noopener noreferrer">${safeText(url)}</a>` : `<span class="link-url">${safeText(url)}</span>`}
        ${meta.length ? `<div class="link-meta">${meta.map(m => `<span class="pill ${pillClass}">${safeText(m)}</span>`).join('')}</div>` : ''}
      </div>
      <button class="copy-link" type="button" data-copy="${safeText(url)}">Copy</button>
    </div>
  `;
}

function renderPanel() {
  const items = filteredItems();
  const label = categoryLabels[activeCategory] || 'Links';
  const description = categoryDescriptions[activeCategory] || '';

  linkPanel.innerHTML = `
    <div class="panel-head">
      <div>
        <h3>${safeText(label)}</h3>
        <p>${safeText(description)}</p>
      </div>
      <button class="copy-section" type="button">Copy This Section</button>
    </div>
    <div class="link-list">
      ${items.length ? items.map(renderItem).join('') : '<div class="empty">No direct data detected in this section.</div>'}
    </div>
  `;

  linkPanel.querySelector('.copy-section').addEventListener('click', () => {
    copyText(items.map(linkValue).filter(Boolean).join('\n'));
  });

  linkPanel.querySelectorAll('.copy-link').forEach(btn => {
    btn.addEventListener('click', () => copyText(btn.dataset.copy));
  });
}

function renderResults() {
  results.classList.remove('hidden');
  reportTitle.textContent = scanData.finalUrl || 'Results';
  reportMeta.textContent = `${scanData.verdict}. ${scanData.crawlLimitNotice}`;
  renderSummary();
  renderWarnings();
  renderTabs();
  renderPanel();
}

function buildCsv() {
  if (!scanData) return '';
  const rows = [['Category', 'URL', 'Final URL', 'Status', 'Extra']];
  for (const key of Object.keys(categoryLabels)) {
    for (const item of categoryItems(key)) {
      rows.push([
        categoryLabels[key],
        linkValue(item),
        item.finalUrl || '',
        item.status ?? '',
        item.platform || item.sourcePage || ''
      ]);
    }
  }
  return rows.map(row => row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(',')).join('\n');
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const targetUrl = urlInput.value.trim();
  if (!targetUrl) return;

  scanButton.disabled = true;
  results.classList.add('hidden');
  showStatus('Scanning website. The report will show direct copy-ready links by category.');

  try {
    const response = await fetch('/api/scan', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'accept': 'application/json'
      },
      cache: 'no-store',
      body: JSON.stringify({ url: targetUrl })
    });
    const data = await readApiJson(response);
    if (!response.ok || data.error) throw new Error(data.message || 'The scan could not be completed.');
    scanData = data;
    activeCategory = 'allLinks';
    filterInput.value = '';
    showStatus('Scan completed successfully.', 'success');
    renderResults();
    setTimeout(hideStatus, 1800);
  } catch (error) {
    scanData = null;
    results.classList.add('hidden');
    showStatus(error.message || 'The scan could not be completed. Please try another public website URL.', 'error');
  } finally {
    scanButton.disabled = false;
  }
});

filterInput.addEventListener('input', renderPanel);

copyReportBtn.addEventListener('click', () => copyText(buildReportText()));
copyVisibleBtn.addEventListener('click', () => copyText(filteredItems().map(linkValue).filter(Boolean).join('\n')));

downloadCsvBtn.addEventListener('click', () => {
  if (!scanData) return;
  downloadFile('website-link-report.csv', buildCsv(), 'text/csv;charset=utf-8');
});

downloadJsonBtn.addEventListener('click', () => {
  if (!scanData) return;
  downloadFile('website-link-report.json', JSON.stringify(scanData, null, 2), 'application/json;charset=utf-8');
});

translateBtn.addEventListener('click', async () => {
  if (!scanData) {
    showStatus('Run a scan first, then translate the report.', 'error');
    return;
  }
  const target = (customLang.value.trim() || languageSelect.value || 'bn').replace(/[^a-zA-Z-]/g, '');
  const report = buildReportText().slice(0, 4800);
  try {
    const response = await fetch('/api/translate', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'accept': 'application/json' },
      cache: 'no-store',
      body: JSON.stringify({ target, text: report })
    });
    const data = await readApiJson(response);
    if (data.translateUrl) {
      window.open(data.translateUrl, '_blank', 'noopener,noreferrer');
      showStatus('Translation page opened in a new tab.', 'success');
      setTimeout(hideStatus, 1800);
    } else {
      showStatus('Translation link could not be created. Copy the report and translate manually.', 'error');
    }
  } catch {
    const translateUrl = `https://translate.google.com/?sl=auto&tl=${encodeURIComponent(target)}&text=${encodeURIComponent(report)}&op=translate`;
    window.open(translateUrl, '_blank', 'noopener,noreferrer');
  }
});
