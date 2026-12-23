/*
 * Copyright (c) 2024-2026. Frank-Peter Andrä
 * All rights reserved.
 */

import * as fs from 'node:fs';

import { productionRoutes } from './routes.ts';

const routes = productionRoutes();

// Generate sitemap.xml
let sitemapContent = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
`;

routes.forEach((route) => {
	sitemapContent += `
  <url>
    <loc>https:/frankpeterandrae.de/${route}</loc>
    <lastmod>${new Date().toISOString().split('T')[0]}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
  `;
});

sitemapContent += `</urlset>`;

fs.mkdirSync('./dist/production', { recursive: true });
fs.writeFileSync('./dist/production/sitemap.xml', sitemapContent.trim());
console.log('sitemap.xml has been generated.');
