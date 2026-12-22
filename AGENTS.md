# AGENTS.md — Kiskasoft Landing Page

Este archivo es la fuente de verdad para todo el desarrollo futuro de la landing page de **Kiskasoft**.

## Objetivo del proyecto

Landing page institucional y corporativa de **Kiskasoft**, empresa de desarrollo de software a la medida, automatización de procesos y soluciones IoT ubicada en **Bucaramanga, Santander, Colombia**.

> **REGLA CRÍTICA:** NO vender ni enfocar la página en un producto SaaS. Es una página de empresa diseñada para generar credibilidad técnica y abrir la puerta a nuevos proyectos y alianzas estratégicas.

## Stack y restricciones técnicas

- **Framework:** Astro (HTML y CSS estático por defecto, sin JS innecesario en el cliente).
- **Estilos:** Tailwind CSS v4 (`@tailwindcss/vite` + `@import "tailwindcss";`) y variables CSS nativas en `src/styles/global.css`.
- **Diseño:** Mobile-first y responsive real desde `360px` de ancho.
- **Dependencias:** NO instalar librerías nuevas (sin React, GSAP, Framer Motion ni librerías de íconos). Usar CSS nativo y SVG inline cuando haga falta.
- **Idioma:** Español (`lang="es"`, contexto Colombia).

## Estructura exacta (8 secciones en orden)

Todos los componentes viven en `src/components/` y se renderizan en este orden dentro de `src/pages/index.astro`:

1. `Header.astro` — Logo, 4 enlaces internos (`Problemas`, `Servicios`, `Equipo`, `Cómo trabajamos`) y CTA `"Contáctanos"`.
2. `Hero.astro` — Identidad de empresa, propuesta de valor y 2 botones.
3. `Problemas.astro` — 3 dolores operativos que resolvemos.
4. `Servicios.astro` — Software a la medida, Automatización de procesos y Soluciones IoT.
5. `Equipo.astro` — Los 5 integrantes con rol y enlaces.
6. `Metodologia.astro` — Cómo trabajamos: 4 pasos.
7. `Contacto.astro` — Formulario corto + aviso de Tratamiento de Datos Personales (Ley 1581 de Colombia) + CTA.
8. `Footer.astro` — Correo corporativo, ubicación (`Bucaramanga, Santander, Colombia`), redes y `© 2026 Kiskasoft`.

## Reglas de animación

- Usar **CSS Scroll-Driven Animations** (`animation-timeline: view()`) **ÚNICAMENTE** en:
  - `Servicios.astro` (`reveal-up`)
  - `Metodologia.astro` (`grow-line`)
- Envolver siempre estas animaciones dentro de:
  - `@media (prefers-reduced-motion: no-preference)`
  - `@supports (animation-timeline: view())`
  para garantizar que el contenido nunca quede oculto en navegadores sin soporte o con reducción de movimiento activada.
- El resto de las secciones deben ser estáticas o usar únicamente transiciones CSS mínimas (como estados `hover`/`focus`).

## Sistema visual base

- La paleta corporativa, los tokens de color y los fondos alternables entre secciones consecutivas se definen en `src/styles/global.css`.
- Mantener contraste alto (mínimo AA), estética sobria de ingeniería y tecnología, y ritmo visual alternando fondos claros, suaves y oscuros sutiles.

## Comandos

```bash
npm run dev      # Servidor de desarrollo
npm run build    # Compilación estática a ./dist
npm run preview  # Vista previa del build generado
```
