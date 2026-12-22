# Cómo está armada

## Base actual

Usamos React y TypeScript con Vite. La app corre en el navegador y la navegación inicial funciona con estado en memoria. No hay backend. El almacenamiento local de la agenda ya usa IndexedDB.

Los estilos usan variables CSS, espacio para las áreas seguras del iPhone y fuentes del sistema. Así la base no necesita descargar fuentes externas.

## Guardado local

IndexedDB usa la base `mafer2027`, versión 1, con un documento de agenda que contiene versiones y excepciones por fecha. El documento lleva una revisión: si otra pestaña cambió los datos, el guardado se rechaza y pide recargar. Las escrituras solo se dan por guardadas cuando termina la transacción. Los próximos módulos requerirán ampliar el esquema y añadir migraciones; no hay migraciones previas todavía.

Las fechas de calendario usarán `YYYY-MM-DD`, evitando conversiones UTC que cambien el día. Los importes se guardarán como enteros en centavos para evitar errores de redondeo.

Los respaldos JSON tienen identificador de app, versión y fecha de exportación. Se validan estructura, fechas, horas, días e identificadores únicos; los formatos desconocidos se rechazan. La importación admite hasta 5 MB y pide confirmación. Reemplazo y copia recuperable se guardan en una sola transacción. La copia anterior se puede cargar desde Más; restaurarla también requiere confirmación.

Las versiones semanales tienen fechas de inicio únicas y conservan las anteriores. La vigencia final se deduce del inicio de la siguiente versión. Los cambios diarios están separados y pueden contener cero bloques. No se han implementado aún estados de cumplimiento, hábitos ni registros de actividad realizada.

## Instalación y modo sin conexión

Faltan el manifiesto, los iconos y un service worker para los recursos de la app. También necesitamos un flujo de actualización que proteja los registros.

Probaremos la instalación en Safari, la reapertura y el uso sin conexión después de la primera carga. La publicación necesitará HTTPS.

El almacenamiento del navegador no sustituye un respaldo. La interfaz debe explicar cómo exportarlo y qué pasa si se borran los datos locales. No se incluirán datos de uso ni secretos en Git.

## Dónde va cada cosa

Cada módulo tendrá sus componentes, tipos, reglas y pruebas en `src/features/<modulo>/`. Los componentes compartidos irán en `src/components` y el almacenamiento en `src/lib`.

Los cálculos estarán separados de las pantallas para poder probarlos sin depender de la interfaz.
