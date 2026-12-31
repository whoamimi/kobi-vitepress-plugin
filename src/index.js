import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { AI_USES, CSS, badge, card, pill } from './html.js';
import { verifyBundle } from './verify.js';

export { verifyBundle };

const SHOW = ['full', 'score', 'human', 'attribution', 'provenance', 'citations', 'authorisation', 'disclosure', 'reproducibility', 'tamper', 'uncertainty'];
const REPOSITORY = /^[\w-]+\/[\w.-]+$/;

/** Adds Kobi to a VitePress configuration. */
export function withKobi(config, options = {}) {
  return {
    ...config,
    head: [...(config.head ?? []), ['style', {}, CSS]],
    markdown: {
      ...config.markdown,
      config: async (md) => {
        await config.markdown?.config?.(md);
        md.use(kobiMarkdown, { base: config.base, hostname: config.sitemap?.hostname, ...options });
      }
    }
  };
}

function kobiMarkdown(md, options) {
  const { repository, publicKeys = [], pill: pills = 'stated', base = '/', hostname } = options;
  const serviceUrl = (options.serviceUrl ?? 'https://kobi-github-app.vercel.app').replace(/\/+$/, '');
  if (!['stated', 'all', false].includes(pills)) throw new Error("[kobi] The pill option must be 'stated', 'all' or false");

  // An error stops the build, so a mistake or a bad certificate is never published.
  const located = (env, render) => {
    try {
      return render();
    } catch (e) {
      throw new Error(`[kobi] ${env.relativePath ?? 'page'}: ${e.message}`);
    }
  };

  const fence = md.renderer.rules.fence;
  md.renderer.rules.fence = (tokens, i, opts, env, self) =>
    tokens[i].info.trim() === 'kobi' ? located(env, () => block(tokens[i].content, env)) : fence(tokens, i, opts, env, self);

  function block(text, env) {
    const args = parse(text);
    const expected = args.repository ?? repository;
    if (expected && !REPOSITORY.test(expected)) throw new Error(`"${expected}" is not a repository. Write it as owner/repo`);
    if (args.certificate) {
      if (args.show) throw new Error('show is only for badges, not for a certificate');
      return certificate(args.certificate, expected, env);
    }
    if (!expected) throw new Error('Set a repository or a certificate');
    const show = args.show ?? 'full';
    if (!SHOW.includes(show)) throw new Error(`show must be one of: ${SHOW.join(', ')}`);
    return badge({ serviceUrl, repository: expected, show });
  }

  function certificate(path, expected, env) {
    if (!env.path) return ''; // createContentLoader renders pages for lists and feeds without saying which page it is.
    if (!publicKeys.length) throw new Error("Set the publicKeys option to the issuer's public key, so that the certificate can be verified");
    const isPublic = path.startsWith('/');
    const srcDir = env.path.slice(0, -env.relativePath.length);
    const file = isPublic ? join(srcDir, 'public', path) : resolve(dirname(env.realPath ?? env.path), path);
    env.includes?.push(file); // The development server then follows changes to it.

    const result = verifyBundle(JSON.parse(readFileSync(file, 'utf8')), publicKeys);
    if (!result.authentic) throw new Error(`${path} failed verification. ${result.reason}`);
    const signed = result.certificate.predicate;
    // A genuine certificate for someone else's repository must not pass for this one's.
    if (expected && signed.repository.name.toLowerCase() !== expected.toLowerCase()) {
      throw new Error(`${path} is for ${signed.repository.name}, not ${expected}`);
    }
    return card(signed, isPublic && encodeURI(base.replace(/\/$/, '') + path));
  }

  if (!pills) return;
  md.core.ruler.push('kobi_pill', (state) => {
    if (!state.env.path) return; // See certificate()
    const { frontmatter = {} } = state.env;
    const { aiUse, layout = 'doc' } = frontmatter;
    if (aiUse !== undefined && !Object.hasOwn(AI_USES, aiUse)) {
      located(state.env, () => { throw new Error(`aiUse must be one of: ${Object.keys(AI_USES).join(', ')}`); });
    }
    if (frontmatter.kobi === false || layout !== 'doc' || (aiUse === undefined && pills !== 'all')) return;

    const token = new state.Token('html_block', '', 0);
    const published = frontmatter.date && !Number.isNaN(Date.parse(frontmatter.date)) ? frontmatter.date : null;
    token.content = pill({ aiUse, sources: countSources(state.tokens, hostname), published });
    const title = state.tokens.findIndex((t) => t.type === 'heading_close' && t.tag === 'h1');
    state.tokens.splice(title + 1, 0, token); // Below the title, or first when there is none.
  });
}

function parse(text) {
  const args = {};
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    const [, key, value] = /^\s*(\w+)\s*:\s*(.+?)\s*$/.exec(line) ?? [];
    if (!['repository', 'certificate', 'show'].includes(key)) throw new Error(`Cannot read "${line.trim()}". Use repository, certificate or show, such as "repository: owner/repo"`);
    args[key] = value;
  }
  return args;
}

/** Counts the different pages on other sites that a page links to, leaving out paid links, as Kobi for WordPress does. */
function countSources(tokens, hostname) {
  const host = (url) => new URL(url).hostname.replace(/^www\./, '');
  const own = hostname && URL.canParse(hostname) ? host(hostname) : null;
  const pages = new Set();
  const add = (href, rel) => {
    const url = href?.trim().replace(/^\/\//, 'https://');
    if (!url || !/^https?:/i.test(url) || !URL.canParse(url) || host(url) === own || /\bsponsored\b/i.test(rel ?? '')) return;
    pages.add(url.replace(/^https?:\/\/|\/?(#.*)?$/gi, ''));
  };
  for (const token of tokens.flatMap((t) => [t, ...(t.children ?? [])])) {
    if (token.type === 'link_open') add(token.attrGet('href'), token.attrGet('rel'));
    if (token.type === 'html_inline' || token.type === 'html_block') {
      for (const [tag] of token.content.matchAll(/<a\s[^>]*>/gi)) {
        const attr = (name) => new RegExp(`\\s${name}\\s*=\\s*["']([^"']*)["']`, 'i').exec(tag)?.[1];
        add(attr('href'), attr('rel'));
      }
    }
  }
  return pages.size;
}
