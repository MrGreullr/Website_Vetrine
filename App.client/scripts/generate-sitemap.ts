#!/usr/bin/env node
/**
 * Build-time sitemap.xml and robots.txt generator.
 *
 * Run: npx tsx scripts/generate-sitemap.ts
 * Or via package.json scripts: "postbuild": "tsx scripts/generate-sitemap.ts"
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CLIENT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.resolve(CLIENT_DIR, 'dist');
const PUBLIC_DIR = path.resolve(CLIENT_DIR, 'public');

const BASE_URL = process.env.VITE_APP_URL || 'https://example.com';

interface RouteConfig {
    path: string;
    priority: number;
    changefreq: string;
    images?: { loc: string; title: string; caption?: string }[];
}

// Public indexable routes
const ROUTES: RouteConfig[] = [
    {
        path: '/',
        priority: 1.0,
        changefreq: 'weekly'
    },
    {
        path: '/catalog',
        priority: 0.95,
        changefreq: 'weekly'
    },
    {
        path: '/about',
        priority: 0.85,
        changefreq: 'monthly'
    },
    {
        path: '/actualites',
        priority: 0.85,
        changefreq: 'weekly'
    },
    {
        path: '/contact',
        priority: 0.8,
        changefreq: 'monthly'
    },
    {
        path: '/mentions-legales',
        priority: 0.4,
        changefreq: 'yearly'
    },
    {
        path: '/politique-de-confidentialite',
        priority: 0.4,
        changefreq: 'yearly'
    }
];

function generateSitemap(): string {
    const now = new Date().toISOString();

    const urlEntries = ROUTES.map((route) => {
        const loc = `${BASE_URL}${route.path}`;
        const imageTags = (route.images || []).map(img => {
            const imgUrl = `${BASE_URL}${img.loc}`;
            return `    <image:image>
      <image:loc>${imgUrl}</image:loc>
      <image:title>${escapeXml(img.title)}</image:title>${img.caption ? `\n      <image:caption>${escapeXml(img.caption)}</image:caption>` : ''}
    </image:image>`;
        }).join('\n');

        return `  <url>
    <loc>${loc}</loc>
    <lastmod>${now}</lastmod>
    <changefreq>${route.changefreq}</changefreq>
    <priority>${route.priority.toFixed(2)}</priority>${imageTags ? `\n${imageTags}` : ''}
  </url>`;
    }).join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urlEntries}
</urlset>
`;
}

function escapeXml(unsafe: string): string {
    return unsafe.replace(/[<>&'"]/g, (c) => {
        switch (c) {
            case '<': return '&lt;';
            case '>': return '&gt;';
            case '&': return '&amp;';
            case '\'': return '&apos;';
            case '"': return '&quot;';
            default: return c;
        }
    });
}

function generateRobotsTxt(): string {
    return `# Robots.txt for https://example.com
# Enterprise Platform Boilerplate

User-agent: *
Allow: /
Allow: /catalog
Allow: /about
Allow: /contact
Allow: /actualites
Allow: /assets/
Allow: /*.webp$
Allow: /*.jpg$
Allow: /*.png$
Allow: /*.svg$

# Protected authentication and administrative dashboards
Disallow: /login
Disallow: /register
Disallow: /forgot-password
Disallow: /reset-password
Disallow: /profile
Disallow: /users/
Disallow: /audit-logs
Disallow: /settings
Disallow: /admin
Disallow: /cgi-bin/
Disallow: /api/

# Specialized Search Engine Bots
User-agent: Googlebot
Allow: /

User-agent: Google-Favicon
Allow: /
Allow: /favicon.ico
Allow: /favicon-48x48.png
Allow: /favicon-96x96.png
Allow: /favicon-192x192.png
Allow: /favicon-512x512.png
Allow: /apple-touch-icon.png
Allow: /favicon.svg
Allow: /site.webmanifest

User-agent: Googlebot-Image
Allow: /

User-agent: Bingbot
Allow: /

User-agent: Applebot
Allow: /

User-agent: Twitterbot
Allow: /

User-agent: facebookexternalhit
Allow: /

# Generative Engine Optimization (GEO) & AI Search Crawlers
User-agent: PerplexityBot
Allow: /

User-agent: GPTBot
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: Google-Extended
Allow: /

Sitemap: ${BASE_URL}/sitemap.xml
`;
}

function main() {
    const sitemap = generateSitemap();
    const robots = generateRobotsTxt();

    // 1. Output to dist/ (if it exists)
    if (fs.existsSync(DIST_DIR)) {
        fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), sitemap, 'utf-8');
        fs.writeFileSync(path.join(DIST_DIR, 'robots.txt'), robots, 'utf-8');
        console.log(`✅ sitemap.xml & robots.txt generated in ${DIST_DIR}`);
    }

    // 2. Output to public/ (so it is committed to repository and copied automatically by Vite)
    if (fs.existsSync(PUBLIC_DIR)) {
        fs.writeFileSync(path.join(PUBLIC_DIR, 'sitemap.xml'), sitemap, 'utf-8');
        fs.writeFileSync(path.join(PUBLIC_DIR, 'robots.txt'), robots, 'utf-8');
        console.log(`✅ sitemap.xml & robots.txt generated in ${PUBLIC_DIR}`);
    }
}

main();
