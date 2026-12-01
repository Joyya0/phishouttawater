// Rule-based phishing checks (moved here from the Phase II backend/analyzer.js).
// Link checking is done by the Link Check Service; checkLinkLocally is only the
// fallback used when that service cannot be reached.
const blocklist = require('./suspiciousLinks.json');

const URGENT = [
  'act now', 'urgent', 'immediately', 'within 24 hours', 'account suspended',
  'account will be closed', 'final notice', 'verify your account', 'limited time', 'action required',
];
const PERSONAL = [
  'password', 'social security', 'ssn', 'credit card', 'card number', 'cvv',
  'bank account', 'routing number', 'pin number', 'date of birth', 'login credentials',
];
const URL_RE = /\bhttps?:\/\/[^\s<>"')]+/gi;
const LINK_POINTS = 3;

function findKeywords(text, list, type, explanation, points) {
  const lower = text.toLowerCase();
  return list.filter((k) => lower.includes(k)).map((k) => ({ type, match: k, explanation, points }));
}

function extractUrls(text) {
  return [...new Set(text.match(URL_RE) || [])];
}

function checkLinkLocally(url) {
  let host;
  try { host = new URL(url).hostname.toLowerCase(); } catch { return { url, suspicious: false, source: 'local-fallback', reason: 'Could not parse URL' }; }
  const result = (suspicious, reason) => ({ url, suspicious, source: 'local-fallback', reason });
  if (blocklist.domains.some((d) => host === d || host.endsWith('.' + d))) return result(true, `Domain ${host} is on the suspicious-link blocklist`);
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return result(true, 'Link uses a raw IP address instead of a domain name');
  if (blocklist.suspiciousTlds.some((t) => host.endsWith(t))) return result(true, `Link uses a high-abuse top-level domain (${host.slice(host.lastIndexOf('.'))})`);
  if (blocklist.keywords.some((k) => url.toLowerCase().includes(k))) return result(true, 'URL contains a phrase commonly used in phishing links');
  return result(false, 'No known red flags');
}

// links: [{ url, suspicious, source, reason }] already checked by the caller
function score(text, links) {
  const urgent = findKeywords(text, URGENT, 'urgent_language', 'Urgent wording is used to pressure you into acting without thinking.', 1);
  const personal = findKeywords(text, PERSONAL, 'personal_info_request', 'Legitimate companies rarely ask for this by email.', 2);
  const linkIndicators = links.filter((l) => l.suspicious).map((l) => ({
    type: 'suspicious_link', match: l.url, explanation: l.reason, points: LINK_POINTS,
  }));

  const all = [...urgent, ...personal, ...linkIndicators];
  const total = all.reduce((s, i) => s + i.points, 0);
  const riskLevel = total >= 6 ? 'High' : total >= 3 ? 'Medium' : 'Low';

  const summaries = {
    Low: 'No strong phishing signs were found, but stay cautious with unexpected emails.',
    Medium: 'Some phishing signs were found. Be careful before clicking links or replying.',
    High: 'Many phishing signs were found. This email is very likely a phishing attempt.',
  };
  const recommendations = riskLevel === 'Low'
    ? ['Still verify the sender if the email was unexpected.']
    : ['Do not click any links or open attachments.', 'Do not reply with passwords or personal information.', 'Contact the company directly using a website or phone number you already trust.', 'Report the email as phishing and delete it.'];

  return {
    riskLevel,
    score: total,
    summary: summaries[riskLevel],
    recommendations,
    indicators: all.map(({ points, ...rest }) => ({
      ...rest,
      description: `${rest.type === 'suspicious_link' ? 'Suspicious link' : 'Found'} "${rest.match}": ${rest.explanation}`,
    })),
    links,
  };
}

module.exports = { extractUrls, checkLinkLocally, score };
