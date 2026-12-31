import { readFileSync } from 'node:fs';
import { withKobi } from '../../../../src/index.js';

export default withKobi(
  { title: 'Fixture', base: '/docs/', sitemap: { hostname: 'https://example.com/docs/' }, themeConfig: { search: { provider: 'local' } } },
  { repository: 'whoamimi/kobi-github-app', publicKeys: [readFileSync(new URL('../kobi.pem', import.meta.url), 'utf8')] }
);
