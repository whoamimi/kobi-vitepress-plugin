# Kobi for VitePress

Shows readers how a VitePress site was made: each page's AI use, and signed [Kobi](https://github.com/whoamimi/kobi) certificates of who or what contributed to its repository.

![A reading pill with a page's AI use, sources and date, above a certificate card](docs/screenshot.png)

Everything except badges is drawn when the site is built. Pages load no extra JavaScript.

## Install

You need Node.js 20 or later and VitePress 1 or 2.

```bash
npm install -D github:whoamimi/kobi-vitepress-plugin
```

Wrap your configuration in `.vitepress/config.mts`:

```ts
import { defineConfig } from 'vitepress'
import { withKobi } from 'vitepress-plugin-kobi'

export default withKobi(defineConfig({
  title: 'My site'
}), {
  repository: 'owner/repo'
})
```

## State a page's AI use

Add `aiUse` to the page's frontmatter: `none`, `assisted` or `generated`.

```yaml
---
aiUse: assisted
date: 2026-12-31
---
```

A pill below the title shows your statement, the number of sources linked and the date, if there is one. Sources are links to different pages on other sites. Kobi does not check them, or your statement.

## Show a badge

````markdown
```kobi
repository: owner/repo
show: human
```
````

Without `repository`, the one in your configuration is used. `show` can be `full` (the default), `score`, `human`, or a benchmark: `attribution`, `provenance`, `citations`, `authorisation`, `disclosure`, `reproducibility`, `tamper` or `uncertainty`.

Badges are live images from the Kobi service, so it receives your visitors' IP addresses.

## Size

The pill and badges follow the font size of the text around them. The pill's text is half that size, in the same typeface. A badge is 1.25 times that size in height, so 20 pixels next to 16-pixel text, like the badges in a GitHub README, and always between 18 and 29 pixels. In a column narrower than the badge, it shrinks to fit. The words in a badge are part of the image, so they keep their own typeface.

To change a size, set it in your theme's CSS:

```css
.kobi-pill.kobi-pill { font-size: .75em }
a.kobi-badge img { height: 1.5em }
```

## Show a signed certificate

1. With [Kobi Core](https://github.com/whoamimi/kobi#readme) installed, make a certificate in the site's `public` folder, and save your public key:

   ```bash
   kobi certify . -o docs/public/kobi-certificate.json
   ```

   ```bash
   kobi keys export -o docs/.vitepress/kobi.pem
   ```

2. Tell the plugin to trust that key:

   ```ts
   import { readFileSync } from 'node:fs'

   export default withKobi(defineConfig({ /* ... */ }), {
     repository: 'owner/repo',
     publicKeys: [readFileSync('docs/.vitepress/kobi.pem', 'utf8')]
   })
   ```

3. Add the card to a page. A path that starts with `/` is in the `public` folder, and gives readers a download link. Other paths are relative to the page.

   ````markdown
   ```kobi
   certificate: /kobi-certificate.json
   ```
   ````

The build stops if the certificate was altered, was signed with another key, or is for another repository.

The certificate file lists account names, file names and commit identifiers. For the full report as a page, see [Kobi Core's instructions](https://github.com/whoamimi/kobi/blob/main/docs/integrations.md#vitepress).

### What it does and does not show

The card answers four questions separately: whether the certificate is unaltered, whose credentials made the commits, who or what contributed, and whether the content is correct. The last is always "Not evaluated", because a certificate cannot vouch for its own content. A valid signature does not make content correct, original or human-made. [More about the trust model](https://github.com/whoamimi/kobi/blob/main/docs/trust-model.md).

The plugin works offline, so it cannot tell whether a certificate was revoked, and it does not work out the findings again from the evidence. `kobi verify` does both.

## Options

| Option | Default | Meaning |
|---|---|---|
| `repository` | | The site's repository, as `owner/repo`. Certificates must be for it, unless a block names another |
| `publicKeys` | `[]` | Issuers' public keys that you trust, in PEM format |
| `pill` | `'stated'` | `'stated'`: pages with `aiUse`. `'all'`: every page, with "Not stated" where it is missing. `false`: none |
| `serviceUrl` | `https://kobi-github-app.vercel.app` | Address of the Kobi service that draws badges |

With `pill: 'all'`, put `kobi: false` in a page's frontmatter to leave it out. Only pages with VitePress's usual `doc` layout have a pill, so home pages never do.

Set `sitemap.hostname` in your VitePress configuration, so that links to your own site do not count as sources. Labels are in English only.

## Develop

```bash
npm install
```

```bash
npm test
```

`npm run dev` opens the test site.
