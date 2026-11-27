// /sitemap.xml
//
// src/data/sitemap.xml is the hand-kept list (captured pages, hubs, the first
// guides) and is served exactly as written. Any guide under src/data/blog that
// is not in it yet is appended here, so a new article cannot ship without
// being listed -- the same reason the guide index is read from the Markdown.
import type { APIRoute } from 'astro';
import base from '../data/sitemap.xml?raw';

const SITE = 'https://theburgerboxes.com';

export const GET: APIRoute = () => {
  const posts = import.meta.glob('../data/blog/*.md', { eager: true }) as Record<string, any>;
  const extra = Object.entries(posts)
    .map(([file, mod]) => ({
      loc: `${SITE}/${file.split('/').pop()!.replace(/\.md$/, '')}/`,
      date: mod.frontmatter.updated || mod.frontmatter.published,
    }))
    .filter((g) => !base.includes(`<loc>${g.loc}</loc>`))
    .sort((a, b) => a.loc.localeCompare(b.loc))
    .map((g) => `\t<url>\n\t\t<loc>${g.loc}</loc>\n\t\t<lastmod>${g.date}T00:00:00+00:00</lastmod>\n\t</url>\n`)
    .join('');
  if (!base.includes('</urlset>')) throw new Error('sitemap: src/data/sitemap.xml has no </urlset>');
  const body = extra ? base.replace('</urlset>', extra + '</urlset>') : base;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
