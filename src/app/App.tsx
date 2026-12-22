import { useState } from 'react';
import { modules } from '../features/modules';

const tabs = ['Hoy', 'Agenda', 'Hábitos', 'Metas', 'Más'] as const;
type Tab = typeof tabs[number];
const symbols = ['◉', '▦', '♡', '⚑', '•••'];
const descriptions: Record<Exclude<Tab, 'Hoy' | 'Más'>, string> = {
  Agenda: 'Aquí podrás ver tu calendario, editar la semana base y ajustar un día sin cambiar los demás.',
  Hábitos: 'Aquí registrarás tus hábitos diarios y tus objetivos semanales, respetando descansos y pausas.',
  Metas: 'Aquí conectarás tus objetivos con pendientes, prioridades y proyectos.',
};

export function App() {
  const [tab, setTab] = useState<Tab>('Hoy');
  return <div className="app-shell">
    <header className="brand"><a href="#main" onClick={() => setTab('Hoy')} aria-label="Mafer 2027, inicio">mafer<span>2027</span></a><span className="edition">MI ESPACIO PERSONAL</span></header>
    <main id="main">
      {tab === 'Hoy' ? <>
        <p className="eyebrow">UN DÍA A LA VEZ</p>
        <h1>Un espacio<br />para <em>ti.</em></h1>
        <p className="intro">Tus planes, a tu ritmo. Una semana que se adapta a la vida.</p>
        <section className="welcome" aria-labelledby="welcome-title">
          <span className="tag">ESTAMOS EMPEZANDO</span><h2 id="welcome-title">Todo empieza<br />con tu semana.</h2>
          <p>Pronto podrás organizar tus días y conservar cada avance.</p>
          <button onClick={() => setTab('Más')}>Explorar mi espacio <span aria-hidden="true">↗</span></button>
          <span className="decoration" aria-hidden="true">✳</span>
        </section>
        <div className="section-heading"><h2>Lo esencial</h2><span>A TU RITMO</span></div>
        <div className="quick-grid"><button onClick={() => setTab('Agenda')}><span aria-hidden="true">▦</span><strong>Mi semana</strong><small>Rutina y agenda</small></button><button onClick={() => setTab('Hábitos')}><span aria-hidden="true">♡</span><strong>Mis hábitos</strong><small>Pequeños avances</small></button></div>
        <p className="status-note">Versión inicial de diseño. Aún no se guardan registros personales.</p>
      </> : tab === 'Más' ? <>
        <p className="eyebrow">CADA PARTE DE TU VIDA</p><h1>Mi <em>espacio.</em></h1>
        <p className="intro">Todos los módulos previstos para la primera versión. Su desarrollo está pendiente.</p>
        <div className="module-list">{modules.map((module, index) => <article key={module.id}><span className="module-number">{String(index + 1).padStart(2, '0')}</span><div><h2>{module.name}</h2><p>{module.description}</p></div><span className="module-state">Por crear</span></article>)}</div>
        <section className="future"><h2>Asistente IA</h2><p>Planeado para una versión posterior. Sus cambios requerirán tu aprobación.</p></section>
      </> : <>
        <p className="eyebrow">MAFER 2027</p><h1>{tab}<em>.</em></h1>
        <section className="empty-state"><span className="tag">EN PREPARACIÓN</span><h2>Un lugar para tus {tab === 'Agenda' ? 'planes' : tab.toLowerCase()}.</h2><p>{descriptions[tab]}</p><p>Este módulo todavía no permite registrar datos.</p><button onClick={() => setTab('Más')}>Ver todos los módulos ↗</button></section>
      </>}
    </main>
    <nav className="bottom-nav" aria-label="Navegación principal">{tabs.map((item, index) => <button key={item} aria-current={tab === item ? 'page' : undefined} onClick={() => { setTab(item); window.scrollTo({ top: 0 }); }}><span aria-hidden="true">{symbols[index]}</span>{item}</button>)}</nav>
  </div>;
}
