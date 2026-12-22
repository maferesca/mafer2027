# Plan de desarrollo

Vamos a construir la primera versión por etapas, manteniendo todos los módulos dentro del alcance.

## Listo

- [x] README y documentación inicial.
- [x] Base React, TypeScript y Vite.
- [x] Paleta, pantalla inicial y navegación.

## Lo que sigue

- [x] Definir el modelo inicial de agenda y sus versiones.
- [x] Añadir almacenamiento local y respaldos de la agenda.
- [x] Implementar plantillas semanales versionadas y cambios por fecha.
- [ ] Añadir registros de cumplimiento e historial de actividad realizada.
- [x] Hábitos diarios, cantidades, sesiones semanales, pausas y registro por fecha.
- [ ] Edición versionada y archivo de hábitos, días configurables y objetivos cuantitativos semanales.
- [x] Metas y pendientes: creación, edición, filtros, estados, vínculos y resumen en Inicio.
- [ ] Construir los formularios y flujos de los demás módulos.
- [ ] Conectar estadísticas con los registros guardados.
- [ ] Añadir ajustes y activación de módulos.
- [ ] Preparar manifiesto, iconos y caché para la PWA.
- [ ] Probar instalación y modo sin conexión en iPhone.
- [ ] Publicar en HTTPS.
- [ ] Incorporar IA en una versión posterior.

## Qué vamos a comprobar

- Que los datos sigan ahí al cerrar y abrir la app.
- Que exportar e importar conserve los registros.
- Que un respaldo inválido no borre datos.
- Que editar un día no cambie la plantilla ni el historial.
- Que los cálculos de cada módulo den resultados correctos.
- Que las pantallas funcionen desde 320 px, sin desbordamientos.
- Que la navegación y los formularios sean accesibles con VoiceOver.
- Que el modo sin conexión y las actualizaciones no provoquen pérdidas.

Ya hay pruebas automatizadas para versiones, excepciones y validación de respaldos (`npm test`). También se comprobó en Chromium el guardado desde formulario, reapertura, importación inválida, cancelación, exportación, recuperación y rechazo de escrituras con revisión obsoleta. La validación en Safari real seguirá siendo necesaria para la instalación y el comportamiento en iPhone.
