import type { Page } from "./types.js";

/**
 * How a page is addressed on the site: its path without the extension, with
 * index and README pages standing for their folder, or its frontmatter slug.
 */
export function routesOf(page: Page, docsDir: string): string[] {
  const rel = page.rel.replace(/\.(md|mdx)$/i, "");
  const inside = docsDir && rel.startsWith(`${docsDir}/`) ? rel.slice(docsDir.length + 1) : rel;
  const out = new Set<string>();
  for (const base of new Set([rel, inside])) {
    out.add(normalize(base));
    if (/(^|\/)(index|README)$/i.test(base)) out.add(normalize(base.replace(/(^|\/)(index|README)$/i, "")));
  }
  const slug = page.frontmatter.slug;
  if (typeof slug === "string" && slug.trim()) {
    const dir = inside.includes("/") ? inside.slice(0, inside.lastIndexOf("/")) : "";
    out.add(normalize(slug.startsWith("/") ? slug : `${dir}/${slug}`));
  }
  return [...out];
}

/** "/Tasket/Guides/x.md/" and "tasket/guides/x" are the same route. */
export function normalize(route: string): string {
  return route
    .replace(/[?#].*$/, "")
    .replace(/\.(md|mdx|html)$/i, "")
    .replace(/\/+$/, "")
    .replace(/^\.?\/+/, "")
    .toLowerCase();
}

export interface RouteIndex {
  byRoute: Map<string, Page>;
  find(route: string): Page | undefined;
}

export function indexRoutes(pages: Page[], docsDir: string, basePath = ""): RouteIndex {
  const byRoute = new Map<string, Page>();
  for (const page of pages) for (const r of routesOf(page, docsDir)) if (!byRoute.has(r)) byRoute.set(r, page);
  const base = normalize(basePath);
  return {
    byRoute,
    find(route) {
      let r = normalize(route.replace(/^[a-z]+:\/\/[^/]+/i, ""));
      if (base && (r === base || r.startsWith(`${base}/`))) r = r.slice(base.length).replace(/^\/+/, "");
      return byRoute.get(r);
    },
  };
}

/** A link target that points at another page of this site, not an anchor, an asset or another site. */
export function isPageLink(url: string): boolean {
  if (!url || url.startsWith("#") || /^[a-z][a-z0-9+.-]*:/i.test(url) || url.startsWith("//")) return false;
  const path = url.replace(/[?#].*$/, "");
  if (!path) return false;
  const ext = path.match(/\.([a-z0-9]+)$/i)?.[1]?.toLowerCase();
  return !ext || ext === "md" || ext === "mdx" || ext === "html";
}

/** Resolve a link from `from` to a route: relative links against the page's folder, absolute ones as written. */
export function resolveLink(fromPage: Page, docsDir: string, url: string): string {
  const path = url.replace(/[?#].*$/, "");
  if (path.startsWith("/")) return path;
  const rel = fromPage.rel.replace(/\.(md|mdx)$/i, "");
  const inside = docsDir && rel.startsWith(`${docsDir}/`) ? rel.slice(docsDir.length + 1) : rel;
  const folder = /(^|\/)(index|README)$/i.test(inside) ? inside.replace(/(^|\/)(index|README)$/i, "") : inside.split("/").slice(0, -1).join("/");
  const parts = folder ? folder.split("/") : [];
  for (const seg of path.split("/")) {
    if (seg === "..") parts.pop();
    else if (seg && seg !== ".") parts.push(seg);
  }
  return parts.join("/");
}
