import { Component, createSignal, For, Show } from 'solid-js';
import { Portal } from 'solid-js/web';
import { UserRole, CreateUserDTO } from '@core/entities/user.entity';
import { Input } from '@components/ui/Input';
import { Button } from '@components/ui/Button';
import { ROLE_LABELS } from '@config/access';
import { X, UserPlus, Mail, Phone as PhoneIcon, Lock, User as UserIcon } from 'lucide-solid';

// Orden de las opciones del selector de rol; las etiquetas salen de ROLE_LABELS (RESTAURANT → "Cocina")
const ROLE_OPTIONS: UserRole[] = ['CUSTOMER', 'DELIVERY', 'RESTAURANT', 'ADMIN'];

export interface CreateUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (dto: CreateUserDTO) => Promise<void>;
}

export const CreateUserModal: Component<CreateUserModalProps> = (props) => {
  const [name, setName] = createSignal('');
  const [email, setEmail] = createSignal('');
  const [phone, setPhone] = createSignal('');
  const [password, setPassword] = createSignal('');
  const [role, setRole] = createSignal<UserRole>('CUSTOMER');
  const [isLoading, setIsLoading] = createSignal(false);
  const [error, setError] = createSignal('');

  const handleSubmit = async (e: Event) => {
    e.preventDefault();
    setError('');

    if (!name().trim() || !email().trim() || !phone().trim() || !password()) {
      setError('Por favor completa todos los campos requeridos.');
      return;
    }

    if (!/^\+?[0-9]{7,15}$/.test(phone().trim())) {
      setError('Ingresa un teléfono válido (7 a 15 dígitos).');
      return;
    }

    setIsLoading(true);
    try {
      await props.onSubmit({
        name: name().trim(),
        email: email().trim(),
        phone: phone().trim(),
        password: password(),
        role: role(),
      });
      setName('');
      setEmail('');
      setPhone('');
      setPassword('');
      setRole('CUSTOMER');
      props.onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al registrar usuario';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Show when={props.isOpen}>
      <Portal>
      <div class="modal-backdrop" onClick={props.onClose}>
        <div
          class="modal animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-user-title"
          onClick={(e) => e.stopPropagation()}
        >
          <div class="modal__header">
            <div class="users-modal__heading">
              <div class="users-modal__icon">
                <UserPlus size={18} />
              </div>
              <h2 id="create-user-title" class="users-modal__title">
                Nuevo Usuario
              </h2>
            </div>
            <button type="button" class="users-icon-btn" onClick={props.onClose} aria-label="Cerrar">
              <X size={20} />
            </button>
          </div>

          <form class="users-form" onSubmit={handleSubmit}>
            <div class="modal__body">
              <div class="form-grid">
                <Show when={error()}>
                  <div class="alert alert--error field--full" role="alert">
                    {error()}
                  </div>
                </Show>

                <div class="field--full">
                  <Input
                    label="Nombre Completo"
                    placeholder="Ej: Carlos Ramírez"
                    value={name()}
                    onInput={(e) => setName(e.currentTarget.value)}
                    icon={<UserIcon size={18} />}
                    required
                  />
                </div>

                <div class="field--full">
                  <Input
                    label="Correo Electrónico"
                    type="email"
                    placeholder="carlos@delivery.com"
                    value={email()}
                    onInput={(e) => setEmail(e.currentTarget.value)}
                    icon={<Mail size={18} />}
                    required
                  />
                </div>

                <Input
                  label="Teléfono"
                  type="tel"
                  inputmode="tel"
                  placeholder="Ej: 70123456"
                  value={phone()}
                  onInput={(e) => setPhone(e.currentTarget.value)}
                  icon={<PhoneIcon size={18} />}
                  required
                />

                <Input
                  label="Contraseña"
                  type="password"
                  placeholder="••••••••"
                  value={password()}
                  onInput={(e) => setPassword(e.currentTarget.value)}
                  icon={<Lock size={18} />}
                  required
                />

                <div class="field field--full">
                  <label class="field__label" for="create-user-role">
                    Rol de Usuario
                  </label>
                  <select
                    id="create-user-role"
                    class="field__control"
                    value={role()}
                    onChange={(e) => setRole(e.currentTarget.value as UserRole)}
                  >
                    <For each={ROLE_OPTIONS}>
                      {(value) => <option value={value}>{ROLE_LABELS[value]}</option>}
                    </For>
                  </select>
                </div>
              </div>
            </div>

            <div class="modal__footer">
              <Button variant="outline" class="btn--touch" onClick={props.onClose} type="button">
                Cancelar
              </Button>
              <Button variant="primary" class="btn--touch" isLoading={isLoading()} type="submit">
                Crear Usuario
              </Button>
            </div>
          </form>
        </div>
      </div>
      </Portal>
    </Show>
  );
};
