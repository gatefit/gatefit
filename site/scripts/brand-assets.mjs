// GATEFIT-H27: render the committed brand SVGs in site/brand/ into site/public/.
//   node scripts/brand-assets.mjs           write favicon.svg, favicon-32.png, favicon.ico,
//                                           apple-touch-icon.png, og.png
//   node scripts/brand-assets.mjs --check   re-render in memory, exit 1 if any file drifted.
//   A .png may differ by at most 16 pixels, each channel by at most 1. That is
//   the darwin/linux libvips gap on og.png. A real SVG change still fails.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const site = join(dirname(fileURLToPath(import.meta.url)), '..');
const brand = (f) => readFileSync(join(site, 'brand', f));
const check = process.argv.includes('--check');

// Render well above the target size, then downsample, so 16px and 32px stay crisp.
async function png(svg, size, height = size) {
	return sharp(svg, { density: 72 * 8 })
		.resize(size, height, { kernel: 'lanczos3' })
		.png({ compressionLevel: 9, adaptiveFiltering: false })
		.toBuffer();
}

// ICO with PNG frames (Vista+); every browser that asks for /favicon.ico reads these.
function ico(frames) {
	const head = Buffer.alloc(6 + frames.length * 16);
	head.writeUInt16LE(0, 0);
	head.writeUInt16LE(1, 2);
	head.writeUInt16LE(frames.length, 4);
	let offset = head.length;
	frames.forEach(({ size, data }, i) => {
		const e = 6 + i * 16;
		head[e] = size;
		head[e + 1] = size;
		head.writeUInt16LE(1, e + 4);
		head.writeUInt16LE(32, e + 6);
		head.writeUInt32LE(data.length, e + 8);
		head.writeUInt32LE(offset, e + 12);
		offset += data.length;
	});
	return Buffer.concat([head, ...frames.map((f) => f.data)]);
}

// darwin and linux libvips disagree by a few edge pixels on the large card.
const PNG_PIXEL_SLACK = 16;

async function pngPixelDelta(committed, rendered) {
	let left;
	let right;
	try {
		[left, right] = await Promise.all([
			sharp(committed).ensureAlpha().raw().toBuffer({ resolveWithObject: true }),
			sharp(rendered).ensureAlpha().raw().toBuffer({ resolveWithObject: true }),
		]);
	} catch {
		return null;
	}
	if (
		left.info.width !== right.info.width ||
		left.info.height !== right.info.height ||
		left.info.channels !== right.info.channels ||
		left.data.length !== right.data.length
	) {
		return null;
	}
	const channels = left.info.channels;
	let changed = 0;
	for (let i = 0; i < left.data.length; i += channels) {
		let pixelChanged = false;
		for (let c = 0; c < channels; c++) {
			const delta = Math.abs(left.data[i + c] - right.data[i + c]);
			if (delta > 1) return null;
			if (delta === 1) pixelChanged = true;
		}
		if (pixelChanged) changed++;
	}
	if (changed > PNG_PIXEL_SLACK) return null;
	return changed;
}

const favicon = brand('favicon.svg');
const [f16, f32] = await Promise.all([png(favicon, 16), png(favicon, 32)]);
const outputs = {
	'favicon.svg': favicon,
	'favicon-32.png': f32,
	'favicon.ico': ico([{ size: 16, data: f16 }, { size: 32, data: f32 }]),
	'apple-touch-icon.png': await png(favicon, 180),
	'og.png': await png(brand('og.svg'), 1200, 630),
};

let drift = 0;
for (const [name, buf] of Object.entries(outputs)) {
	const file = join(site, 'public', name);
	if (!check) {
		writeFileSync(file, buf);
		console.log(`brand: wrote public/${name} (${buf.length} bytes)`);
		continue;
	}
	let cur;
	try {
		cur = readFileSync(file);
	} catch {
		cur = Buffer.alloc(0);
	}
	if (!cur.equals(buf)) {
		const pixelDelta = name.endsWith('.png') ? await pngPixelDelta(cur, buf) : null;
		if (pixelDelta !== null) {
			if (pixelDelta > 0) {
				console.log(`brand: public/${name} differs by ${pixelDelta} pixel(s) at channel delta 1; accepted`);
			}
			continue;
		}
		drift++;
		console.error(`brand: public/${name} drifted (${cur.length} committed vs ${buf.length} rendered bytes); run npm run brand`);
	}
}
if (check) {
	if (drift) process.exit(1);
	console.log('brand: public/ matches site/brand/');
}
