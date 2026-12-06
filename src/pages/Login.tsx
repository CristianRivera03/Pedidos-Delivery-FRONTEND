import { Component } from 'solid-js';
import { useNavigate } from '@solidjs/router';
import { Button } from '@components/ui/Button';
import { LoginForm } from '@components/features/auth/LoginForm';
import { Sparkles } from 'lucide-solid';
import './Auth.css';

export const Login: Component = () => {
  const navigate = useNavigate();

  return (
    <div class="auth-page">
      {/* Hero: only from 1024px up */}
      <div class="auth-hero">
        <div>
          <div class="auth-hero__tag">
            <Sparkles size={14} />
            <span>SISTEMA ENTERPRISE DELIVERY</span>
          </div>
          <h1 class="auth-hero__title">
            Entregas rápidas con <br />
            <span class="auth-accent">Máxima Eficiencia</span>
          </h1>
          <p class="auth-hero__text">
            Plataforma de logística y gestión de pedidos delivery optimizada en tiempo real.
          </p>
        </div>

        <div class="auth-hero__footer">App Delivery &copy; {new Date().getFullYear()}</div>
      </div>

      <div class="auth-panel">
        <div class="auth-box">
          <div class="auth-brand">
            <span class="auth-brand__logo" aria-hidden="true">
              D
            </span>
            <span class="auth-brand__name">
              App <span class="auth-accent">Delivery</span>
            </span>
          </div>

          <div class="auth-header">
            <h2 class="auth-title">Iniciar Sesión</h2>
            <p class="auth-subtitle">Ingresa tus credenciales para acceder al panel.</p>
          </div>

          <LoginForm />

          <div class="auth-switch">
            <span>¿No tienes una cuenta?</span>
            <Button
              variant="ghost"
              size="sm"
              type="button"
              onClick={() => navigate('/register')}
            >
              Crear Cuenta
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
