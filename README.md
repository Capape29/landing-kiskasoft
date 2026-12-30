# landing-kiskasoft

Página institucional de Kiskasoft desarrollada con Astro y Tailwind CSS.

## Cómo iniciar el proyecto en local

Necesitas Git, Node.js 22.23.4 o superior y npm.

1. Clona el repositorio y entra en la carpeta del proyecto. Si ya estás en ella, pasa al paso 2.

   ```bash
   git clone https://github.com/Capape29/landing-kiskasoft.git
   cd landing-kiskasoft
   ```

2. Instala las dependencias con las versiones fijadas en `package-lock.json`.

   ```bash
   npm ci
   ```

3. Inicia el servidor de desarrollo.

   ```bash
   npm run dev
   ```

4. Abre [http://localhost:4321](http://localhost:4321) en el navegador. Si el puerto está ocupado, usa la dirección que muestra Astro en la terminal.

Para detener el servidor, presiona `Ctrl+C`. En las siguientes sesiones, basta con ejecutar `npm run dev` desde la carpeta del proyecto.

## Vista previa de producción

Ejecuta estos comandos en orden para generar el sitio estático en `dist/` y revisarlo en local.

```bash
npm run build
npm run preview
```

## Verificación antes del despliegue

Ejecuta `npm run predeploy` para compilar el sitio y ejecutar las pruebas de contacto y de las páginas generadas. El comando no publica el proyecto ni envía correos. Las pruebas simulan también un error de confirmación y muestran una advertencia con una referencia ficticia.

- Las fotos originales están en `src/assets/`. Astro genera variantes WebP durante la compilación.
- El dominio canónico es `https://kiskasoft.com/`. Si cambia, revisa la configuración de Astro, los datos estructurados, robots, sitemap y pruebas. La tarjeta de enlaces está en `public/images/kiskasoft-social.png`.
- La política de seguridad del contenido se genera en Astro. Los encabezados de `vercel.json` se deben comprobar en el despliegue de Vercel. Verifica allí también una ruta inexistente y la vista previa al compartir el dominio definitivo.
- El [borrador de tratamiento de datos](docs/privacidad-borrador.md) queda fuera de la compilación. Cuando esté aprobado, publica el texto y enlázalo en el aviso de Contacto.

## Formulario de contacto

En desarrollo, `npm run dev` sirve la misma función `/api/contacto` que usa Vercel. La vista previa estática de Astro no ejecuta funciones. Si la función no está disponible o falta configuración, el botón prepara un borrador en el cliente de correo.

### Pruebas locales con Resend

1. Si no existe `.env`, copia `.env.example` como `.env` en la raíz del proyecto.
2. Guarda una clave de Resend con permiso de envío en `RESEND_API_KEY`. No uses el prefijo `PUBLIC_` ni subas credenciales a Git.
3. Mantén `CONTACT_FROM_EMAIL=onboarding@resend.dev` y configura `CONTACT_TO_EMAIL` con el correo de la cuenta personal de Resend.
4. Reinicia `npm run dev`. Abre la sección Contacto y comprueba que aparece «Enviar mensaje». Usa datos ficticios. Al enviar el formulario se genera un correo real.

Para probar sin enviar correos ni usar credenciales, ejecuta `node tests/contacto.test.js`. Las pruebas sustituyen la API de Resend por respuestas simuladas.

### Producción en Vercel

Verifica `notificaciones.kiskasoft.com` en Resend. Configura los registros DNS indicados para ese subdominio y conserva los MX de Zoho del dominio principal. Puedes mantener tu cuenta de Resend y crear una clave de envío limitada al subdominio verificado.

En las variables de entorno de **Production** configura `RESEND_API_KEY`, `CONTACT_FROM_EMAIL=formulario@notificaciones.kiskasoft.com` y `CONTACT_TO_EMAIL=contacto@kiskasoft.com`. Activa las variables de sistema de Vercel para identificar el entorno de producción y vuelve a desplegar. No copies la configuración personal de pruebas a producción.

El servidor fija el destinatario y usa el correo del visitante como dirección de respuesta. La confirmación indica que Resend aceptó la solicitud. Comprueba la entrega en Resend y en Zoho. El límite de cinco intentos por minuto por IP se aplica por instancia, sin almacenamiento compartido.

### Confirmación automática al visitante

Por defecto, `CONTACT_CONFIRMATION_ENABLED=false` mantiene únicamente la notificación al equipo. Cuando Resend haya verificado el dominio y esté configurado el destinatario `contacto@kiskasoft.com`, cambia la variable a `true` en Vercel y vuelve a desplegar. El remitente de prueba de Resend no permite activar esta función.

La confirmación se solicita después de que Resend acepte la notificación al equipo. Ambos correos comparten la referencia. Si falla el segundo envío, el formulario conserva la referencia y avisa al visitante. Para desactivar las confirmaciones, vuelve a establecer la variable en `false` y despliega de nuevo.

### Modo temporal de pruebas en la URL pública

Solo para pruebas con datos ficticios. Si se definen ambas variables sensibles `CONTACT_TEST_API_KEY` y `CONTACT_TEST_TO_EMAIL`, se utiliza el remitente de pruebas de Resend y la cuenta asociada como único destinatario. El formulario muestra un aviso y exige aceptarlo. No envía confirmaciones al visitante.

Para salir de este modo, elimina las dos variables de prueba de Production y vuelve a desplegar. Sin una clave corporativa configurada, el formulario vuelve al borrador de correo.
