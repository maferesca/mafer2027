# Cómo está armada

## Base actual

Usamos React y TypeScript con Vite. La app corre en el navegador y la navegación inicial funciona con estado en memoria. Todavía no hay backend ni almacenamiento.

Los estilos usan variables CSS, espacio para las áreas seguras del iPhone y fuentes del sistema. Así la base no necesita descargar fuentes externas.

## Guardado local

El siguiente paso es añadir IndexedDB con un esquema versionado y migraciones. Las plantillas, sus versiones y los registros por fecha se guardarán por separado para poder editar un día sin cambiar el resto.

Las fechas de calendario usarán `YYYY-MM-DD`, evitando conversiones UTC que cambien el día. Los importes se guardarán como enteros en centavos para evitar errores de redondeo.

Los respaldos serán archivos JSON con versión y fecha de exportación. Antes de importar habrá que validar el archivo y pedir confirmación si se van a reemplazar datos. Una importación fallida no debe borrar lo que ya estaba guardado.

## Instalación y modo sin conexión

Faltan el manifiesto, los iconos y un service worker para los recursos de la app. También necesitamos un flujo de actualización que proteja los registros.

Probaremos la instalación en Safari, la reapertura y el uso sin conexión después de la primera carga. La publicación necesitará HTTPS.

El almacenamiento del navegador no sustituye un respaldo. La interfaz debe explicar cómo exportarlo y qué pasa si se borran los datos locales. No se incluirán datos de uso ni secretos en Git.

## Dónde va cada cosa

Cada módulo tendrá sus componentes, tipos, reglas y pruebas en `src/features/<modulo>/`. Los componentes compartidos irán en `src/components` y el almacenamiento en `src/lib`.

Los cálculos estarán separados de las pantallas para poder probarlos sin depender de la interfaz.
