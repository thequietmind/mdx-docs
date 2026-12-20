import { existsSync, readFileSync } from "fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "fs/promises";
import { dirname, join, resolve } from "path";
import { fileURLToPath, pathToFileURL } from "url";

import mdx from "@mdx-js/rollup";
import react from "@vitejs/plugin-react";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkMdxFrontmatter from "remark-mdx-frontmatter";
import { build, defineConfig } from "vite";

import { site } from "./example/config/site.js";
import {
  applyNotFoundMetadata,
  applyPageMetadata,
  generateRobotsTxt,
  generateSitemap,
  getCanonicalBaseUrl,
  getRouteOutputPath,
  injectColorSchemeScript,
  injectGeneratorTag,
  injectPrerenderedApp,
  injectSiteUrlTags,
  injectVersionAttribute,
} from "./src/prerenderHtml.js";
import {
  createPreviewTrailingSlashPlugin,
  rehypeUnwrapJsxParagraphs,
} from "./src/vite.config.helper.js";

const __dirname = fileURLToPath(new URL(".", import.meta.url));
const packageVersion = JSON.parse(
  readFileSync(new URL("./package.json", import.meta.url), "utf8")
).version;
const VIRTUAL_404_ID = "virtual:mdx-docs/404";
const RESOLVED_VIRTUAL_404_ID = "\0" + VIRTUAL_404_ID;
const custom404Path = resolve(__dirname, "example/pages/404.mdx");
const hasCustom404 = existsSync(custom404Path);
const builtInNotFoundPath = resolve(__dirname, "src/components/NotFound.jsx");
const pagesDir = resolve(__dirname, "example/pages");

const create404Plugin = () => ({
  name: "mdx-docs-404",
  resolveId(id) {
    if (id === VIRTUAL_404_ID) return RESOLVED_VIRTUAL_404_ID;
  },
  load(id) {
    if (id === RESOLVED_VIRTUAL_404_ID) {
      if (hasCustom404) {
        return `export * from "@pages/404.mdx";\nexport { default } from "@pages/404.mdx";`;
      }
      return `export { default } from ${JSON.stringify(builtInNotFoundPath)};`;
    }
  },
});

const createMdxPlugin = () =>
  mdx({
    jsxImportSource: "@emotion/react",
    providerImportSource: "@mdx-js/react",
    remarkPlugins: [remarkGfm, remarkFrontmatter, remarkMdxFrontmatter],
    rehypePlugins: [rehypeUnwrapJsxParagraphs],
  });

