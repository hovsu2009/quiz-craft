/**
 * Nightly cleanup for Quiz Craft community-share cards.
 *
 * Runs from GitHub Actions at 00:00 Asia/Ho_Chi_Minh (17:00 UTC).
 * It checks only rows with drive_file_id and removes only confirmed-dead Drive links.
 * Network errors, rate limits, HTML interstitials and server errors are kept for retry.
 */
const SUPABASE_URL = String(process.env.QC_SUPABASE_URL || '').replace(/\/$/, '');
const SUPABASE_KEY = String(process.env.QC_SUPABASE_KEY || '');
const TABLE = 'qc_shared_catalog';
const PAGE_SIZE = 500;
const CHECK_CONCURRENCY = 5;
const DRIVE_CHECK_TIMEOUT_MS = 18000;

if (!SUPABASE_URL || !SUPABASE_KEY) {
  throw new Error('Missing QC_SUPABASE_URL or QC_SUPABASE_KEY environment variables.');
}

const headers = {
  apikey: SUPABASE_KEY,
  Authorization: `Bearer ${SUPABASE_KEY}`,
  'Content-Type': 'application/json'
};

async function supabaseRequest(method, query, payload) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${TABLE}${query}`, {
    method,
    headers: {
      ...headers,
      ...(method === 'PATCH' ? { Prefer: 'return=minimal' } : {})
    },
    body: payload ? JSON.stringify(payload) : undefined
  });
  const body = await response.text();
  if (!response.ok) {
    throw new Error(`Supabase ${method} ${response.status}: ${body.slice(0, 400)}`);
  }
  return body ? JSON.parse(body) : null;
}

async function loadDriveBackedCards() {
  const rows = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const query = new URLSearchParams({
      select: 'file_id,drive_file_id',
      drive_file_id: 'not.is.null',
      order: 'created_at.asc'
    });
    const response = await fetch(`${SUPABASE_URL}/rest/v1/${TABLE}?${query}`, {
      headers: {
        ...headers,
        'Range-Unit': 'items',
        Range: `${offset}-${offset + PAGE_SIZE - 1}`
      }
    });
    const body = await response.text();
    if (!response.ok) {
      throw new Error(`Supabase list ${response.status}: ${body.slice(0, 400)}`);
    }
    const page = body ? JSON.parse(body) : [];
    if (!Array.isArray(page)) throw new Error('Supabase returned an invalid catalog page.');
    rows.push(...page);
    if (page.length < PAGE_SIZE) break;
  }
  return rows.filter((row) =>
    String(row.file_id || '').startsWith('QCQR_') && String(row.drive_file_id || '').trim()
  );
}

async function readPrefix(response, maxBytes = 4096) {
  if (!response.body) return '';
  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (total < maxBytes) {
      const { value, done } = await reader.read();
      if (done) break;
      if (value?.length) {
        const part = value.subarray(0, Math.max(0, maxBytes - total));
        chunks.push(Buffer.from(part));
        total += part.length;
      }
      if (total >= maxBytes) {
        await reader.cancel().catch(() => {});
        break;
      }
    }
  } finally {
    try { reader.releaseLock(); } catch (_) {}
  }
  return Buffer.concat(chunks).toString('utf8');
}

async function inspectDriveFile(driveFileId) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), DRIVE_CHECK_TIMEOUT_MS);
  try {
    const url = new URL('https://drive.google.com/uc');
    url.searchParams.set('export', 'download');
    url.searchParams.set('id', driveFileId);
    const response = await fetch(url, {
      method: 'GET',
      headers: { Range: 'bytes=0-4095' },
      redirect: 'follow',
      signal: controller.signal
    });

    if ([401, 404, 410].includes(response.status)) {
      return { state: 'inactive', reason: `HTTP ${response.status}` };
    }
    if (response.status === 429 || response.status >= 500) {
      return { state: 'unknown', reason: `HTTP ${response.status}` };
    }

    const contentType = String(response.headers.get('content-type') || '').toLowerCase();
    const prefix = (await readPrefix(response)).replace(/^\uFEFF/, '').trimStart();
    const quotaOrRateLimit = /quotaExceeded|downloadQuotaExceeded|userRateLimitExceeded|dailyLimitExceeded|too many users|rate limit/i.test(prefix);
    const definitiveMissing = /file (?:you requested )?(?:does not exist|not found)|requested URL was not found|you need access|access denied|sign in to continue|could not find the requested file|insufficientFilePermissions|fileNotFound|permission denied/i.test(prefix);

    // Drive also uses HTTP 403 for temporary download quotas. Treat it as dead
    // only when the response body explicitly describes a missing/private file.
    if (response.status === 403) {
      if (definitiveMissing && !quotaOrRateLimit) {
        return { state: 'inactive', reason: 'Drive explicitly denied public access to this file' };
      }
      return { state: 'unknown', reason: quotaOrRateLimit ? 'Drive download quota/rate limit; keep and retry' : 'Ambiguous HTTP 403; keep and retry' };
    }
    if (!response.ok) {
      return { state: 'unknown', reason: `HTTP ${response.status}` };
    }

    if (prefix.startsWith('<') || contentType.includes('text/html')) {
      return definitiveMissing && !quotaOrRateLimit
        ? { state: 'inactive', reason: 'Drive says the file is missing or not public' }
        : { state: 'unknown', reason: 'Drive returned an HTML interstitial; keep and retry' };
    }

    // The package is JSON and the requested byte range was readable.
    if (prefix.startsWith('{') || prefix.startsWith('[')) {
      return { state: 'active', reason: 'public JSON range is readable' };
    }
    return { state: 'unknown', reason: 'unrecognized response; keep and retry' };
  } catch (error) {
    if (error?.name === 'AbortError') return { state: 'unknown', reason: 'Drive check timed out' };
    return { state: 'unknown', reason: error?.message || 'network error' };
  } finally {
    clearTimeout(timer);
  }
}

async function runPool(items, limit, worker) {
  let cursor = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (true) {
      const index = cursor++;
      if (index >= items.length) return;
      await worker(items[index]);
    }
  });
  await Promise.all(workers);
}

const cards = await loadDriveBackedCards();
console.log(`Loaded ${cards.length} Drive-backed community-share cards.`);

const summary = { active: 0, inactive: 0, unknown: 0, removed: 0 };
await runPool(cards, CHECK_CONCURRENCY, async (card) => {
  const catalogKey = String(card.file_id);
  const driveFileId = String(card.drive_file_id);
  const check = await inspectDriveFile(driveFileId);
  summary[check.state]++;
  console.log(`${check.state.toUpperCase()} ${catalogKey} -> ${driveFileId}: ${check.reason}`);

  if (check.state === 'active') {
    const query = '?file_id=eq.' + encodeURIComponent(catalogKey);
    await supabaseRequest('PATCH', query, { last_checked_at: new Date().toISOString() });
  } else if (check.state === 'inactive') {
    const query = '?file_id=eq.' + encodeURIComponent(catalogKey);
    await supabaseRequest('DELETE', query);
    summary.removed++;
    console.log(`REMOVED catalog card ${catalogKey}; the cleanup does not delete or modify the author's Drive file.`);
  }
});

console.log('Nightly community-share cleanup summary:', JSON.stringify(summary));
