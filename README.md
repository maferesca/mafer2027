# Mafer 2027

Una app para tener la organización del día a día en un solo lugar. La estamos construyendo como **PWA**: una web que se podrá agregar a la pantalla de inicio del iPhone.

## Qué hay por ahora

Ya tenemos la base con React, TypeScript y Vite, una pantalla de inicio, navegación inferior y el listado de módulos. El diseño usa fondos claros, rosa y rojo vino.

Por ahora las pantallas son el punto de partida: todavía no guardan datos. La instalación como PWA, el modo sin conexión y los respaldos se irán sumando durante el desarrollo.

## Cómo correrla

Necesitas Node.js 24 (también está indicado en `.nvmrc`) y npm. Desde la carpeta del proyecto:

```sh
npm ci
npm run dev
```

La app arranca en el puerto 3000. No hace falta configurar un `.env` para esta base.

Si trabajas en Cloud y npm no puede escribir en su caché, usa esto antes de instalar:

```sh
export npm_config_cache=/workspace/.cache/npm
```

Otros comandos útiles:

```sh
npm run typecheck  # Revisa los tipos
npm run build      # Revisa los tipos y genera dist/
npm run preview    # Sirve la compilación para revisarla localmente
```

`preview` no publica la app. Todavía no hay una suite de pruebas automatizadas en el repo; la añadiremos junto con las funciones de datos.

## Cómo está organizado

```text
src/
  app/                # Pantalla principal y navegación
  components/         # Componentes compartidos
  features/           # Módulos de la app
  lib/                # Utilidades y futuro almacenamiento
  styles/             # Colores y estilos
public/               # Recursos estáticos
docs/
  product.md          # Funciones y navegación
  architecture.md     # Decisiones técnicas
  roadmap.md          # Próximos pasos de desarrollo
```

Cada módulo irá creciendo dentro de `src/features/` conforme lo implementemos.

## Lo que vamos a construir

La primera versión completa incluirá agenda, rutinas, hábitos, metas, proyectos, finanzas, universidad, idiomas, oportunidades, alimentación y organización del hogar. La IA llegará después.

La idea es guardar los datos en el dispositivo, sin inicio de sesión, y permitir exportar e importar respaldos. No habrá sincronización automática. Antes de usar datos reales necesitamos terminar y probar ese flujo: borrar los datos del navegador puede eliminar los registros locales.

Para instalarla en iPhone faltan el manifiesto, los iconos, el modo sin conexión y la publicación en HTTPS. Después validaremos el flujo de Safari → Compartir → Agregar a inicio.

Más detalles en [funciones](docs/product.md), [arquitectura](docs/architecture.md) y [plan de desarrollo](docs/roadmap.md).
