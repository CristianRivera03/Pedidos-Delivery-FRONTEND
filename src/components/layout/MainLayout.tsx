import { Component, JSX } from 'solid-js';
import { Navbar } from './Navbar';

export interface MainLayoutProps {
  children: JSX.Element;
}

export const MainLayout: Component<MainLayoutProps> = (props) => {
  return (
    <div class="app-shell">
      <Navbar />
      <main class="app-main animate-fade-in">{props.children}</main>

      <footer class="app-footer">
        App Delivery System &copy; {new Date().getFullYear()} — Plataforma de Gestión de Pedidos
      </footer>
      {/* D3: <ToastHost /> */}
    </div>
  );
};
