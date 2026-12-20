import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import sharp from 'sharp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function generateFavicons() {
    const clientDir = path.resolve(__dirname, '..');
    const publicDir = path.resolve(clientDir, 'public');
    const distDir = path.resolve(clientDir, 'dist');
    const serverWwwrootDir = path.resolve(clientDir, '../App.Server/wwwroot');

    const sourceSvgPath = path.resolve(publicDir, 'logo.svg');

    if (!fs.existsSync(sourceSvgPath)) {
        console.error('Source SVG not found at', sourceSvgPath);
        process.exit(1);
    }

    const svgBuffer = fs.readFileSync(sourceSvgPath);

    const sizes = [
        { name: 'favicon-48x48.png', size: 48 },
        { name: 'favicon-96x96.png', size: 96 },
        { name: 'favicon-192x192.png', size: 192 },
        { name: 'favicon-512x512.png', size: 512 },
        { name: 'apple-touch-icon.png', size: 180 }
    ];

    const targetDirs = [publicDir];
    if (fs.existsSync(distDir)) targetDirs.push(distDir);
    if (fs.existsSync(serverWwwrootDir)) targetDirs.push(serverWwwrootDir);

    // Also update favicon.svg across target directories
    for (const dir of targetDirs) {
        fs.writeFileSync(path.join(dir, 'favicon.svg'), svgBuffer);
    }
    console.log('Updated favicon.svg');

    // 1. Generate PNGs (centered with fit: contain in square transparent canvas)
    for (const { name, size } of sizes) {
        const pngBuf = await sharp(svgBuffer)
            .resize(size, size, {
                fit: 'contain',
                background: { r: 0, g: 0, b: 0, alpha: 0 }
            })
            .png({ compressionLevel: 9 })
            .toBuffer();

        for (const dir of targetDirs) {
            fs.writeFileSync(path.join(dir, name), pngBuf);
        }
        console.log(`Generated ${name} (${size}x${size})`);
    }

    // 2. Generate multi-resolution favicon.ico (16, 32, 48)
    const icoSizes = [16, 32, 48];
    const icoPngBuffers = await Promise.all(
        icoSizes.map(s => sharp(svgBuffer).resize(s, s, {
            fit: 'contain',
            background: { r: 0, g: 0, b: 0, alpha: 0 }
        }).png().toBuffer())
    );

    const header = Buffer.alloc(6);
    header.writeUInt16LE(0, 0); // reserved
    header.writeUInt16LE(1, 2); // icon type
    header.writeUInt16LE(icoSizes.length, 4); // count

    let offset = 6 + (16 * icoSizes.length);
    const dirEntries: Buffer[] = [];

    for (let i = 0; i < icoSizes.length; i++) {
        const s = icoSizes[i];
        const pngBuf = icoPngBuffers[i];
        const entry = Buffer.alloc(16);
        entry.writeUInt8(s, 0); // width
        entry.writeUInt8(s, 1); // height
        entry.writeUInt8(0, 2); // palette
        entry.writeUInt8(0, 3); // reserved
        entry.writeUInt16LE(1, 4); // color planes
        entry.writeUInt16LE(32, 6); // bpp
        entry.writeUInt32LE(pngBuf.length, 8); // size
        entry.writeUInt32LE(offset, 12); // offset
        dirEntries.push(entry);
        offset += pngBuf.length;
    }

    const icoBuffer = Buffer.concat([header, ...dirEntries, ...icoPngBuffers]);

    for (const dir of targetDirs) {
        fs.writeFileSync(path.join(dir, 'favicon.ico'), icoBuffer);
    }
    console.log(`Generated favicon.ico (16x16, 32x32, 48x48) - size: ${icoBuffer.length} bytes`);

    // 3. Generate site.webmanifest
    const webmanifest = {
        name: "Enterprise Platform Boilerplate",
        short_name: "AppPlatform",
        icons: [
            {
                src: "/favicon-192x192.png",
                sizes: "192x192",
                type: "image/png"
            },
            {
                src: "/favicon-512x512.png",
                sizes: "512x512",
                type: "image/png"
            }
        ],
        theme_color: "#1F1B16",
        background_color: "#1F1B16",
        display: "standalone",
        start_url: "/"
    };

    const manifestContent = JSON.stringify(webmanifest, null, 2);
    for (const dir of targetDirs) {
        fs.writeFileSync(path.join(dir, 'site.webmanifest'), manifestContent, 'utf8');
    }
    console.log('Generated site.webmanifest');
}

generateFavicons().catch(err => {
    console.error('Favicon generation error:', err);
    process.exit(1);
});
