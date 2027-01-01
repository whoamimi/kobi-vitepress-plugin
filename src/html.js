const MASCOT = '<svg class="kobi-mascot" viewBox="0 -.5 100 100" aria-hidden="true"><g fill="none" stroke="#081028" stroke-width="8"><circle cx="50" cy="26" r="21"/><circle cx="74.7" cy="44" r="21"/><circle cx="65.3" cy="73" r="21"/><circle cx="34.7" cy="73" r="21"/><circle cx="25.3" cy="44" r="21"/></g><g fill="#F2F6FF"><circle cx="50" cy="26" r="21"/><circle cx="74.7" cy="44" r="21"/><circle cx="65.3" cy="73" r="21"/><circle cx="34.7" cy="73" r="21"/><circle cx="25.3" cy="44" r="21"/><circle cx="50" cy="52" r="26"/></g><path d="M41 46Q38 52 41 58M59 46Q62 52 59 58" fill="none" stroke="#081028" stroke-width="4" stroke-linecap="round"/></svg>';
// The avatar of the pill, as in Kobi's badges. The flower is in the middle of the picture.
const MARK = '<svg class="kobi-mark" viewBox="-50 -50 100 100" aria-hidden="true"><linearGradient id="kobi-mark" x2="0" y2="1"><stop stop-color="#1A85F9"/><stop offset=".4" stop-color="#0552F8"/><stop offset="1" stop-color="#013DEC"/></linearGradient><g class="kobi-light"><path fill="url(#kobi-mark)" d="M-23.2-28.7A23.6 23.6 0 0 1 23.2-28.7 23.6 23.6 0 0 1 37.9 15.3 23.6 23.6 0 0 1 0 41.7 23.6 23.6 0 0 1-37.9 15.3 23.6 23.6 0 0 1-23.2-28.7Z"/><g stroke="#fff"><g fill="none" stroke-width="7" stroke-linecap="round"><path d="M-14-7.5Q-4 2.4-14 12.3"/><path d="M14-7.5Q4 2.4 14 12.3"/></g></g></g><g class="kobi-dark" fill="#F2F5FF" stroke="#F2F5FF"><path fill="none" stroke-width="9" stroke-linejoin="round" d="M-19-22.9A19.1 19.1 0 1 1 19-22.9 19.1 19.1 0 1 1 31.5 13.1 19.1 19.1 0 1 1 0 34.7 19.1 19.1 0 1 1-31.5 13.1 19.1 19.1 0 1 1-19-22.9Z"/><g fill="none" stroke-width="7" stroke-linecap="round"><path d="M-14-7.5Q-4 2.4-14 12.3"/><path d="M14-7.5Q4 2.4 14 12.3"/></g></g></svg>';

