import { Component } from 'solid-js';
import { A } from '@solidjs/router';
import { Home } from 'lucide-solid';
import './NotFound.css';

export const NotFound: Component = () => {
  return (
    <main class="app-shell">
      <div class="empty-state notfound">
        <h1 class="notfound__code">404</h1>
        <h2 class="notfound__title">Página no encontrada</h2>
        <p class="notfound__text">La ruta que intentas acceder no existe en el sistema.</p>
        <A href="/dashboard" class="btn btn--primary btn--touch">
          <Home size={16} />
          <span>Volver al Inicio</span>
        </A>
      </div>
    </main>
  );
};