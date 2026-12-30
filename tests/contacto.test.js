import test from 'node:test';
import assert from 'node:assert/strict';
import { contacto } from '../api/contacto.js';

const env = {
	RESEND_API_KEY: 'clave-ficticia',
	CONTACT_FROM_EMAIL: 'onboarding@resend.dev',
	CONTACT_TO_EMAIL: 'cuenta@example.org',
};
const datos = {
	nombre: 'Ana', correo: 'ana@example.org', mensaje: 'A & B <datos>',
	'autorizacion-datos': 'on',
};
const url = 'http://localhost:4321/api/contacto';
const post = (cambios = {}) => new Request(url, {
	method: 'POST',
	headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:4321' },
	body: JSON.stringify({ ...datos, ...cambios }),
});
const ok = async () => Response.json({ id: 'simulado' });

test('configuración y restricciones en producción', async () => {
	const disponible = async config => (await (await contacto(new Request(url), config, ok)).json()).habilitado;
	assert.equal(await disponible({}), false);
	assert.equal(await disponible(env), true);
	const prod = { ...env, VERCEL_ENV: 'production' };
	assert.equal(await disponible(prod), false);
	prod.CONTACT_TO_EMAIL = 'contacto@kiskasoft.com';
	assert.equal(await disponible(prod), false);
	prod.CONTACT_FROM_EMAIL = 'formulario@notificaciones.kiskasoft.com';
	assert.equal(await disponible(prod), true);
	assert.equal((await contacto(post(), {}, ok)).status, 503);
});

test('rechaza datos no válidos, campo trampa y solicitudes externas', async () => {
	for (const caso of [{ sitio: 'spam' }, { 'autorizacion-datos': '' }, { correo: 'a@b.com\nBcc: a@b.com' },
		{ mensaje: '   ' }, { mensaje: 'a'.repeat(1501) }, { nombre: 1 }]) {
		assert.equal((await contacto(post(caso), env, ok)).status, 400);
	}
	const externa = post();
	externa.headers.set('origin', 'https://example.com');
	assert.equal((await contacto(externa, env, ok)).status, 403);
});

test('destinatario fijo, respuesta al visitante, HTML escapado y reintentos idénticos', async () => {
	const llamadas = [];
	const simular = async (destino, opciones) => {
		llamadas.push({ destino, ...opciones });
		return ok();
	};
	for (let i = 0; i < 2; i++) {
		const respuesta = await contacto(post({ to: 'otro@example.org' }), env, simular);
		assert.deepEqual(await respuesta.json(), { ok: true });
	}
	const [a, b] = llamadas;
	assert.equal(a.destino, 'https://api.resend.com/emails');
	assert.equal(a.headers['Idempotency-Key'], b.headers['Idempotency-Key']);
	const payload = JSON.parse(a.body);
	assert.deepEqual(payload.to, [env.CONTACT_TO_EMAIL]);
	assert.equal(payload.reply_to, datos.correo);
	assert.match(payload.html, /A &amp; B &lt;datos&gt;/);
	assert.ok(!payload.text.includes('Empresa:'));
});

test('solo confirma cuando Resend acepta el mensaje', async () => {
	for (const simular of [async () => new Response(null, { status: 403 }), async () => { throw Error(); }]) {
		assert.equal((await contacto(post(), env, simular)).status, 502);
	}
});

test('limita a cinco intentos por minuto en la misma instancia', async () => {
	const config = { ...env, VERCEL: '1' };
	for (let i = 0; i < 6; i++) {
		const peticion = post();
		peticion.headers.set('x-forwarded-for', '192.0.2.1');
		assert.equal((await contacto(peticion, config, ok)).status, i < 5 ? 200 : 429);
	}
});

test('plantilla con fecha de Bogotá, imagen integrada y respuesta al contacto', async () => {
	const { plantillaContacto } = await import('../src/plantilla-contacto.js');
	const { html, text, attachments } = plantillaContacto({
		nombre: 'Ana <X>', organizacion: 'Uno & Dos', correo: 'ana+web@example.org', mensaje: 'Hola\nSegunda línea',
	}, new Date('2026-12-31T01:15:00Z'));
	assert.match(text, /30 de diciembre de 2026.*20:15/);
	assert.match(html, /Hola<br>Segunda línea/);
	assert.match(html, /Uno &amp; Dos/);
	assert.match(html, /Ana &lt;X&gt;/);
	assert.match(html, /mailto:ana%2Bweb@example.org/);
	assert.ok(html.includes('cid:' + attachments[0].content_id));
	assert.equal(attachments[0].content.slice(0, 8), 'iVBORw0K');
});

