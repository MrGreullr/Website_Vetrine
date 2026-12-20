const fs = require('fs');
const path = require('path');

const clientDir = path.resolve(__dirname, '..');
const pagesDir = path.join(clientDir, 'src', 'Pages');

function walk(dir) {
    let results = [];
    const list = fs.readdirSync(dir);
    list.forEach(file => {
        const fullPath = path.join(dir, file);
        const stat = fs.statSync(fullPath);
        if (stat && stat.isDirectory()) {
            results = results.concat(walk(fullPath));
        } else if (file.endsWith('.tsx')) {
            results.push(fullPath);
        }
    });
    return results;
}

const files = walk(pagesDir);
console.log(`Auditing ${files.length} tsx files for SEO quality...`);

const missingAlt = [];
const h1Counts = {};
const emptyLinks = [];

files.forEach(f => {
    const content = fs.readFileSync(f, 'utf8');
    const rel = path.relative(pagesDir, f);
    
    // Check <img> tags without alt
    const imgMatches = content.match(/<img[^>]*>/g) || [];
    imgMatches.forEach(img => {
        if (!img.includes('alt=') || img.includes('alt=""')) {
            missingAlt.push({ file: rel, tag: img.slice(0, 80) });
        }
    });

    // Check <h1> tags
    const h1Matches = content.match(/<h1[^>]*>/g) || [];
    if (h1Matches.length > 0) {
        h1Counts[rel] = h1Matches.length;
    }

    // Check empty or anchor '#' links
    const linkMatches = content.match(/href=["']#["']/g) || [];
    if (linkMatches.length > 0) {
        emptyLinks.push({ file: rel, count: linkMatches.length });
    }
});

console.log('\n=== H1 AUDIT (Files with <h1>) ===');
console.table(Object.entries(h1Counts).map(([file, count]) => ({ file, count })));

console.log('\n=== MISSING OR EMPTY ALT AUDIT ===');
if (missingAlt.length === 0) {
    console.log('✅ None! All <img> tags have alt attributes.');
} else {
    console.table(missingAlt);
}

console.log('\n=== DUMMY HREF="#" AUDIT ===');
if (emptyLinks.length === 0) {
    console.log('✅ None! No dummy href="#" found.');
} else {
    console.table(emptyLinks);
}
