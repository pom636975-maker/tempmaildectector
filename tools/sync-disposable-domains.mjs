import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://pmdsfzvxshbqavmghelz.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

const sources = [
  'https://disposable.github.io/disposable-email-domains/domains_mx.txt',
  'https://disposable.github.io/disposable-email-domains/domains_strict.txt',
  'https://raw.githubusercontent.com/disposable-email-domains/disposable-email-domains/main/disposable_email_blocklist.conf',
];

const hotfixDomains = [
  'bncinema.com',
  'temp-mail.io',
  'tempmailo.com',
  'snapmail.in',
  'mail.tm',
  'internxt.com',
];

if (!SUPABASE_SERVICE_ROLE_KEY) {
  console.error('SUPABASE_SERVICE_ROLE_KEY is required.');
  process.exit(1);
}

function normalizeDomain(value) {
  return String(value)
    .trim()
    .toLowerCase()
    .replace(/^@/, '')
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split(/[/?#\s]/)[0];
}

function isValidDomain(domain) {
  return /^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$/.test(domain) && !domain.includes('..');
}

async function fetchDomains(url) {
  const response = await fetch(url, { headers: { 'User-Agent': 'stravotech-disposable-domain-sync' } });
  if (!response.ok) throw new Error(`Failed to fetch ${url}: ${response.status}`);
  const text = await response.text();
  return text
    .split(/\r?\n/)
    .map((line) => line.replace(/#.*$/, ''))
    .map(normalizeDomain)
    .filter(isValidDomain);
}

function chunk(rows, size) {
  const chunks = [];
  for (let index = 0; index < rows.length; index += size) chunks.push(rows.slice(index, index + size));
  return chunks;
}

const fetched = await Promise.all(sources.map(fetchDomains));
const domains = [...new Set([...fetched.flat(), ...hotfixDomains.map(normalizeDomain)].filter(isValidDomain))].sort();

const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const { data: existingRows, error: existingError } = await admin.from('disposable_domains').select('domain');
if (existingError) throw new Error(existingError.message);

const existing = new Set((existingRows || []).map((row) => normalizeDomain(row.domain)));
const newDomains = domains.filter((domain) => !existing.has(domain));
const rows = newDomains.map((domain) => ({
  id: `disp_${crypto.randomBytes(8).toString('hex')}`,
  domain,
}));

let inserted = 0;
for (const batch of chunk(rows, 500)) {
  const { error } = await admin.from('disposable_domains').insert(batch);
  if (error) throw new Error(error.message);
  inserted += batch.length;
}

console.log(JSON.stringify({
  sources: sources.length,
  fetched: domains.length,
  already_present: domains.length - newDomains.length,
  inserted,
}, null, 2));