// The pill and badges are sized in em, so they follow the font size of the text around them: the pill's text is
// half of it, and a badge is as high as the pill. The pill is the model for every Kobi pill: kobi-github-app, kobi and
// kobi-wordpress-plugin copy its design. The certificate card is for reading.
export const CSS = `
.kobi{--ink:#0b1230;--soft:#46527a;--line:#1752c9;--rule:#d3ddf5;--paper:#fff;box-sizing:border-box;color:var(--ink);background:var(--paper);box-shadow:0 0 0 1px var(--rule);outline:1.5px dashed var(--line);outline-offset:-6px;text-align:start;overflow-wrap:anywhere}
.dark .kobi{--ink:#f2f5ff;--soft:#a9b6e0;--line:#4d86ff;--rule:#24336f;--paper:#0f1b46}
.kobi dl,.kobi dt,.kobi dd,.kobi p{margin:0;padding:0}
.kobi dt{color:var(--soft);font-size:12px;font-weight:500;line-height:1.4}
.kobi dd{font-weight:700;line-height:1.3}
.kobi-mascot{flex:none;width:38px;height:38px}
.kobi-pill{display:flex;width:fit-content;max-width:100%;align-items:center;gap:1em;margin:2.5em 0;padding:.9em 1.6em .9em 1em;border-radius:5em;outline-offset:-.5em;font-size:.5em}
.kobi-mark{flex:none;width:2.5em;height:2.5em}
.kobi-pill dl{display:flex;flex-wrap:wrap;gap:.5em 0}
.kobi-pill dl>div{padding-inline:1em;border-inline-start:1.5px solid var(--line)}
.kobi-pill dt,.kobi-pill dd{font-size:1em}
.kobi-card{margin:24px 0;padding:clamp(22px,5vw,32px);border-radius:28px;font-size:15px;line-height:1.5}
.kobi-card header{display:flex;align-items:center;gap:16px;margin-bottom:18px}
.kobi-card header>div{min-width:0}
.kobi-card header strong{display:block;font-size:21px;line-height:1.25}
.kobi-card header span,.kobi-card .kobi-note{color:var(--soft);font-size:13px}
.kobi-card dl>div{padding:10px 0;border-top:1px solid var(--rule)}
.kobi-card dl p{font-size:13px;color:var(--soft)}
.kobi-card .kobi-note{padding-top:12px;border-top:1px solid var(--rule)}
.kobi-card .kobi-note+.kobi-note{padding-top:6px;border:0}
.kobi.kobi-card p{margin:0;line-height:1.5}
.kobi-card a{color:var(--line);text-decoration:underline}
.kobi-badge{display:inline-block}
.kobi-badge img{display:block;width:auto;max-width:100%;height:2.375em;object-fit:contain}
.dark :is(.kobi-badge,.kobi-mark) .kobi-light,html:not(.dark) :is(.kobi-badge,.kobi-mark) .kobi-dark{display:none}
`;

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (value) => String(value).replace(/[&<>"']/g, (c) => ENTITIES[c]);
const date = (value) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(value));
const rows = (list) => `<dl>${list.map(([term, value, detail]) => `<div><dt>${esc(term)}</dt><dd>${esc(value)}</dd>${detail ? `<p>${esc(detail)}</p>` : ''}</div>`).join('')}</dl>`;

// v-pre: VitePress compiles pages as Vue templates, and text from elsewhere must not run as one.

export const AI_USES = { none: 'None', assisted: 'Assisted', generated: 'Written by AI' };

export function pill({ aiUse, sources, published }) {
  return `<div v-pre class="kobi kobi-pill" role="group" aria-label="Kobi: about this page">${MARK}${rows([
    ['AI use, per author', AI_USES[aiUse] ?? 'Not stated'],
    ['Sources linked', sources],
    ...(published ? [['Published', date(published)]] : [])
  ])}</div>\n`;
}

/** An image drawn by the Kobi service when a visitor opens the page, in the colours of the page's theme. */
export function badge({ serviceUrl, repository, show }) {
  const benchmark = !['full', 'score', 'human'].includes(show);
  const image = (theme) => {
    const query = [!benchmark && show !== 'full' && `show=${show}`, theme === 'dark' && 'theme=dark'].filter(Boolean).join('&');
    const src = `${serviceUrl}/badge/${repository}${benchmark ? `/${show}` : ''}.svg${query && `?${query}`}`;
    return `<img class="kobi-${theme}" src="${esc(src)}" alt="Kobi ${benchmark ? `${show} ` : ''}badge for ${esc(repository)}" loading="lazy">`;
  };
  return `<p v-pre><a class="kobi-badge" href="${esc(`${serviceUrl}/c/${repository}`)}" target="_blank" rel="noreferrer">${image('light')}${image('dark')}</a></p>\n`;
}

const percent = (share) => Math.round(share * 100);
const span = (low, high) => (low === high ? `${high}%` : `${low}-${high}%`);
/** Commits nobody can be named for could be by either, so both sides may be ranges. */
function split(range) {
  if (!range) return 'Not enough evidence';
  const [low, high] = [percent(range.low), percent(range.high)];
  return `Human ${span(low, high)} · AI ${span(100 - high, 100 - low)}, by declared evidence`;
}
const IDENTITY = {
  verified: 'Every commit has a verified signature',
  partially_verified: 'Some commits have a verified signature',
  not_verified: 'No commit has a verified signature',
  no_evidence: 'No commits to check'
};

/** @param c the signed part of a certificate that has just been verified */
export function card(c, download) {
  const { identityVerification: identity, contributionAttribution: made } = c.trust;
  const { counts, humanShareRange: range } = made;
  const trace = c.traceability;
  return `<section v-pre class="kobi kobi-card" aria-label="Kobi certificate for ${esc(c.repository.name)}"><header>${MASCOT}<div><span>Kobi contribution certificate</span><strong>${esc(c.repository.name)}</strong><span>${esc(c.id)}, issued ${date(c.issuedAt)} by ${esc(c.issuer.name)}</span></div></header>${rows([
    ['Cryptographic integrity: is it unaltered?', 'Verified', 'The signature and the evidence matched when this page was built. Whether it has been revoked was not checked.'],
    ['Identity: whose credentials made the commits?', IDENTITY[identity.status], `${identity.signedByCommitter + identity.signedByPlatform} of ${identity.commits} commits. A signature does not show who wrote the content.`],
    ['Attribution: who or what made the contributions?', split(range),
      `${made.confidence} confidence. Commits: ${counts.human} human, ${counts.assisted} AI-assisted, ${counts.ai} by AI agents, ${counts.unknown} unattributed. ${c.window.truncated ? `Only the latest ${c.window.commits} commits were read. ` : ''}${made.limitations.join(' ')}`],
    ['Factual correctness: is the content right?', 'Not evaluated'],
    ['Traceability: can the history be followed?', trace.score === null ? 'No score' : `${trace.score.toFixed(1)} of 10`, trace.status === 'Certified' ? 'Traceable' : trace.status]
  ])}<p class="kobi-note">Each answer stands alone. A valid signature does not make the content correct, original or human-made.</p>${
    c.repository.provider === 'local-git' ? '<p class="kobi-note">Made from a local checkout. Nobody has confirmed the repository’s name.</p>' : ''
  }<p class="kobi-note">Commit ${esc(c.repository.commit?.slice(0, 7) ?? 'none')}${c.repository.branch ? ` on ${esc(c.repository.branch)}` : ''}${download ? ` · <a href="${esc(download)}" download>Download the certificate</a> to verify it yourself` : ''}</p></section>\n`;
}
