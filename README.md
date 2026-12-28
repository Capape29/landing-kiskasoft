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
