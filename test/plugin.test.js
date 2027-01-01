import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { frontmatterPlugin } from '@mdit-vue/plugin-frontmatter';
import MarkdownIt from 'markdown-it';
import { build } from 'vitepress';
import { CSS } from '../src/html.js';
import { verifyBundle, withKobi } from '../src/index.js';

const site = join(import.meta.dirname, 'fixtures/site');
const bundle = JSON.parse(readFileSync(join(site, 'public/kobi-certificate.json'), 'utf8'));
const pem = readFileSync(join(site, 'kobi.pem'), 'utf8');

/** Renders one page with the parts of VitePress that matter here. VitePress itself keeps one renderer per process. */
async function render(page, { options = {}, config = {}, certificate = bundle } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'kobi-'));
  mkdirSync(join(dir, 'public'));
  for (const file of ['c.json', 'public/c.json']) writeFileSync(join(dir, file), JSON.stringify(certificate));
  const md = new MarkdownIt({ html: true, linkify: true }).use(frontmatterPlugin);
  await withKobi(config, options).markdown.config(md);
  const env = { path: join(dir, 'page.md'), relativePath: 'page.md', includes: [] };
  return { html: md.render(page, env), listed: md.render(page), env, dir };
}
const fence = (text) => `\`\`\`kobi\n${text}\n\`\`\``;

/** Signs changed contents with a new key, as another issuer could. */
function issue(change) {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  const { payloadType, payload } = bundle.envelope;
  const statement = JSON.parse(Buffer.from(payload, 'base64'));
  change(statement.predicate);
  const bytes = Buffer.from(JSON.stringify(statement));
  const signed = Buffer.concat([Buffer.from(`DSSEv1 ${payloadType.length} ${payloadType} ${bytes.length} `), bytes]);
  const envelope = { payloadType, payload: bytes.toString('base64'), signatures: [{ sig: sign(null, signed, privateKey).toString('base64') }] };
  return { certificate: { ...bundle, envelope }, options: { publicKeys: [publicKey.export({ type: 'spki', format: 'pem' })] } };
}

