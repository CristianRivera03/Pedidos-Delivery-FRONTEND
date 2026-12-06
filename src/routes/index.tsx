import { Component, JSX, Show } from 'solid-js';
import { Router, Route, Navigate } from '@solidjs/router';

import { Login } from '@pages/Login';
import { Register } from '@pages/Register';
import { Dashboard } from '@pages/Dashboard';
import { UsersPage } from '@pages/Users';
import { Catalog } from '@pages/Catalog';
import { CategoriesPage } from '@pages/Categories';
import { ProductsAdminPage } from '@pages/ProductsAdmin';
import { NotFound } from '@pages/NotFound';
import { NotAuthorized } from '@pages/NotAuthorized';
import { CartPage } from '@pages/Cart';
import { OrdersPage } from '@pages/orders/OrdersPage';
import { Availability } from '@pages/Availability';

import { authStore } from '@state/auth.store';
import { AppRoute, canAccess } from '@config/access';

// Guardia de rutas protegidas: sin sesión → /login; rol sin acceso → NotAuthorized (contrato §3.4)
const ProtectedRoute: Component<{ route: AppRoute; children: JSX.Element }> = (props) => {
  return (
    <Show when={authStore.isAuthenticated()} fallback={<Navigate href="/login" />}>
      <Show when={canAccess(authStore.userRole(), props.route)} fallback={<NotAuthorized />}>
        {props.children}
      </Show>
    </Show>
  );
};

// Login y registro solo sin sesión: con sesión → /dashboard
const GuestRoute: Component<{ children: JSX.Element }> = (props) => {
  return (
    <Show when={!authStore.isAuthenticated()} fallback={<Navigate href="/dashboard" />}>
      {props.children}
    </Show>
  );
};

export const AppRoutes: Component = () => {
  return (
    <Router>
      <Route path="/" component={() => <Navigate href="/dashboard" />} />

      <Route
        path="/login"
        component={() => (
          <GuestRoute>
            <Login />
          </GuestRoute>
        )}
      />

      <Route
        path="/register"
        component={() => (
          <GuestRoute>
            <Register />
          </GuestRoute>
        )}
      />

      <Route
        path="/dashboard"
        component={() => (
          <ProtectedRoute route="/dashboard">
            <Dashboard />
          </ProtectedRoute>
        )}
      />

      <Route
        path="/catalog"
        component={() => (
          <ProtectedRoute route="/catalog">
            <Catalog />
          </ProtectedRoute>
        )}
      />

      <Route
        path="/cart"
        component={() => (
          <ProtectedRoute route="/cart">
            <CartPage />
          </ProtectedRoute>
        )}
      />

      <Route
        path="/orders"
        component={() => (
          <ProtectedRoute route="/orders">
            <OrdersPage />
          </ProtectedRoute>
        )}
      />

      <Route
        path="/availability"
        component={() => (
          <ProtectedRoute route="/availability">
            <Availability />
          </ProtectedRoute>
        )}
      />

      <Route
        path="/categories"
        component={() => (
          <ProtectedRoute route="/categories">
            <CategoriesPage />
          </ProtectedRoute>
        )}
      />

      <Route
        path="/products-admin"
        component={() => (
          <ProtectedRoute route="/products-admin">
            <ProductsAdminPage />
          </ProtectedRoute>
        )}
      />

      <Route
        path="/users"
        component={() => (
          <ProtectedRoute route="/users">
            <UsersPage />
          </ProtectedRoute>
        )}
      />

      <Route path="*param" component={NotFound} />
    </Router>
  );
};
