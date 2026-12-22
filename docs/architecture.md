# Arquitectura inicial

## Base implementada

React y TypeScript sobre Vite, aplicación cliente estática. Navegación inicial por estado en memoria; no hay servidor, autenticación ni llamadas externas en ejecución. Estilos con variables CSS, áreas seguras de iPhone y fuentes del sistema para evitar descargas externas.

## Plan de persistencia (por implementar)

IndexedDB para registros estructurados, con esquema versionado y migraciones. Separar rutinas/versiones, excepciones y registros fechados. Fechas de calendario como YYYY-MM-DD, sin conversiones UTC que desplacen un día. Importes en centavos MXN. Los valores monetarios y fechas del usuario no se inicializan con demostraciones.

Respaldos JSON con versión, fecha de exportación y validación antes de importar. Importación atómica y confirmación previa al reemplazo, conservando una copia recuperable. El archivo contiene datos privados: informar a la persona y no enviarlo a servicios externos.

## PWA (por implementar)

Manifiesto, iconos compatibles con iPhone y service worker para recursos de la aplicación. Estrategia de actualización con aviso y protección del guardado. Validar offline después de la primera carga, reapertura e instalación real en Safari. Una pestaña abierta no prueba persistencia ni instalación.

Sin sincronización ni garantía de retención por Safari. Ofrecer respaldo visible y explicar que el almacenamiento local no equivale a copia de seguridad ni cifrado adicional. Publicación HTTPS pendiente; no incluir secretos en el cliente.

## Organización

Cada funcionalidad reunirá componentes, tipos, reglas y pruebas en `src/features/<modulo>/`. Componentes compartidos en `src/components`, almacenamiento en `src/lib`. Separar cálculos del renderizado para probar excepciones, sesiones y presupuestos.
