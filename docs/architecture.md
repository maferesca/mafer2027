# Cómo está armada

## Base actual

Usamos React y TypeScript con Vite. La app corre en el navegador y la navegación inicial funciona con estado en memoria. No hay backend. El almacenamiento local de la agenda ya usa IndexedDB.

Los estilos usan variables CSS, espacio para las áreas seguras del iPhone y fuentes del sistema. Así la base no necesita descargar fuentes externas.

## Guardado local

IndexedDB usa la base `mafer2027`, versión 1, con un documento de agenda que contiene versiones y excepciones por fecha. El documento lleva una revisión: si otra pestaña cambió los datos, el guardado se rechaza y pide recargar. Las escrituras solo se dan por guardadas cuando termina la transacción. Los próximos módulos requerirán ampliar el esquema y añadir migraciones; no hay migraciones previas todavía.

Las fechas de calendario usarán `YYYY-MM-DD`, evitando conversiones UTC que cambien el día. Los importes se guardarán como enteros en centavos para evitar errores de redondeo.

Los respaldos JSON tienen identificador de app, versión y fecha de exportación. Se validan estructura, fechas, horas, días e identificadores únicos; los formatos desconocidos se rechazan. La importación admite hasta 5 MB y pide confirmación. Reemplazo y copia recuperable se guardan en una sola transacción. La copia anterior se puede cargar desde Más; restaurarla también requiere confirmación.

Las versiones semanales tienen fechas de inicio únicas y conservan las anteriores. La vigencia final se deduce del inicio de la siguiente versión. Los cambios diarios están separados y pueden contener cero bloques. El documento ahora también contiene hábitos y registros por hábito/fecha. Los registros permiten cantidad y pausa. El esquema físico de IndexedDB sigue en versión 1; la ampliación del documento se normaliza al leer. En la entrega de hábitos, los respaldos se exportaban en formato 2; el formato 1 se convierte añadiendo listas vacías de hábitos y registros, sin alterar la agenda. Los formatos desconocidos siguen rechazándose.

No se permiten registros de hábitos futuros ni anteriores al inicio del hábito. Los objetivos de sesiones están limitados a siete por semana. Los nombres y objetivos son fijos por ahora: todavía falta versionar su edición y añadir archivo. El cumplimiento diario se calcula excluyendo pausas; las sesiones semanales cuentan fechas distintas y no calculan fallos por descanso.

## Instalación y modo sin conexión

Faltan el manifiesto, los iconos y un service worker para los recursos de la app. También necesitamos un flujo de actualización que proteja los registros.

Probaremos la instalación en Safari, la reapertura y el uso sin conexión después de la primera carga. La publicación necesitará HTTPS.

El almacenamiento del navegador no sustituye un respaldo. La interfaz debe explicar cómo exportarlo y qué pasa si se borran los datos locales. No se incluirán datos de uso ni secretos en Git.

## Dónde va cada cosa

Cada módulo tendrá sus componentes, tipos, reglas y pruebas en `src/features/<modulo>/`. Los componentes compartidos irán en `src/components` y el almacenamiento en `src/lib`.

Los cálculos estarán separados de las pantallas para poder probarlos sin depender de la interfaz.

## Metas y pendientes

El documento local añade `plans`: elementos de tipo meta o tarea, con prioridad, fecha opcional, notas y estado. Las tareas pueden referenciar una meta existente; no se permiten referencias inexistentes ni metas vinculadas a sí mismas. Al eliminar una meta, sus tareas se desvinculan en la misma escritura.

El formato de respaldo actual es 3. Los documentos previos se normalizan añadiendo `plans: []`, sin modificar agenda ni hábitos. La base física de IndexedDB sigue en versión 1. La edición de estos elementos actualiza su estado actual; el historial de cambios de estado todavía no está implementado.

## Módulos y formato 4

`entries` contiene registros con identificador, tipo y campos de texto validados según `workspace/schema.ts`. Los tipos tienen campos permitidos, límites, fechas, opciones y vínculos explícitos; no se descartan campos desconocidos. Los importes se convierten a centavos antes de calcular. Se rechazan fracciones de centavo, presupuestos duplicados por semana, sustituciones duplicadas de comida por fecha y registros domésticos duplicados.

Los respaldos se exportan ahora en formato 4. Las versiones previas se migran añadiendo `entries: []`, manteniendo agenda, hábitos y metas. Las importaciones aditivas también preservan los registros actuales de los módulos.

La PWA usa el precache de Workbox generado por vite-plugin-pwa. No se envían respaldos ni registros a un servidor. El service worker espera aprobación para activar una actualización; los recursos offline quedan bajo el alcance de la app. La instalación real en Safari sigue siendo una comprobación manual pendiente.

En finanzas, el disponible es planificado: presupuesto más ingresos extra menos gastos y ahorro transferido más retiros. El ahorro neto semanal se calcula con transferencias menos retiros; el saldo sin gastar no se interpreta como ahorro. No hay conexión bancaria ni balance histórico conciliado.
