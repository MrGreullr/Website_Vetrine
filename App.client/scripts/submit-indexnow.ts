#!/usr/bin/env node
/**
 * Instant Search Engine Indexing via IndexNow Protocol.
 * Supported by Microsoft Bing, Yandex, Seznam, Naver, and search engines.
 *
 * Usage: npx tsx scripts/submit-indexnow.ts
 */

const HOST = 'example.com';
const KEY = '5db2383849314eb3a155ebc0f64c679a';
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;

const URL_LIST = [
    `https://${HOST}/`,
    `https://${HOST}/residences`,
    `https://${HOST}/residences/1`,
    `https://${HOST}/about`,
    `https://${HOST}/actualites`,
    `https://${HOST}/contact`
];

async function submitIndexNow(): Promise<void> {
    const payload = {
        host: HOST,
        key: KEY,
        keyLocation: KEY_LOCATION,
        urlList: URL_LIST
    };

    console.log(`Submitting ${URL_LIST.length} URLs to IndexNow for immediate crawl...`);

    const endpoints = [
        'https://api.indexnow.org/indexnow',
        'https://www.bing.com/indexnow'
    ];

    for (const endpoint of endpoints) {
        try {
            const response = await fetch(endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json; charset=utf-8'
                },
                body: JSON.stringify(payload)
            });

            if (response.ok || response.status === 200 || response.status === 202) {
                console.log(`IndexNow Submission to ${endpoint} succeeded (HTTP ${response.status})`);
            } else {
                const text = await response.text().catch(() => '');
                console.warn(`IndexNow Submission to ${endpoint} returned HTTP ${response.status}: ${text}`);
            }
        } catch (error) {
            console.error(`Failed to submit to ${endpoint}:`, error);
        }
    }
}

submitIndexNow().catch((err) => {
    console.error('IndexNow execution error:', err);
});
