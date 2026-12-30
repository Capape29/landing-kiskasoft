import { readFileSync } from 'node:fs';

const logo = readFileSync('src/isotipo-correo.png').toString('base64');
const fechaColombia = new Intl.DateTimeFormat('es-CO', {
	timeZone: 'America/Bogota', day: 'numeric', month: 'long', year: 'numeric',
	hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

function escapar(texto) {
	return texto.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

export function plantillaContacto({ nombre, organizacion, correo, mensaje }, ahora = new Date()) {
	const fecha = fechaColombia.format(ahora) + ' · Hora de Colombia';
	const permiso = 'El contacto autorizó el tratamiento de sus datos para responder a esta solicitud.';
	const destino = 'mailto:' + encodeURIComponent(correo).replace('%40', '@') + '?subject=Re%3A%20Solicitud%20de%20proyecto%20%7C%20Kiskasoft';
	const text = [
		'Kiskasoft · Nueva solicitud de proyecto', fecha, '',
		'Nombre: ' + nombre,
		...(organizacion ? ['Empresa: ' + organizacion] : []),
		'Correo: ' + correo, '', 'Mensaje', mensaje, '', permiso,
	].join('\n');

	return componer({
		text, fecha, permiso, titulo: 'Nueva solicitud de proyecto',
		avance: `${escapar(nombre)}${organizacion ? ' · ' + escapar(organizacion) : ''} envió una consulta desde la web de Kiskasoft.`,
		contenido: `
	<p style="margin:0 0 6px;color:#5a321d;font:italic 15px Cambria,Georgia,serif">// Contacto</p>
	<h2 style="margin:0;font-size:22px;line-height:1.3">${escapar(nombre)}</h2>
	${organizacion ? '<p style="margin:4px 0;font-size:17px">' + escapar(organizacion) + '</p>' : ''}
	<p style="margin:5px 0 24px;font-size:16px"><a style="color:#00002b;text-decoration:underline" href="${destino}">${escapar(correo)}</a></p>
	<h2 style="margin:0 0 10px;font-size:19px">Mensaje</h2>
	<div style="padding:16px;border-left:4px solid #fed020;background:#faf6ee;font:17px/1.55 Cambria,Georgia,serif">${escapar(mensaje).replace(/\r?\n/g, '<br>')}</div>
	<table role="presentation" cellspacing="0" cellpadding="0" style="margin-top:24px"><tr>
	<td bgcolor="#fed020" style="border:1px solid #00002b;border-radius:24px">
	<a href="${destino}" style="display:block;padding:12px 22px;color:#00002b;font-size:16px;font-weight:bold;text-decoration:none">Responder al contacto →</a>
	</td></tr></table>`,
	});
}

export function plantillaConfirmacion(nombre, referencia) {
	// Evitar que el formulario permita enviar enlaces o texto libre a terceros.
	const primero = nombre.split(/\s+/)[0];
	const saludo = /^[\p{L}\p{M}'’-]{1,35}$/u.test(primero) ? 'Hola, ' + primero + '.' : 'Hola.';
	const titulo = '¡Recibimos tu solicitud!';
	const fecha = 'Referencia #' + referencia;
	const avance = 'Gracias por contactar a Kiskasoft. Nuestro equipo revisará tu solicitud y te escribirá para acordar los siguientes pasos.';
	const respuesta = 'Si quieres compartir más información, responde a este correo e incluye tu referencia.';
	const permiso = 'Si no hiciste esta solicitud, puedes ignorar este mensaje.';
	const firma = 'Equipo Kiskasoft · Bucaramanga, Santander, Colombia';
	return componer({
		titulo, fecha, avance, permiso,
		text: [titulo, fecha, saludo, avance, respuesta, firma, permiso].join('\n\n'),
		contenido: `<p style="margin:0;font-size:20px;font-weight:bold">${escapar(saludo)}</p>
		<p style="font:17px/1.55 Cambria,Georgia,serif">${avance}</p>
		<p style="font:17px/1.55 Cambria,Georgia,serif">${respuesta}</p>
		<p style="margin:24px 0 0;padding-left:12px;border-left:4px solid #fed020;font-size:16px"><strong>Equipo Kiskasoft</strong><br>Bucaramanga, Santander, Colombia</p>`,
	});
}

function componer({ text, titulo, fecha, avance, contenido, permiso }) {
	const html = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;background:#f2ece0;color:#00002b;font-family:Carlito,Calibri,Arial,sans-serif">
<div style="display:none;max-height:0;overflow:hidden">${avance}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f2ece0">
<tr><td align="center" style="padding:20px 10px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;table-layout:fixed;background:#fdfcfa;border-radius:16px;overflow:hidden;color:#00002b">
<tr><td style="padding:16px 24px;border-bottom:4px solid #fed020">
	<table role="presentation" cellspacing="0" cellpadding="0"><tr>
	<td><img src="cid:kiskasoft" width="44" height="44" alt="" style="display:block"></td>
	<td style="padding-left:10px;font-size:21px;font-weight:bold;letter-spacing:1px">KISKASOFT</td>
	</tr></table>
</td></tr>
<tr><td style="background:#00002b;color:#fdfcfa;padding:22px 24px">
	<h1 style="margin:0;font-size:26px;line-height:1.2">${titulo}</h1>
	<p style="margin:8px 0 0;font-size:14px;line-height:1.5;color:#fed020">${fecha}</p>
</td></tr>
<tr><td style="padding:24px;overflow-wrap:anywhere;word-break:break-word">
	${contenido}
</td></tr>
<tr><td style="padding:16px 24px;border-top:1px solid #d8d1c4;color:#554f5e;font:14px/1.5 Cambria,Georgia,serif">${permiso}</td></tr>
</table></td></tr></table></body></html>`;

	return { text, html, attachments: [{ filename: 'kiskasoft.png', content: logo, content_id: 'kiskasoft' }] };
}
