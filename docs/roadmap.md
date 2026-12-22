# Plan de desarrollo

## Implementado

- [x] Base, navegación móvil, tipografía y paleta.
- [x] Rutinas versionadas y excepciones por fecha.
- [x] Hábitos, pausas y registros diarios/semanales.
- [x] Metas y pendientes editables.
- [x] Formularios de proyectos, finanzas, universidad, idiomas y oportunidades.
- [x] Recetas, menú maestro, sustituciones y generación de despensa.
- [x] Tareas de hogar y cumplimiento por fecha.
- [x] Eventos, registros de salud y revisión semanal.
- [x] Activación de módulos con fecha de inicio.
- [x] Guardado local, migración y respaldos compatibles.
- [x] Manifiesto, iconos, caché offline y actualización con aviso.
- [x] Publicación automática en HTTPS.

## Próximas mejoras

- [ ] Edición versionada y archivo de hábitos, días configurables y objetivos cuantitativos semanales.
- [ ] Calendario visual de horarios universitarios y eventos.
- [ ] Estadísticas más detalladas e historial de estados de proyectos y tareas.
- [ ] Mejorar la suma de cantidades equivalentes en la despensa; ahora conserva cada ingrediente con su cantidad original.
- [ ] Integración IA con autorización, en una versión posterior.

## Validación

Las pruebas de reglas cubren migraciones, respaldos, versiones, hábitos, vínculos, centavos, ahorro, promedio y sustituciones de menú. Se probaron en Chromium formularios, edición, importación, generación de despensa, reapertura y carga offline de la compilación publicada bajo `/mafer2027/`, con anchos 320, 390 y 768 px.

Queda la comprobación manual en iPhone: instalación desde Safari, VoiceOver, actualizaciones, exportación de archivos y conservación de datos tras varios días. No se afirma esa compatibilidad como probada hasta ejecutarla en un equipo real.
