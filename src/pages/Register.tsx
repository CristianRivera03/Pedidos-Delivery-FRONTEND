import { Component } from 'solid-js';
import { useNavigate } from '@solidjs/router';
import { RegisterForm } from '@components/features/auth/RegisterForm';
import { Sparkles } from 'lucide-solid';
import { Button } from '@components/ui/Button';
import './Auth.css';

export const Register: Component = () => {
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
            Crea tu cuenta y <br />
            <span class="auth-accent">empieza a gestionar</span>
          </h1>
          <p class="auth-hero__text">
            Registra tus datos para acceder a la plataforma de logística y gestión de pedidos.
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
            <h2 class="auth-title">Crear Cuenta</h2>
            <p class="auth-subtitle">Completa tus datos para registrarte como cliente.</p>
          </div>

          <RegisterForm />

          <div class="auth-switch">
            <span>¿Ya tienes una cuenta?</span>
            <Button
              variant="ghost"
              size="sm"
              type="button"
              onClick={() => navigate('/login')}
            >
              Iniciar Sesión
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};