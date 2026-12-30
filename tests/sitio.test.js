import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';

const leer = ruta => readFileSync('dist/' + ruta, 'utf8');
const inicio = leer('index.html');
const error = leer('404.html');
const dominio = 'https://kiskasoft.com/';

test('la animación de metodología conserva su línea de tiempo en el CSS publicado', () => {
	const css = [...inicio.matchAll(/href="\/(\_astro\/[^"]+\.css)"/g)]
		.map(([, archivo]) => leer(archivo)).join('\n');
	const regla = css.split('}').find(bloque => /animation-name:\s*grow-line\b/.test(bloque));
	assert.ok(regla, 'Falta la animación grow-line en el CSS compilado');
	assert.match(regla, /animation-timeline:\s*view\(\)/);
});

test('las dos páginas tienen idioma, título y un solo encabezado principal', () => {
	for (const html of [inicio, error]) {
		assert.match(html, /<html lang="es"/);
		assert.match(html, /<title>[^<]+<\/title>/);
		assert.equal(html.match(/<h1\b/g)?.length, 1);
		assert.match(html, /content-security-policy/i);
	}
	assert.match(error, /name="robots" content="noindex"/);
	assert.match(error, /href="\/#contacto"/);
});

test('los destinos internos son únicos y los recursos locales existen', () => {
	const ids = [...inicio.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
	assert.equal(new Set(ids).size, ids.length);
	for (const html of [inicio, error]) {
		for (const [, valor] of html.matchAll(/\s(?:src|href)="([^"]+)"/g)) {
			const url = new URL(valor, dominio);
			if (url.origin !== new URL(dominio).origin) continue;
			if (url.hash) assert.ok(ids.includes(url.hash.slice(1)), valor);
			assert.ok(existsSync('dist' + url.pathname), valor);
		}
		for (const [img] of html.matchAll(/<img\b[^>]*>/g)) {
			assert.match(img, /\salt\b/);
			assert.match(img, /\swidth=/);
			assert.match(img, /\sheight=/);
		}
	}
});

test('la URL canónica, los datos estructurados y la imagen social son coherentes', () => {
	assert.ok(inicio.includes('rel="canonical" href="' + dominio + '"'));
	assert.ok(leer('robots.txt').includes(dominio + 'sitemap.xml'));
	assert.ok(leer('sitemap.xml').includes('<loc>' + dominio + '</loc>'));
	const org = JSON.parse(inicio.match(/<script type="application\/ld\+json">([\s\S]+?)<\/script>/)[1]);
	assert.equal(org.url, dominio);
	assert.ok(existsSync('dist' + new URL(org.logo).pathname));
	const imagen = inicio.match(/property="og:image" content="([^"]+)"/)[1];
	const png = readFileSync('dist' + new URL(imagen).pathname);
	assert.equal(png.readUInt32BE(16), 1200);
	assert.equal(png.readUInt32BE(20), 630);
});

test('se publican las imágenes adaptables sin originales ni archivos de entorno', () => {
	assert.equal(inicio.match(/srcset="[^"]+480w[^"]+800w[^"]+1280w"/g)?.length, 3);
	for (const archivo of readdirSync('dist', { recursive: true })) {
		assert.doesNotMatch(archivo, /(^|[\\/])\.env|servicio-.*\.jpeg$|julian-lizcano\.png$/);
	}
});
