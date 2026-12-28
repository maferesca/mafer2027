# Mafer 2027

Una app personal para organizar el día a día desde el teléfono. Está hecha con React, TypeScript y Vite y se publica como PWA en GitHub Pages.

## Qué puedes usar

- Agenda con semanas versionadas y cambios por fecha, más eventos y citas.
- Hábitos diarios, cantidades, sesiones semanales, pausas y registros anteriores.
- Metas y pendientes con prioridades, estados y vínculos.
- Proyectos con etapas, actividades, indicadores y usuarios validados.
- Finanzas con presupuestos por semana, gastos, ingresos extra, ahorro transferido y retiros.
- Universidad con materias, horarios y promedio ponderado por créditos.
- Idiomas con sesiones, recursos y minutos semanales.
- Oportunidades con requisitos, enlaces, costos, fechas y resultados.
- Alimentación con recetas, menú recurrente, cambios por fecha y despensa.
- Hogar con tareas recurrentes y registro de realización por fecha.
- Registros de salud, revisión semanal y activación de módulos por fecha.

Los módulos se abren desde **Ámbitos**. Cada uno permite crear, editar y eliminar registros. Los vínculos se validan: si un registro tiene dependencias, primero hay que editarlas o quitarlas para poder borrarlo.

## Desarrollo

Usa Node.js 24 y npm, desde la raíz del repo:

```sh
npm ci
npm run dev
npm test
npm run build
```

El servidor de desarrollo usa el puerto 3000. No se necesitan secretos ni `.env`. En Cloud, si npm no puede escribir en su caché, usa `export npm_config_cache=/workspace/.cache/npm` antes de instalar.

```sh
npm run build:pages
npm run preview -- --port 4173 --base=/mafer2027/ --strictPort
```

`build:pages` prepara los recursos para `/mafer2027/`. `preview` sirve la compilación local; no publica nada. Las pruebas de reglas se ejecutan con el runner de Node.

## Estructura

```text
src/
  app/                  # Navegación y composición
  components/           # Componentes compartidos y avisos offline
  features/
    routines/           # Semana base y excepciones
    habits/             # Hábitos y registros
    goals/              # Metas y pendientes
    backups/            # Importación y exportación
    workspace/          # Esquemas, formularios y resúmenes de módulos
  lib/                  # Datos, validación, migración e IndexedDB
  styles/               # Tipografía, paleta y estilos
public/                 # Iconos de la PWA
docs/                   # Producto, arquitectura y plan
```

Los formularios de los módulos comparten una estructura definida en `workspace/schema.ts`; sus cálculos (finanzas, promedio, menú) están separados de la interfaz.

## Datos y respaldos

Todo se guarda en IndexedDB en el navegador, sin cuenta ni sincronización. El código publicado no contiene datos personales. Para cargar datos iniciales, usa Ajustes → Mis respaldos → Importar archivo JSON.

Puedes añadir conservando lo que ya tienes o reemplazar todo después de confirmar. Se conserva una copia recuperable local del estado previo. Repetir el mismo archivo no duplica identificadores; en conflictos se conserva el registro actual. El formato actual es 6 y admite los formatos anteriores 1 a 5.

Borrar datos de Safari elimina también la copia local. Exporta respaldos fuera de la app. Los datos de un dominio no se trasladan automáticamente a otro. Evita alojar código no confiable en otros sitios que compartan el mismo origen de GitHub Pages.

## Instalar en iPhone y usar sin conexión

Abre el sitio en Safari y usa Compartir → Agregar a inicio. Espera el aviso de disponibilidad sin conexión después de la primera carga con internet. La PWA guarda los recursos de la app en caché y mantiene los registros en IndexedDB.

Cuando haya una nueva versión aparecerá un aviso. Guarda los formularios antes de pulsar Actualizar aplicación; los datos ya guardados se conservan. La instalación, VoiceOver y la retención de datos todavía necesitan validación en Safari real; las pruebas automatizadas se hicieron en Chromium.

## Publicación

El workflow `.github/workflows/pages.yml` ejecuta pruebas y compila en cada push a `main`. Publica solo `dist/` en GitHub Pages. La fuente en Settings → Pages debe ser GitHub Actions. Si falla la compilación o una prueba, no se publica esa versión.

