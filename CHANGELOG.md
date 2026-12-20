# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.1.0] - 2026-12-19

### Added

- A site's `pages/404.mdx` can set `sidebar`, `toolbar`, `footer` and
  `maxWidth` in its frontmatter, just as a page in the `pages` config does.
  They apply to unknown URLs in the browser and to the prerendered `404.html`,
  so a site that draws its own top bar and footer no longer falls back to the
  docs layout on its 404 page. The built-in "Page not found" page, and a
  `404.mdx` without these keys, keep the default layout

## [2.0.3] - 2026-10-12

### Fixed

- `vite preview` answers unknown URLs like `/nope` with `404.html` and a 404
  status, the way Netlify, Cloudflare Pages and GitHub Pages do. It used to
  answer with the home page's HTML and a 200, so the 404 page logged a
  hydration error (React #418) that a real host wouldn't. Sites with their own
  Vite config get this from `createPreviewTrailingSlashPlugin`. Requests for
  files that exist and for assets like scripts and images are left to Vite

## [2.0.2] - 2026-10-12

### Fixed

- Prerendered pages define the theme's CSS variables in `<head>`, right after
  the color scheme script. MUI renders them after the page content, so until
  the browser got that far the page painted without theme colors over a canvas
  that follows the OS setting. A visitor who chose light mode on a dark OS saw
  a dark, unstyled page while the rest of the document loaded. Global styles
  that page content renders, like a nested `ThemeProvider` with `cssVariables`,
  move to `<head>` too
- `$1`, `$&`, `` $` ``, `$'` and `$$` in page content, titles, descriptions,
  page URLs or the site name and description come through prerendering as
  written. They were treated as replacement patterns, so "Costs $17.11" came
  out as `Costs "7.11`
- Production builds write a `404.html` from the 404 route, which Netlify,
  Cloudflare Pages and GitHub Pages serve with a 404 status for unknown URLs.
  Netlify showed its generic "Page not found" page instead, and Cloudflare
  Pages answered unknown URLs with the home page and a 200. The page is marked
  `noindex`, has no canonical or `og:url` tag, and isn't in the sitemap. An
  existing `public/404.html` is left as is
- A site's `pages/404.mdx` renders for unknown URLs and in the prerendered
  `404.html`. The published package had the built-in 404 page bundled in, so
  sites using `createMdxDocsConfig` always got "Page not found" instead. The
  package now imports its 404 page from a new `@quietmind/mdx-docs/404` export,
  which `createMdxDocsConfig` points at `pages/404.mdx` when the site has one.
  Sites with their own Vite config still get the built-in page
- The built-in 404 page's "Go home" link goes to the site's base path instead
  of `/`

## [2.0.1] - 2026-10-11

### Fixed

- Pages that call `useColorMode()` or render `ColorModeToggle` in their content
  are prerendered with that content instead of a loading spinner. The page only
  showed up once JavaScript loaded, so search engines and the first paint got
  the spinner, and the build didn't report an error. A toggle that waits until
  after mount to render can render right away now

## [2.0.0] - 2026-10-09

### Removed

- Material UI 7 support. The `@mui/material` and `@mui/icons-material` peer
  ranges are `^9.0.0`. Sites on MUI 7 can stay on 1.10.x
- Settings other than `palette` under `theme.light` and `theme.dark`.
  `createApp` throws an error that names the setting instead of falling back to
  one theme per mode. Move settings for both modes to the top-level
  `typography` and `components` keys and use `theme.applyStyles("dark", ...)`
  for dark-only styles
- The `data-mdx-docs-theme` attribute on the prerendered `#root`. The color
  mode comes from `data-mdx-docs-color-scheme` on `<html>`, set before first
  paint

### Notes

- Sites on MUI 9 that only set `palette` under `light` and `dark` can upgrade
  from 1.10.0 without changes. 1.10.0 logs a warning in development for the
  theme settings 2.0.0 rejects, so check the console before upgrading

## [1.10.0] - 2026-10-09

### Added

- `typography` and `components` keys on the `theme` option, for MUI theme
  settings that apply in both color modes

### Changed

- Prerendered pages show the visitor's color mode from the first paint. Each
  mode's colors are CSS variables, and a small script that
  `createMdxDocsConfig` adds to `index.html` picks the mode before the page
  paints. Visitors in light mode used to see the dark theme until JavaScript
  loaded. Sites with their own Vite config get the light colors until
  JavaScript loads instead
- With no saved choice, the site follows the OS color setting, including when
  it changes, until the visitor uses the toggle. Before, the first visit saved
  whatever the OS setting was at the time. The choice is still saved in the
  `darkMode` localStorage key, so existing visitors keep theirs
- `useColorMode().darkMode` is `false` until the page has loaded, then switches
  to the active mode. It used to start out `true`
- Syntax highlighting colors for code blocks and inline code are part of the
  theme palette, under `palette.code`

### Fixed

- `fontFamily` and `typography` settings reach body text and headings. They
  used to only change MUI's top-level font setting, so text kept the default
  font. Sites that set either will see their font after upgrading
- Clicking a sidebar link on a desktop-width screen no longer hides the page
  from screen readers. Each click toggled the mobile drawer, which is hidden at
  that width but still marked the rest of the page `aria-hidden` while open
- Sites built with a `base` other than `/` route correctly in the browser.
  Every page turned into the 404 page once it loaded, because the published
  package had the base hardcoded as `/`. A base without a trailing slash, like
  `/docs`, also works now
- The dark text selection color follows the color mode toggle instead of the
  OS setting

### Deprecated

- Settings other than `palette` under `theme.light` and `theme.dark` (like
  `typography` or `components`). They still work, but they keep the site on one
  theme per mode, which can show the wrong color mode until JavaScript loads,
  and they log a warning in development. They'll stop working in 2.0. Move
  settings for both modes to the new top-level keys and use
  `theme.applyStyles("dark", ...)` for dark-only styles

## [1.9.1] - 2026-10-09

### Fixed

- Prerendered page content hydrates in place for visitors in light mode. It
  used to be thrown away and rendered again on every load, because the color
  mode switched before the page's code had finished loading. `createApp` now
  loads the current page before hydrating

## [1.9.0] - 2026-10-09

### Added

- `createPreviewTrailingSlashPlugin` export from `@quietmind/mdx-docs/vite`.
  `createMdxDocsConfig` already includes it; sites with their own Vite config
  can add it to `plugins`

### Changed

- Canonical tags, `og:url`, `sitemap.xml` and sidebar links use the
  trailing-slash form of each page URL, like
  `https://docs.example.com/getting-started/`. Pages are written to
  `getting-started/index.html`, which Netlify, GitHub Pages and Cloudflare
  serve at that URL and redirect `/getting-started` to, so the old URLs all
  pointed at a redirect and search engines ignored the declared canonical.
  Resubmit the sitemap in Search Console after upgrading

### Fixed

- `vite preview` redirects `/getting-started` to `/getting-started/` the same
  way those hosts do. It used to answer with the home page's HTML, so the page
  briefly showed the wrong content and logged a hydration error (React #418)

## [1.8.2] - 2026-10-09

### Fixed

- Prerendered pages no longer log a hydration error (React #418) when they end
  up in dark mode. `prismjs` was re-highlighting the page's code before React
  hydrated it, so React threw away the page content and rendered it again. Code
  blocks are still highlighted the same way
- Blockquotes have padding on the right as well as the left, so their text no
  longer runs up to the right edge

## [1.8.1] - 2026-10-09

### Fixed

- Paragraphs that contain inline elements (links, inline code, bold text,
  `<kbd>`) render inside a `<p>` again. They were rendered without one, so they
  lost their spacing and ran into the next paragraph, which made a blockquote
  with two paragraphs read as one line. A component whose only content is a
  single paragraph on its own lines (like a `<Lead>` or a banner) still renders
  that text without an extra `<p>` inside it
- `<kbd>` elements are styled as keyboard keys instead of plain monospace text.
  The styling is based on the surrounding text color, so it follows the color
  mode toggle and looks right in table cells and blockquotes

## [1.8.0] - 2026-10-09

### Added

- `codeBlocks` option for `createApp()` and `DocsProvider`. Set
  `codeBlocks: { titleBar: true }` to show the language title bar on fenced code
  blocks

### Changed

- Fenced code blocks no longer show a title bar by default. The copy button
  stays in the top-right corner and appears on hover, with a short fade so the
  first line of code doesn't run under it. On touch screens the button is
  always visible and the first line wraps before reaching it. Sites that want
  the previous look can pass `codeBlocks: { titleBar: true }`
- Code examples in the README and on the docs site no longer use semicolons,
  which had been inconsistent from page to page

### Fixed

- The first dev server start on a new site no longer logs "Invalid hook call"
  errors. Compiled MDX imports `@emotion/react/jsx-dev-runtime` and
  `@mdx-js/react`, but Vite's dependency scan can't read `.mdx` files, so it
  found them late and reloaded with two copies of React. `createMdxDocsConfig`
  now pre-bundles both

### Security

- `remark-mdx-frontmatter` moves from `^5.0.0` to `^6.0.0`, which replaces its
  `toml` dependency with `smol-toml`. That removes the two high-severity `toml`
  advisories from every site's dependency tree. Frontmatter parses the same as
  before and the `frontmatter` export is unchanged

## [1.7.0] - 2026-08-04

### Added

- Material UI 9 support. The `@mui/material` and `@mui/icons-material` peer
  ranges widen from `^7.1.2` to `^7.1.2 || ^9.0.0`, so a project on either major
  can install this package. A project on MUI 9 previously could not install
  1.6.1 without a peer dependency conflict

### Changed

- CI runs the full test suite against both MUI 7 and MUI 9, so support for both
  majors is enforced on every pull request rather than assumed
- The README no longer states dependency version numbers in prose. Those had
  drifted out of date, and `peerDependencies` in `package.json` is the
  authoritative source for which versions are supported

### Notes

- No library code changed in this release — `src/` is identical to 1.6.1, and
  the built output differs only in bundler minification. Projects on MUI 7 need
  no action and will see no change in behavior. MUI 7 remains supported; a
  future 2.0 is reserved for the point where this package adopts MUI 9-only
  behavior or drops MUI 7

## [1.6.1] - 2026-06-23

### Fixed

- README screenshot now renders on the npmjs.com package page. It previously
  used a relative path (`./docs/screenshot.png`) that only resolves on GitHub;
  npm could not rewrite it because `docs/` is not in the published tarball and
  no `repository` field was set. The image now uses an absolute
  `raw.githubusercontent.com` URL so it renders on npm, GitHub, and elsewhere

### Changed

- Added a `repository` field to `package.json`. This is standard package
  metadata and lets npm resolve relative repository links

## [1.6.0] - 2026-06-23

### Added

- `ColorModeToggle` component and `useColorMode` hook, both exported from the
  package. `ColorModeToggle` is the toolbar's light/dark switch as a standalone
  component you can render anywhere and position via `sx` (other props pass
  through to the underlying MUI `IconButton`). `useColorMode` exposes
  `{ darkMode, setDarkMode, toggleColorMode }` for building a custom control.
  Together these let full-bleed pages that hide the toolbar with `toolbar: false`
  keep light/dark switching

### Notes

- Backward compatible — the toolbar's built-in toggle is unchanged and the new
  exports are purely additive. `ColorModeToggle` and `useColorMode` read the
  color-mode context provided by the default `createApp` shell; in a custom
  layout built from `DocsProvider` and `MDXContent`, continue to manage theme
  state yourself

## [1.5.0] - 2026-06-23

### Added

- Per-page layout control via MDX frontmatter, applied consistently across
  prerendered HTML and client hydration:
  - `sidebar: false` hides the navigation sidebar on that page
  - `toolbar: false` hides the top toolbar (AppBar) on that page
  - `footer: false` hides the footer on that page (independent of the global
    `footer` config)
  - `maxWidth` sets the content width cap — a number (px) for a custom cap, or
    `false` to remove the cap and let content fill the available width

### Fixed

- Button text now renders vertically centered in Firefox. The bundled global
  stylesheet carried leftover defaults — a global `button` reset and
  `text-rendering: optimizeLegibility` — that interfered with MUI's button
  rendering; these are removed and the base font stack is now owned by the MUI
  theme
- Removed regular expressions vulnerable to catastrophic backtracking (ReDoS)
  from route normalization and server-side route handling

### Changed

- Added `remark-frontmatter` and `remark-mdx-frontmatter` as dependencies to
  power per-page frontmatter
- Bumped peer dependencies: `vite` to `^8.0.16`, `@vitejs/plugin-react` to
  `^6.0.2`, and `react-router-dom` to `^7.18.0`. Consumers should upgrade Vite
  to v8 and `@vitejs/plugin-react` to v6 when updating

### Notes

- Backward compatible — pages without the new frontmatter fields render exactly
  as before (sidebar, toolbar, and footer shown; content capped at 960px)

## [1.4.1] - 2026-06-19

### Fixed

- Site name and description placeholders (`%SITE_NAME%`, `%SITE_DESCRIPTION%`)
  in `index.html` are now replaced on every occurrence instead of only the
  first. Templates can reuse these placeholders across `og:` and `twitter:`
  tags and have them resolve correctly in the dev server and in
  `prerender: false` builds (prerendered output was already correct)

## [1.4.0] - 2026-06-19

### Added

- Footer support. `createApp` and `DocsProvider` accept a `footer` option of the
  shape `{ enabled, content }`. Every site now renders a minimal "Built with MDX
  Docs" attribution footer by default; pass `footer.content` to render your own
  footer node instead, or `footer: { enabled: false }` to remove it entirely
- Generator and version metadata in prerendered pages. Production builds inject a
  `<meta name="generator" content="@quietmind/mdx-docs">` tag and a
  `data-mdx-docs-version` attribute on the `<html>` element

### Notes

- The default "Built with MDX Docs" footer is new and appears on every site
  after upgrading. Set `footer: { enabled: false }` to opt out, or pass
  `footer.content` to customize it

## [1.3.3] - 2026-06-17

### Fixed

- Bare HTML `<a>` elements now use the theme primary color to match
  markdown-syntax links instead of the browser default link color, in light and
  dark mode

## [1.3.2] - 2026-06-17

### Fixed

- Style all links consistently regardless of syntax — both markdown links and
  bare HTML `<a>` elements written in `.mdx` are now underlined by default with
  the underline removed on hover, in light and dark mode

## [1.3.1] - 2026-06-16

### Fixed

- Ensure published packages rebuild library artifacts before packing so
  prerendering can resolve `dist/server.js`
- Exclude demo public assets from the library build output

## [1.3.0] - 2026-06-15

### Added

- Optional `url` field in `config/site.js`. When set, production builds emit a `sitemap.xml` for every prerendered route and inject per-page `<link rel="canonical">` and `og:url` tags (the canonical tag is no longer required in `index.html`)
- A `robots.txt` pointing at the sitemap is generated for root-deployed sites, unless one already exists in `public/`
- Per-page `excludeFromSitemap` flag to omit a route from the generated sitemap

### Notes

- Backward compatible — sites without `site.url` build exactly as before, with the sitemap and canonical injection skipped

## [1.2.0] - 2026-06-13

### Added

- Static site generation for all configured page routes during production builds
- Route-specific prerendered titles, descriptions, canonical URLs, Open Graph metadata, and Twitter metadata
- Client hydration for prerendered MDX pages and interactive React components

## [1.1.0] - 2026-06-12

### Changed

- README now opens with the project summary so the npm and GitHub package pages lead with a description of what MDX Docs does

## [1.0.0] - 2026-06-12

### Added

- Per-page SEO metadata support — pages can now define optional `title` and `description` fields in their config to override site-level defaults
- New `usePageMetadata` hook that updates the document title and meta description tag on initial load and on every client-side route change
- `title` falls back to `site.name` and `description` falls back to `site.description` when not set on a page
- The meta description tag is created automatically if it does not exist

### Notes

- Fully backward compatible — existing page configs without `title` or `description` continue to work unchanged

Example usage:

```js
{
  name: "My Page",
  route: "/my-page",
  component: MyPageMDX,
  title: "My Page — My Site",
  description: "Description of my page for search engines",
}
```

## [0.1.20] - 2026-04-15

### Added

- PostHog analytics integration

## [0.1.19] - 2026-04-15

### Added

- Google Analytics integration

## [0.1.18] - 2026-04-12

### Added

- Cloudflare Analytics integration