test('a real site builds with a card, a badge, a pill and the certificate file', async () => {
  const outDir = mkdtempSync(join(tmpdir(), 'kobi-site-'));
  await build(site, { outDir });
  const html = readFileSync(join(outDir, 'index.html'), 'utf8');
  assert.match(html, /KOBI-2026-1231-1D7852537A4E/);
  assert.match(html, /href="\/docs\/kobi-certificate\.json" download/);
  assert.match(html, /badge\/whoamimi\/kobi-github-app\.svg\?show=human/);
  assert.match(html, /<\/h1><div class="kobi kobi-pill"/);
  assert.match(html, /<dd>Assisted<\/dd>.*<dt>Sources linked<\/dt><dd>2<\/dd>.*<dd>31 Dec 2026<\/dd>/);
  assert.match(html, /class="language-js/);
  assert.match(html, /<style>[^<]*\.kobi-card/);
  assert.doesNotMatch(readFileSync(join(outDir, 'plain.html'), 'utf8'), /class="kobi /);
  assert.deepEqual(JSON.parse(readFileSync(join(outDir, 'kobi-certificate.json'), 'utf8')), bundle);
});

test('a card answers the four questions separately', async () => {
  const { html, env, dir } = await render(fence('certificate: ./c.json'), { options: { publicKeys: [pem] } });
  assert.match(html, /is it unaltered\?<\/dt><dd>Verified</);
  assert.match(html, /revoked was not checked/);
  assert.match(html, /whose credentials made the commits\?<\/dt><dd>No commit has a verified signature</);
  assert.match(html, /who or what made the contributions\?<\/dt><dd>Human 56% · AI 44%, by declared evidence</);
  assert.match(html, /is the content right\?<\/dt><dd>Not evaluated</);
  assert.match(html, /Nobody has confirmed the repository/);
  assert.doesNotMatch(html, /Download/); // The file is not published with the site.
  assert.deepEqual(env.includes, [join(dir, 'c.json')]);
});

test('a bad certificate stops the build', async () => {
  const page = fence('certificate: /c.json');
  const options = { publicKeys: [pem] };
  const altered = structuredClone(bundle);
  altered.evidence.commits[0].account = 'someone-else';
  await assert.rejects(render(page, { options, certificate: altered }), /page\.md: .*evidence has been altered/);
  await assert.rejects(render(page, { options, certificate: issue(() => {}).certificate }), /No signature by a trusted key/);
  await assert.rejects(render(page), /Set the publicKeys option/);
  await assert.rejects(render(page, { options: { ...options, repository: 'acme/other' } }), /is for whoamimi\/kobi-github-app, not acme\/other/);
  await assert.rejects(render(fence('certificate: /none.json'), { options }), /ENOENT/);
});

test('text in a certificate is neither HTML nor a Vue template', async () => {
  const { html } = await render(fence('certificate: /c.json'), issue((c) => { c.issuer.name = '<img src=x>{{ 1 }}'; }));
  assert.match(html, /<section v-pre/);
  assert.match(html, /&lt;img src=x&gt;/);
});

test('a history without enough evidence has no share or score', async () => {
  const { html } = await render(fence('certificate: /c.json'), issue((c) => {
    Object.assign(c.trust.contributionAttribution, { humanShare: null, humanShareRange: null });
    c.traceability.score = null;
  }));
  assert.match(html, /<dd>Not enough evidence<\/dd>/);
  assert.match(html, /<dd>No score<\/dd>/);
});

test('unattributed commits make the share a range, and a good score is called traceable', async () => {
  const { html } = await render(fence('certificate: /c.json'), issue((c) => {
    Object.assign(c.trust.contributionAttribution, { humanShare: 0.92, humanShareRange: { low: 0.86, high: 0.925 } });
    Object.assign(c.traceability, { score: 8.7, status: 'Certified' });
  }));
  assert.match(html, /<dd>Human 86-93% · AI 7-14%, by declared evidence</);
  assert.match(html, /<dd>8\.7 of 10<\/dd><p>Traceable</);
});

test('badges follow the theme and the service address', async () => {
  const { html } = await render(fence('repository: acme/notes\nshow: citations'), { options: { serviceUrl: 'https://kobi.test/' } });
  assert.match(html, /src="https:\/\/kobi\.test\/badge\/acme\/notes\/citations\.svg"/);
  assert.match(html, /src="https:\/\/kobi\.test\/badge\/acme\/notes\/citations\.svg\?theme=dark"/);
  assert.match(html, /href="https:\/\/kobi\.test\/c\/acme\/notes"/);
});

test('mistakes in a block are reported', async () => {
  for (const [text, message] of [
    ['', /Set a repository or a certificate/],
    ['repository: notes', /is not a repository/],
    ['repository: a/b\nshow: everything', /show must be one of/],
    ['repo: a/b', /Cannot read "repo: a\/b"/],
    ['certificate: /c.json\nshow: human', /only for badges/]
  ]) await assert.rejects(render(fence(text)), message);
});

test('the pill shows what the author stated, where it is wanted', async () => {
  const has = async (page, options) => /kobi-pill/.test((await render(page, { options })).html);
  assert.equal(await has('---\naiUse: none\n---\n# A'), true);
  assert.equal(await has('# A'), false);
  assert.equal(await has('# A', { pill: 'all' }), true);
  assert.equal(await has('---\nkobi: false\n---\n# A', { pill: 'all' }), false);
  assert.equal(await has('---\nlayout: home\n---\n', { pill: 'all' }), false);
  assert.equal(await has('---\naiUse: none\n---\n# A', { pill: false }), false);
  assert.match((await render('# A', { options: { pill: 'all' } })).html, /<dd>Not stated<\/dd>/);
  await assert.rejects(render('---\naiUse: some\n---\n# A'), /aiUse must be one of: none, assisted, generated/);
});

test('sources are other sites, each page once, without paid links', async () => {
  const page = `---\naiUse: none\n---\n<https://a.test/x> [x](http://a.test/x/) [me](https://www.me.test) <a href="https://b.test">b</a> <a rel="sponsored" href="https://c.test">c</a> [mail](mailto:a@b.test)`;
  const { html } = await render(page, { config: { sitemap: { hostname: 'https://me.test' } } });
  assert.match(html, /<dt>Sources linked<\/dt><dd>2<\/dd>/);
});

test('links in comments do not count, and one page counts once however it is written', async () => {
  const page = `---\naiUse: none\n---\n<!-- <a href="https://draft.test">x</a> -->\n\n[a](https://A.test/x) [b](https://a.test/x) [c](https://a.test/x?a=1&b=2) <a href="https://a.test/x?a=1&amp;b=2">d</a> <a href=https://b.test>e</a> <a rel=sponsored href=https://c.test>f</a>`;
  assert.match((await render(page)).html, /<dt>Sources linked<\/dt><dd>3<\/dd>/);
});

test('the date is the one written, in any time zone', async () => {
  const zone = process.env.TZ;
  try {
    for (process.env.TZ of ['Australia/Sydney', 'America/Los_Angeles']) {
      for (const date of ['2026-12-31', '"2026-12-31"', 'Dec 31, 2026', '"2026-12-31 08:00"', '"2026-12-31T08:00:00+11:00"']) {
        const { html } = await render(`---\naiUse: none\ndate: ${date}\n---\n# A`);
        assert.match(html, /<dd>31 Dec 2026<\/dd>/, `${date} in ${process.env.TZ}`);
      }
    }
  } finally {
    if (zone === undefined) delete process.env.TZ;
    else process.env.TZ = zone;
  }
  for (const date of ['2026', 'soon', 'true']) {
    assert.doesNotMatch((await render(`---\naiUse: none\ndate: ${date}\n---\n# A`)).html, /Published/);
  }
});

test('a card says which branch and how much of the history it covers', async () => {
  const page = fence('certificate: /c.json');
  const whole = (await render(page, { options: { publicKeys: [pem] } })).html;
  assert.match(whole, /Commit 72a0827 on main/);
  assert.doesNotMatch(whole, /Only the latest/);
  const part = await render(page, issue((c) => { c.window = { commits: 300, truncated: true, sampled: 100 }; }));
  assert.match(part.html, /Only the latest 300 commits were read\./);
});

test('the download link follows a base from the command line', async () => {
  const config = withKobi({ base: '/docs/', vite: { plugins: ['mine'], define: {} } }, { publicKeys: [pem] });
  assert.deepEqual([config.vite.plugins[0], config.vite.define], ['mine', {}]);
  const md = new MarkdownIt().use(frontmatterPlugin);
  await config.markdown.config(md);
  const link = () => /href="([^"]*)" download/.exec(md.render(fence('certificate: /kobi-certificate.json'), { path: join(site, 'a.md'), relativePath: 'a.md' }))[1];
  assert.equal(link(), '/docs/kobi-certificate.json');
  config.vite.plugins[1].configResolved({ base: '/other/' });
  assert.equal(link(), '/other/kobi-certificate.json');
});

