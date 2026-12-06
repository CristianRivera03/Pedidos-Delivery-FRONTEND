import { Component, JSX } from 'solid-js';
import { Navbar } from './Navbar';
import { ToastHost } from '@components/ui/ToastHost';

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
      <ToastHost />
    </div>
  );
};