La interfaz es pública; los registros permanecen en el navegador. La IA queda para una versión posterior.

## Captura rápida

Los ámbitos usan formularios guiados: opciones seleccionables, fechas y horas nativas, montos y minutos frecuentes y controles para aumentar o disminuir cantidades. Los campos opcionales están en Más detalles; conservan sus valores aunque el desplegable esté cerrado.

Finanzas ofrece accesos para gasto, ahorro y presupuesto. El concepto puede generarse desde la categoría si se deja vacío. Idiomas recuerda el último idioma y permite elegir la duración. Los movimientos, sesiones, eventos y registros de salud se pueden repetir en un nuevo borrador con la fecha consultada; siempre hay que confirmar Guardar. Compras y actividades de proyectos pueden marcarse directamente desde la lista.

## Agenda por horas

Cada actividad tiene un asa para arrastrarla: en una hora libre toma esa hora, sobre otra actividad intercambian horas y sobre un día de la tira pasa a esa fecha. En la rutina el cambio vale solo para esa fecha; la semana base se conserva. Con teclado, las flechas del asa hacen lo mismo. «Deshacer» revierte el último movimiento. La vista Eventos muestra la semana completa y cada evento se arrastra a otro día.

La agenda muestra las actividades y los eventos del día con su hora exacta. Las horas vacías seguidas se juntan en una fila «Sin planes hasta…», entre 09:00 y 23:00 o más si hace falta. Como las actividades no guardan duración, esa fila no garantiza que el tiempo esté libre.

Toca un espacio para añadir una actividad solo a esa fecha. La semana base y los demás días se conservan. El detalle de una rutina personal se carga desde el archivo privado, sin incluirlo en el sitio público.

Para revisar una propuesta de horario ya cargada, la importación también ofrece **Actualizar solo semanas base**. Sustituye las versiones con la misma fecha o identificador y conserva los demás datos y las excepciones diarias. Se guarda una copia recuperable antes de confirmar.

Los bloques de rutina pueden incluir alternativas predefinidas del mismo ámbito. En Agenda, selecciona la actividad del bloque para cambiarla solo en la fecha consultada. La semana base y los registros de cumplimiento se conservan: planificar una actividad no la marca como realizada. Las alternativas se incluyen en los respaldos de formato 5; los archivos anteriores siguen siendo compatibles.

Toca una actividad para cambiarla. Si aún no tiene alternativas, selecciona Elegir otras opciones, elige un ámbito y confirma. Esto conserva el título actual y añade las alternativas solo a la fecha consultada.

## Transiciones de interfaz

La navegación usa crossfade y continuidad del título entre un ámbito y su módulo cuando el navegador admite View Transitions. Los hábitos se marcan y editan en Hoy, y cada uno vive además en la página de su ámbito. La burbuja de la barra inferior se desliza al tocar una pestaña o al arrastrar el dedo sobre la barra; el desenfoque se limita a transiciones y superficies de fondo. Con Reducir movimiento, los cambios son inmediatos. Los navegadores sin esta API mantienen la navegación normal. Cambiar rápidamente de pestaña cancela la animación anterior y conserva el destino más reciente.

El crossfade captura solo el viewport y anima opacidad, sin filtros ni interpolación de la altura de las páginas. El título compartido usa una sola imagen y solo enlaza títulos visibles con el mismo texto; los títulos diferentes hacen fundido normal. La selección de tarjetas no dispara capturas mientras desplaza el detalle.

## Pantalla de inicio

La playa de Hoy abre una flor por cada hábito diario cumplido. Los colores cambian con la hora (mañana, día, atardecer y noche); el botón junto al contador permite fijarlos y esa preferencia se guarda solo en el dispositivo.

La captura rápida interpreta frases como `dentista martes 4pm`: con hora crea un evento y sin hora un pendiente. Antes de guardar muestra lo que entendió.

## Ámbitos y registros rápidos