const corporativo = {
	...env, VERCEL: '1', VERCEL_ENV: 'production',
	CONTACT_FROM_EMAIL: 'formulario@notificaciones.kiskasoft.com',
	CONTACT_TO_EMAIL: 'contacto@kiskasoft.com',
	CONTACT_CONFIRMATION_ENABLED: 'true',
};

async function simularSolicitud(config, errorEn = 0) {
	const mensajes = [];
	const solicitud = post();
	solicitud.headers.set('x-forwarded-for', '192.0.2.' + (10 + errorEn));
	const resultado = await contacto(solicitud, config, async (_, opciones) => {
		mensajes.push(JSON.parse(opciones.body));
		return mensajes.length === errorEn ? new Response(null, { status: 500 }) : ok();
	});
	return { mensajes, status: resultado.status, salida: await resultado.json() };
}

test('no confirma con opción apagada ni con remitente de prueba', async () => {
	for (const config of [
		{ ...corporativo, CONTACT_CONFIRMATION_ENABLED: 'false' },
		{ ...corporativo, VERCEL_ENV: 'preview', CONTACT_FROM_EMAIL: env.CONTACT_FROM_EMAIL },
	]) {
		const { mensajes, salida } = await simularSolicitud(config);
		assert.equal(mensajes.length, 1);
		assert.deepEqual(salida, { ok: true });
	}
});

test('el cliente recibe la misma referencia y puede responder al equipo', async () => {
	const { mensajes, salida } = await simularSolicitud(corporativo);
	assert.equal(mensajes.length, 2);
	assert.equal(salida.confirmacion, true);
	assert.ok(mensajes.every(m => m.subject.includes('#' + salida.referencia)));
	assert.deepEqual(mensajes[1].to, [datos.correo]);
	assert.equal(mensajes[1].reply_to, corporativo.CONTACT_TO_EMAIL);
	assert.ok(mensajes[1].html.includes('Hola, Ana.'));
	assert.ok(!mensajes[1].text.includes(datos.mensaje));
});

test('un fallo interno detiene el envío y un fallo de confirmación conserva la referencia', async () => {
	const fallo = await simularSolicitud(corporativo, 1);
	assert.equal(fallo.status, 502);
	assert.equal(fallo.mensajes.length, 1);
	const parcial = await simularSolicitud(corporativo, 2);
	assert.equal(parcial.salida.ok, true);
	assert.equal(parcial.salida.confirmacion, false);
	assert.ok(parcial.salida.referencia);
});

test('modo temporal en producción con aviso, destinatario fijo y sin confirmaciones', async () => {
	const config = { ...corporativo, CONTACT_TEST_API_KEY: 'simulada', CONTACT_TEST_TO_EMAIL: env.CONTACT_TO_EMAIL };
	const estado = await (await contacto(new Request(url), config, ok)).json();
	assert.equal(estado.prueba, true);
	assert.ok(!JSON.stringify(estado).includes(env.CONTACT_TO_EMAIL));
	assert.equal((await contacto(post(), config, ok)).status, 400);
	const envios = [];
	const solicitud = post({ prueba: 'on', to: 'otro@example.org' });
	solicitud.headers.set('x-forwarded-for', '192.0.2.90');
	const resultado = await contacto(solicitud, config, async (_, opciones) => {
		envios.push(JSON.parse(opciones.body));
		return ok();
	});
	assert.equal(resultado.status, 200);
	assert.equal(envios.length, 1);
	assert.deepEqual(envios[0].to, [env.CONTACT_TO_EMAIL]);
	assert.match(envios[0].from, /onboarding@resend.dev/);
	assert.match(envios[0].subject, /Prueba/);
	assert.equal((await contacto(post({ prueba: 'on' }), corporativo, ok)).status, 400);
});
