import { Component, For, Show, createEffect, createSignal, on, onCleanup } from 'solid-js';
import { A, useLocation, useNavigate } from '@solidjs/router';
import { authStore } from '@state/auth.store';
import { Badge } from '@components/ui/Badge';
import { Button } from '@components/ui/Button';
import { cartStore } from '@state/cart.store';
import { LogOut, Menu, ShoppingCart, User as UserIcon } from 'lucide-solid';
import { NAV_ITEMS, canAccess, type NavItem } from '@config/access';
import { RealtimeStatusBadge } from '@components/ui/RealtimeStatusBadge';
import './Navbar.css';

export const Navbar: Component = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isOpen, setIsOpen] = createSignal(false);
  let drawerRef: HTMLDivElement | undefined;

  const handleLogout = () => {
    authStore.logout();
    navigate('/login');
  };

  // Enlaces visibles para el rol actual (contrato §12.1)
  const visibleItems = () => NAV_ITEMS.filter((item) => canAccess(authStore.userRole(), item.route));

  // Mientras el cajón está abierto: bloquea el scroll del body, escucha Escape y lleva el foco al primer enlace.
  createEffect(() => {
    if (!isOpen()) return;
    document.body.classList.add('navbar-scroll-lock');
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    drawerRef?.querySelector<HTMLElement>('a[href]')?.focus();
    onCleanup(() => {
      document.body.classList.remove('navbar-scroll-lock');
      document.removeEventListener('keydown', onKeyDown);
    });
  });

  // Se cierra al navegar
  createEffect(
    on(
      () => location.pathname,
      () => setIsOpen(false),
      { defer: true },
    ),
  );

  const renderLink = (item: NavItem, inDrawer: boolean) => {
    const Icon = item.icon;
    return (
      <A
        href={item.route}
        end={item.route === '/dashboard'}
        class={inDrawer ? 'navbar-link navbar-drawer__link' : 'navbar-link'}
        activeClass="navbar__link--active"
      >
        <Icon size={inDrawer ? 20 : 16} />
        <span>{item.label(authStore.userRole()!)}</span>
        <Show when={item.route === '/cart' && cartStore.totals().itemsCount > 0}>
          <span class="navbar-count">{cartStore.totals().itemsCount}</span>
        </Show>
      </A>
    );
  };

  return (
    <>
      <header class="navbar-bar">
        {/* Brand Logo */}
        <div class="navbar-start">
          <A href="/dashboard" class="navbar-brand">
            <div class="navbar-logo">D</div>
            <span class="navbar-brand-text">
              App <span class="navbar-brand-accent">Delivery</span>
            </span>
          </A>

          {/* Navigation Links (escritorio) */}
          <Show when={authStore.isAuthenticated()}>
            <nav class="navbar-nav">
              <For each={visibleItems()}>{(item) => renderLink(item, false)}</For>
            </nav>
          </Show>
        </div>

        {/* User Actions */}
        <div class="navbar-end">
          <RealtimeStatusBadge />
          <Show
            when={authStore.isAuthenticated()}
            fallback={
              <A href="/login" class="navbar-login">
                <Button variant="primary" size="sm">
                  Iniciar Sesión
                </Button>
              </A>
            }
          >
            <Show when={canAccess(authStore.userRole(), '/cart')}>
              <A href="/cart" class="navbar-cart" aria-label="Carrito">
                <ShoppingCart size={22} />
                <Show when={cartStore.totals().itemsCount > 0}>
                  <span class="navbar-count navbar-count--floating">
                    {cartStore.totals().itemsCount}
                  </span>
                </Show>
              </A>
            </Show>

            <div class="navbar-user-zone">
              <div class="navbar-user">
                <div class="navbar-avatar">
                  <UserIcon size={14} />
                </div>
                <div class="navbar-user-text">
                  <span class="navbar-user-name">{authStore.user()?.name}</span>
                  <span class="navbar-user-email">{authStore.user()?.email}</span>
                </div>
                <Badge role={authStore.user()?.role} />
              </div>

              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                icon={<LogOut size={16} />}
                title="Cerrar Sesión"
              >
                Salir
              </Button>
            </div>

            <button
              type="button"
              class="navbar-menu-btn"
              aria-label="Abrir menú"
              aria-expanded={isOpen() ? 'true' : 'false'}
              aria-controls="navbar-drawer"
              onClick={() => setIsOpen(true)}
            >
              <Menu size={24} />
            </button>
          </Show>
        </div>
      </header>

      {/* Cajón lateral (menos de 1024 px) */}
      <Show when={authStore.isAuthenticated()}>
        <div
          id="navbar-drawer"
          ref={drawerRef}
          class="navbar-drawer"
          classList={{ 'navbar-drawer--open': isOpen() }}
          role="dialog"
          aria-modal="true"
          aria-label="Menú de navegación"
        >
          <div class="navbar-drawer__backdrop" onClick={() => setIsOpen(false)} />
          <div class="navbar-drawer__panel">
            <div class="navbar-drawer__user">
              <span class="navbar-drawer__name">{authStore.user()?.name}</span>
              <Badge role={authStore.user()?.role} />
            </div>

            <nav class="navbar-drawer__nav">
              <For each={visibleItems()}>{(item) => renderLink(item, true)}</For>
            </nav>

            <Button
              variant="outline"
              fullWidth
              class="btn--touch"
              icon={<LogOut size={18} />}
              onClick={handleLogout}
            >
              Salir
            </Button>
          </div>
        </div>
      </Show>
    </>
  );
};