test('a configuration can be a function or a promise', async () => {
  const made = await withKobi(async ({ mode }) => ({ title: mode }))({ mode: 'T' });
  assert.equal(made.title, 'T');
  assert.equal((await withKobi(Promise.resolve({ title: 'P' }))).title, 'P');
  assert.ok(made.markdown.config);
});

test('the rest of the configuration is kept', async () => {
  let called = false;
  const config = withKobi({ title: 'T', head: [['meta', {}]], markdown: { lineNumbers: true, config: () => { called = true; } } });
  await config.markdown.config(new MarkdownIt());
  assert.equal(called, true);
  assert.equal(config.title, 'T');
  assert.equal(config.markdown.lineNumbers, true);
  assert.deepEqual(config.head[0], ['meta', {}]);
});

test('a content loader, which renders without a page, leaves out pills and cards', async () => {
  const page = `---\naiUse: none\n---\n# A\n\n${fence('certificate: ./c.json')}\n\n${fence('repository: a/b')}`;
  const { html, listed } = await render(page, { options: { publicKeys: [pem], repository: 'whoamimi/kobi-github-app' } });
  assert.match(html, /kobi-pill[^]*kobi-card[^]*kobi-badge/);
  assert.doesNotMatch(listed, /kobi-pill|kobi-card/);
  assert.match(listed, /kobi-badge/);
});

test('verifyBundle is exported', () => assert.equal(verifyBundle(bundle, [pem]).authentic, true));

test('the pill and badges are small, and follow the font size around them', () => {
  const rules = CSS.split('\n').filter((line) => /^\.kobi-(pill|badge)/.test(line)).join('\n');
  assert.match(rules, /\.kobi-pill\{[^}]*font-size:\.5em/);
  assert.match(rules, /\.kobi-pill dt,\.kobi-pill dd\{font-size:1em\}/);
  assert.match(rules, /\.kobi-badge img\{[^}]*height:clamp\(18px,1\.25em,29px\)/);
  // Only the hairline between the pill's facts and the limits of a badge are in pixels
  assert.deepEqual(rules.match(/[\d.]+(px|rem|vw)/g), ['1.5px', '18px', '29px']);
});
