// Catálogo de alcance. La presencia de un módulo no implica que esté implementado.
export const modules = [
  { id: 'routines', name: 'Rutinas', description: 'Tu semana base, versiones y excepciones por fecha.' },
  { id: 'calendar', name: 'Agenda', description: 'Eventos, compromisos y registro diario.' },
  { id: 'habits', name: 'Hábitos y salud', description: 'Registros diarios y objetivos semanales flexibles.' },
  { id: 'goals', name: 'Metas y pendientes', description: 'Prioridades, fechas y próximos pasos.' },
  { id: 'projects', name: 'Proyectos', description: 'Etapas, avances y seguimiento de impacto.' },
  { id: 'finances', name: 'Finanzas', description: 'Gastos, presupuesto y ahorro transferido.' },
  { id: 'university', name: 'Universidad', description: 'Materias, créditos, notas y horarios.' },
  { id: 'languages', name: 'Idiomas', description: 'Inglés, alemán y progreso de aprendizaje.' },
  { id: 'opportunities', name: 'Oportunidades', description: 'Convocatorias, requisitos y fechas verificadas.' },
  { id: 'food', name: 'Alimentación', description: 'Menú recurrente, sustituciones y despensa.' },
  { id: 'home', name: 'Mi departamento', description: 'Limpieza y preparación de la semana.' },
] as const;
