# Mafer 2027

Una app para tener la organización del día a día en un solo lugar. La estamos construyendo como **PWA**: una web que se podrá agregar a la pantalla de inicio del iPhone.

## Qué hay por ahora

Ya tenemos la base con React, TypeScript y Vite, una pantalla de inicio, navegación inferior y el listado de módulos. El diseño usa fondos claros, rosa y rojo vino.

La agenda ya permite crear versiones de una semana base y cambios para una fecha concreta. Los datos se guardan en IndexedDB y se pueden exportar e importar desde Más → Mis respaldos. Hábitos ya permite crear actividades diarias (marcar o registrar cantidades), objetivos de sesiones por semana, pausas y edición de registros anteriores. Metas permite crear y editar metas y pendientes, con notas, prioridades, fechas opcionales y estados. Los demás módulos siguen en preparación. La instalación como PWA y el modo sin conexión todavía están pendientes.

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
npm test           # Prueba versiones, excepciones y validación de respaldos
npm run typecheck  # Revisa los tipos
npm run build      # Revisa los tipos y genera dist/
npm run preview    # Sirve la compilación para revisarla localmente
```

`preview` no publica la app. `npm test` ejecuta las pruebas de agenda, hábitos, metas, migración y respaldos con Node.js 24.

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

Los datos de la agenda se guardan en el dispositivo, sin inicio de sesión ni sincronización automática. Los respaldos JSON se validan antes de confirmar el reemplazo; se conserva una copia local recuperable del estado anterior. Esa copia comparte el almacenamiento de la app: borrar los datos del navegador elimina también esa copia. Exporta respaldos fuera de la app.

La base está probada en Chromium; falta validar retención, descargas e importación en Safari real. No la uses como única copia de información importante.

Para empezar: entra a Agenda → Nueva versión semanal, añade bloques y elige los días. Las nuevas versiones empiezan hoy o después y no reemplazan versiones de la misma fecha. Para ajustes inmediatos usa Editar solo este día. Una excepción vacía deja ese día libre; Volver a la semana base elimina la excepción.

Para instalarla en iPhone faltan el manifiesto, los iconos, el modo sin conexión y la publicación en HTTPS. Después validaremos el flujo de Safari → Compartir → Agregar a inicio.

Más detalles en [funciones](docs/product.md), [arquitectura](docs/architecture.md) y [plan de desarrollo](docs/roadmap.md).

## Publicación en GitHub Pages

El workflow `.github/workflows/pages.yml` prueba y compila la app en cada push a `main`, y publica solo `dist/`. Usa `npm run build:pages` para generar los recursos bajo `/mafer2027/`; el servidor de desarrollo sigue funcionando en la raíz.

En GitHub → Settings → Pages, la fuente debe ser **GitHub Actions**. El resultado de cada publicación aparece en la pestaña Actions, en «Publicar Mafer 2027». Si falla una prueba o la compilación, no se publica esa versión.

La interfaz publicada es pública. Los datos introducidos se quedan en el navegador y no se incluyen en la publicación. Los datos del enlace de vista previa no se trasladan automáticamente al dominio de Pages: hay que exportarlos e importarlos. Otros sitios bajo el mismo origen de GitHub Pages comparten el ámbito de almacenamiento del navegador; evita alojar código no confiable en ese origen.

La publicación web todavía no añade instalación PWA ni modo sin conexión.

## Usar hábitos

Desde Hábitos puedes crear un hábito con nombre, tipo, objetivo y fecha de inicio. Elige la fecha para registrar o corregir un valor. En esta entrega, los hábitos diarios aplican todos los días desde su inicio y las sesiones semanales se cuentan de lunes a domingo, una por fecha.

Pausar un día conserva su valor y lo excluye del resumen diario. En sesiones semanales, un registro pausado no suma una sesión, pero la meta semanal se mantiene. Borrar registro elimina solo el valor de esa fecha, después de confirmar.

Los objetivos y nombres todavía no se pueden editar ni archivar; la configuración por días y los objetivos cuantitativos semanales siguen pendientes. Los respaldos de hábitos se incorporaron en el formato 2; los respaldos anteriores de agenda siguen siendo importables. Importarlos reemplaza todos los datos, incluidos hábitos, después de confirmar y conservar una copia recuperable.

## Metas y pendientes

En Metas puedes crear una meta o un pendiente independiente, vincular pendientes a metas y editar título, notas, prioridad, fecha y estado. Los filtros muestran activos, completados o todos, y permiten elegir una meta. Las listas se ordenan por prioridad y después por fecha.

Completar una meta no completa sus pendientes. Eliminar una meta pide confirmación y conserva sus pendientes sin vínculo. Inicio muestra los pendientes sin completar con fecha de hoy o anterior. El avance de una meta cuenta sus pendientes completados, sin inventar un porcentaje si no tiene pendientes.

Los respaldos nuevos usan formato 3 y también incluyen metas y pendientes. Los formatos 1 y 2 siguen siendo importables; al confirmar, reemplazan todo el contenido por lo que incluya ese respaldo. La copia recuperable conserva el estado previo.

## Cargar datos iniciales sin publicarlos

Los datos de uso se importan desde un archivo JSON privado, no desde el código del sitio. En Más → Mis respaldos, selecciona el archivo y elige «Añadir y conservar lo que ya tengo». Los elementos nuevos se añaden sin reemplazar los actuales. Repetir la carga del mismo archivo no duplica sus identificadores; las rutinas con una fecha de inicio ya existente conservan la versión actual.

También puedes elegir reemplazar todo, si quieres restaurar un respaldo completo. Ambas opciones requieren confirmar y guardan una copia recuperable del estado anterior. No subas archivos de datos personales a este repositorio ni a `public/`.
