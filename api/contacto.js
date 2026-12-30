import { plantillaContacto, plantillaConfirmacion } from '../src/plantilla-contacto.js';
import { createHash } from 'node:crypto';

const intentos = new Map();
const email = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/;
const respuesta = (status, datos = {}) => Response.json(datos, {
	status, headers: { 'Cache-Control': 'no-store' },
});

// Límite por instancia. En Vercel solo confiamos en la IP que establece la plataforma.
function excedeLimite(ip) {
	const ahora = Date.now();
	if (intentos.size >= 1000) {
		for (const [clave, valor] of intentos) {
			if (valor.hasta <= ahora) intentos.delete(clave);
		}
	}
	const actual = intentos.get(ip);
	if (!actual || actual.hasta <= ahora) {
		if (intentos.size >= 1000) return true;
		intentos.set(ip, { hasta: ahora + 60000, cantidad: 1 });
		return false;
	}
	return ++actual.cantidad > 5;
}

export async function contacto(request, env, enviar = fetch) {
	const prueba = Boolean(env.CONTACT_TEST_TO_EMAIL && env.CONTACT_TEST_API_KEY);
	const clave = prueba ? env.CONTACT_TEST_API_KEY : env.RESEND_API_KEY;
	const desde = prueba ? 'onboarding@resend.dev' : env.CONTACT_FROM_EMAIL;
	const para = prueba ? env.CONTACT_TEST_TO_EMAIL : env.CONTACT_TO_EMAIL;
	const produccion = env.VERCEL_ENV === 'production' || env.VERCEL_TARGET_ENV === 'production';
	const habilitado = Boolean(clave && desde && para && email.test(desde) && email.test(para)
		&& (prueba || !produccion || (para === 'contacto@kiskasoft.com' && !desde.toLowerCase().endsWith('@resend.dev'))));

	if (request.method === 'GET') return respuesta(200, { habilitado, prueba, plantilla: 'contacto-v2' });
	if (request.method !== 'POST') return respuesta(405);
	if (!habilitado) return respuesta(503);
	if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') return respuesta(415);
	const origen = request.headers.get('origin');
	if (origen && origen !== new URL(request.url).origin) return respuesta(403);
	if (Number(request.headers.get('content-length')) > 16384) return respuesta(413);

	let datos;
	try {
		const cuerpo = await request.text();
		if (Buffer.byteLength(cuerpo) > 16384) return respuesta(413);
		datos = JSON.parse(cuerpo);
	} catch {
		return respuesta(400);
	}

	if (!datos || datos.sitio || datos['autorizacion-datos'] !== 'on') return respuesta(400);
	if (prueba !== (datos.prueba === 'on')) return respuesta(400);
	const { nombre, organizacion = '', correo, mensaje } = datos;
	if (![nombre, organizacion, correo, mensaje].every(v => typeof v === 'string')
		|| !nombre.trim() || nombre.length > 100 || organizacion.length > 100
		|| /[\r\n]/.test(nombre + organizacion) || correo.length > 254 || !email.test(correo)
		|| !mensaje.trim() || mensaje.length > 1500) return respuesta(400);

	const ip = env.VERCEL ? request.headers.get('x-forwarded-for') : 'local';
	if (excedeLimite(ip)) return respuesta(429);

	const plantilla = plantillaContacto({ nombre: nombre.trim(), organizacion: organizacion.trim(), correo, mensaje: mensaje.trim() });
	const referencia = createHash('sha256').update(plantilla.text).digest('hex').slice(0, 10).toUpperCase();
	async function enviarCorreo(contenido, timeout) {
		const body = JSON.stringify({ from: 'Kiskasoft <' + desde + '>', ...contenido });
		const resultado = await enviar('https://api.resend.com/emails', {
			method: 'POST',
			headers: {
				Authorization: 'Bearer ' + clave,
				'Content-Type': 'application/json',
				'Idempotency-Key': createHash('sha256').update(body).digest('hex'),
			},
			body, signal: AbortSignal.timeout(timeout),
		});
		if (!resultado.ok || !(await resultado.json())?.id) throw new Error('Envío sin confirmar');
	}

	try {
		await enviarCorreo({
			to: [para],
			reply_to: correo,
			subject: (prueba ? '[Prueba] ' : '') + 'Nueva solicitud de proyecto #' + referencia + ' | Kiskasoft',
			...plantilla,
		}, 10000);
	} catch {
		return respuesta(502);
	}

	if (env.CONTACT_CONFIRMATION_ENABLED !== 'true' || desde.toLowerCase().endsWith('@resend.dev')
		|| para !== 'contacto@kiskasoft.com') return respuesta(200, { ok: true });

	try {
		await enviarCorreo({
			to: [correo],
			reply_to: para,
			subject: '¡Recibimos tu solicitud! #' + referencia + ' | Kiskasoft',
			...plantillaConfirmacion(nombre.trim(), referencia),
		}, 5000);
		return respuesta(200, { ok: true, referencia, confirmacion: true });
	} catch {
		console.warn('Confirmación al cliente sin verificar. Referencia:', referencia);
		return respuesta(200, { ok: true, referencia, confirmacion: false });
	}
}

export default {
	fetch(request) {
		return contacto(request, process.env);
	},
};
