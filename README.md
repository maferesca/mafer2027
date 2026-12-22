# Mafer 2027

Aplicación personal para organizar días, hábitos, metas, proyectos y finanzas sin perder el historial. Diseñada para iPhone como **PWA**, sin cuenta y con almacenamiento local. Nombre elegido: **Mafer 2027**.

## Estado actual

Base React + TypeScript + Vite, pantalla inicial adaptable, navegación inferior y catálogo de módulos. Las pantallas son una estructura inicial; **todavía no guardan datos**. No hay datos personales precargados ni indicadores ficticios de progreso.

Instalación PWA, funcionamiento offline, almacenamiento, respaldos y formularios están pendientes. El alcance de la primera versión incluye todos los módulos; este primer commit no constituye esa versión completa. La IA se incorporará después.

## Desarrollo

Usar Node.js 24 (ver `.nvmrc`) y npm. Desde la raíz del repositorio:

```sh
npm ci
npm run dev
```

Servidor de desarrollo en el puerto 3000. En Cloud, si la caché predeterminada de npm no es escribible, ejecutar primero `export npm_config_cache=/workspace/.cache/npm`. No se necesitan secretos ni archivos `.env` para esta base.

```sh
npm run typecheck
npm run build
npm run preview
```

`build` comprueba TypeScript y genera `dist/`. `preview` sirve esa compilación para revisión local; no publica la aplicación. Todavía no hay una suite de pruebas automatizadas. Se añadirá junto con las reglas de recurrencia, registro y respaldo.

## Estructura

```text
src/
  app/                # Composición y navegación
  components/         # Componentes reutilizables
  features/           # Catálogo y módulos funcionales
  lib/                # Persistencia y utilidades compartidas
  styles/             # Paleta y estilos globales
public/               # Recursos estáticos; futuros iconos PWA
docs/
  product.md          # Requisitos y decisiones
  architecture.md     # Arquitectura y privacidad
  roadmap.md          # Trabajo pendiente y validación
```

Cada módulo se desarrollará dentro de `src/features/` cuando tenga implementación; evitamos carpetas vacías para funcionalidades inexistentes.

## Acuerdos de producto

- Todos los módulos en la primera versión: Hoy, rutinas, agenda, hábitos/salud, metas/pendientes, proyectos, finanzas, universidad, idiomas, oportunidades, alimentación/despensa y limpieza.
- Menú, universidad y limpieza disponibles con activación configurable según la etapa. La fecha propuesta de febrero debe poder modificarse.
- Semana recurrente con versiones; editar una fecha no altera la plantilla ni el historial.
- Registro mixto; descansos y pausas no penalizan el cumplimiento.
- Uso individual sin autenticación; datos locales con exportación e importación de respaldo por implementar.
- IA posterior y cambios únicamente con aprobación. Sin Pomodoro ni temporizadores.
- Diseño móvil claro: tarjetas, gráficos, navegación inferior, rosa/frambuesa/vino y títulos editoriales.

## Privacidad y uso en iPhone

Sin cuenta no habrá sincronización automática. Borrar datos de Safari, perder el equipo o cambiar de dominio puede dejar los registros inaccesibles. Se necesita respaldo exportable antes de usar la app para datos reales. No incluir información de salud, finanzas ni el PDF personal en el repositorio.

Cuando estén implementados el manifiesto, los iconos y el modo offline, se validará la instalación desde Safari → Compartir → Agregar a inicio, en un sitio HTTPS. No está publicado ni listo para instalar en esta etapa.

Ver [producto](docs/product.md), [arquitectura](docs/architecture.md) y [plan](docs/roadmap.md).