const createSitePrerenderPlugin = () => ({
  name: "mdxdocs-site-prerender",
  apply: "build",
  // Use writeBundle (not closeBundle): Vite 8/Rolldown flushes the client
  // bundle to disk after closeBundle, so dist/index.html only exists here.
  async writeBundle() {
    const temporaryDirectory = await mkdtemp(
      join(__dirname, ".mdx-docs-prerender-")
    );

    try {
      const prerenderEntry = join(temporaryDirectory, "entry.mjs");
      const serverOutput = join(temporaryDirectory, "server");

      await writeFile(
        prerenderEntry,
        `
          import ${JSON.stringify(resolve(__dirname, "src/main.jsx"))};
          export {
            getPrerenderPages,
            renderNotFoundPage,
            renderPage
          } from ${JSON.stringify(resolve(__dirname, "src/server.jsx"))};
        `
      );

      await build({
        configFile: false,
        root: __dirname,
        base: "/",
        logLevel: "warn",
        plugins: [create404Plugin(), react(), createMdxPlugin()],
        resolve: {
          alias: {
            "@pages": pagesDir,
            "@quietmind/mdx-docs": resolve(__dirname, "src/index.js"),
          },
        },
        build: {
          ssr: prerenderEntry,
          outDir: serverOutput,
          emptyOutDir: true,
          rollupOptions: {
            output: {
              entryFileNames: "entry.mjs",
            },
          },
        },
      });

      // No cache-busting query: lazy page chunks import "../entry.mjs" by its
      // bare URL, and a query would load them a second entry instance with
      // its own React contexts. The mkdtemp path is already unique per build.
      const serverModuleUrl = pathToFileURL(
        join(serverOutput, "entry.mjs")
      ).href;
      const { getPrerenderPages, renderNotFoundPage, renderPage } =
        await import(serverModuleUrl);
      const outputDirectory = resolve(__dirname, "dist");
      const template = await readFile(
        join(outputDirectory, "index.html"),
        "utf8"
      );

      const pages = getPrerenderPages();
      for (const page of pages) {
        const appHtml = await renderPage(page.route, "/");
        const pageHtml = injectPrerenderedApp(
          applyPageMetadata(template, page),
          appHtml
        );
        const outputPath = getRouteOutputPath(outputDirectory, page.route);

        await mkdir(dirname(outputPath), { recursive: true });
        await writeFile(outputPath, pageHtml);
      }

      const notFoundPath = join(outputDirectory, "404.html");
      if (!existsSync(notFoundPath)) {
        const notFoundHtml = injectPrerenderedApp(
          applyNotFoundMetadata(template),
          await renderNotFoundPage("/")
        );
        await writeFile(notFoundPath, notFoundHtml);
      }

      const baseUrl = getCanonicalBaseUrl(template);
      if (baseUrl) {
        const routes = pages
          .filter((page) => !page.excludeFromSitemap)
          .map((page) => page.route);
        await writeFile(
          join(outputDirectory, "sitemap.xml"),
          generateSitemap(routes, baseUrl)
        );

        const robotsPath = join(outputDirectory, "robots.txt");
        if (!existsSync(robotsPath)) {
          await writeFile(robotsPath, generateRobotsTxt(baseUrl));
        }
      }
    } finally {
      await rm(temporaryDirectory, { force: true, recursive: true });
    }
  },
});

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  base: mode === "production" ? "/" : "/",
  plugins: [
    create404Plugin(),
    {
      name: "html-site-config",
      transformIndexHtml: (html) =>
        injectVersionAttribute(
          injectColorSchemeScript(
            injectGeneratorTag(
              injectSiteUrlTags(
                html
                  .replace("%SITE_NAME%", () => site.name)
                  .replace("%SITE_DESCRIPTION%", () => site.description ?? ""),
                site.url
              )
            )
          ),
          packageVersion
        ),
    },
    react(),
    createMdxPlugin(),
    createSitePrerenderPlugin(),
    createPreviewTrailingSlashPlugin(),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          // Split React and React DOM into their own chunk
          if (id.includes("react/") || id.includes("react-dom/") || id.includes("scheduler/")) {
            return "react-vendor";
          }
          // Keep Material-UI and Emotion in main bundle to ensure proper initialization
          // before lazy-loaded MDX components that use Material-UI
          // Split MDX related code into its own chunk
          if (id.includes("@mdx-js/")) {
            return "mdx";
          }
          // Split router into its own chunk
          if (id.includes("react-router")) {
            return "router";
          }
          // Split prism (syntax highlighting) into its own chunk
          // This is only loaded when code blocks are rendered
          if (id.includes("prism-react-renderer")) {
            return "prism";
          }
        },
      },
    },
    // Optimize chunk size
    chunkSizeWarningLimit: 1000,
    // Enable minification (Oxc is Vite 8's default minifier; esbuild is no longer bundled)
    minify: "oxc",
    // Optimize for production
    cssCodeSplit: true,
    sourcemap: false,
    // Target modern browsers for smaller bundles
    target: "esnext",
  },
  resolve: {
    alias: {
      "@pages": fileURLToPath(new URL("./example/pages", import.meta.url)),
      // Let the example dogfood the published package by its real name, so its
      // components import from "@quietmind/mdx-docs" exactly as a consumer would.
      "@quietmind/mdx-docs": fileURLToPath(
        new URL("./src/index.js", import.meta.url)
      ),
    },
  },
}));