Cada ámbito se abre directamente desde su tarjeta. Salud permite anotar agua, sueño y ánimo con un toque; se guardan como registros de salud normales (`vasos`, `horas`, `de 5`), uno por fecha. Si hay un hábito de cantidad con «agua» en el nombre, el vaso usa ese hábito y se anota una sola vez. Un hábito sin página elegida se coloca según su nombre, o en Salud si no hay pistas; se cambia en «Más opciones». El frasco de Finanzas compara el ahorro neto de la semana con el ahorro ideal del presupuesto. En Metas, cada pendiente vinculado es un paso del camino.

## Pases de descanso y tablero

Siete días cumplidos seguidos de un hábito diario dan un pase de descanso (se guardan hasta dos). Si falta un día, el pase se usa solo y la racha continúa, aunque ese día no suma. Se calcula del historial: corregir un registro anterior recalcula racha y pases.

El tablero de visión guarda hasta 24 fotos y frases. Las fotos se reducen en el teléfono y quedan en IndexedDB y en los respaldos de formato 6; no se envían a ningún servidor. La importación admite archivos de hasta 30 MB.

## Frascos, pagos fijos y meses

Finanzas tiene cuatro vistas. En Frascos, cada ahorro o retiro puede ligarse a una meta de dinero; el ritmo usa las últimas cuatro semanas. En Pagos, marcar un pago crea su gasto con la fecha de hoy y desmarcarlo lo borra; los atrasados y los que tocan en tres días aparecen en Hoy mientras la app está abierta (no hay notificaciones del teléfono). Un pago sin marcar se considera saltado si ya se pagó uno posterior. En Meses, el mes en curso se compara con los mismos días del anterior.

Los campos `pot`, `bill` y `billDate` de un movimiento son opcionales, así que los registros y respaldos anteriores siguen siendo válidos.

## Ejercicio, ciclo y ánimo

Salud tiene cuatro vistas. Marcar una rutina marca también el hábito de ejercicio, si existe. El ciclo usa el promedio de los últimos seis ciclos de 15 a 60 días (28 mientras no hay historial) y deja de estimar tras 30 días de retraso; es solo una estimación y no sirve como método anticonceptivo. No se muestra en Hoy. El ánimo del mes usa los mismos registros que la vista Día.

## Entregas y calificaciones

Universidad tiene dos vistas. En Entregas, lo pendiente se ordena por fecha; en Hoy salen los exámenes a siete días y las tareas y proyectos a tres. En Materias, cada evaluación puede llevar porcentaje y calificación (0–100). La calificación necesaria supone que lo que falta del curso completa el 100%. El promedio del semestre usa solo las calificaciones finales, ponderadas por créditos. En Historial, un semestre puede llevar su promedio final anotado o calcularse con sus materias; si tiene ambos, cuenta el anotado. El promedio general incluye solo semestres terminados y se pondera por créditos cuando todos los tienen.

## Palabras y racha

Idiomas tiene dos vistas. En Palabras, cada acierto espacia el repaso (1, 3, 7, 14 y 30 días) y cada fallo devuelve la palabra al final de la fila del mismo día. La racha de un idioma cuenta los días seguidos con una sesión o un repaso; el día en curso sigue abierto.

## Menú de la semana

Arrastrar una comida solo cambia esas fechas; lo que se repite cada semana se conserva. Un día en que se quita lo semanal se guarda con el campo opcional `skip`. La lista de compras junta los ingredientes de siete días desde hoy y, al repetirla, retira lo pendiente que ya no está en el menú sin volver a pedir lo comprado.

## Limpieza por semana

En Hogar, una tarea puede tocar cada día, semana, dos semanas o mes. Arrastrarla crea un `choreMove` que solo cambia esa vez. Lo no hecho aparece como pendiente hasta que se marca, se mueve o vuelve a tocar; las tareas anteriores sin fecha de inicio cuentan desde la primera vez que se marcaron. Al borrar una tarea se borra también su historial.

## Proyectos y oportunidades

Un proyecto se divide en pasos (`projectTask`); el primero pendiente, por fecha y luego por orden de captura, es el que sigue. Borrar un proyecto borra sus pasos. Los requisitos de una oportunidad van uno por línea y los ya marcados se guardan en `ready`. En Hoy salen los pasos con fecha de la última semana hasta mañana y las oportunidades sin enviar que cierran en 7 días.
