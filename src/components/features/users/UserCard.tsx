import { Component, Show } from 'solid-js';
import { User } from '@core/entities/user.entity';
import { Badge } from '@components/ui/Badge';
import { Button } from '@components/ui/Button';
import { Mail, Phone, Calendar, Trash2, CheckCircle } from 'lucide-solid';

export interface UserCardProps {
  user: User;
  onDelete?: (id: string) => void;
}

export const UserCard: Component<UserCardProps> = (props) => {
  const formattedDate = () => {
    if (!props.user.createdAt) return 'Fecha no registrada';
    return new Date(props.user.createdAt).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <div class="card users-card">
      <div class="users-card__top">
        <div class="users-card__identity">
          <div class="users-card__avatar">{props.user.name.charAt(0).toUpperCase()}</div>
          <div class="users-card__info">
            <h3 class="users-card__name">{props.user.name}</h3>
            <div class="users-card__contact">
              <div class="users-card__line">
                <Mail size={14} />
                <span>{props.user.email}</span>
              </div>
              <Show when={props.user.phone}>
                <div class="users-card__line">
                  <Phone size={14} />
                  <span>{props.user.phone}</span>
                </div>
              </Show>
            </div>
          </div>
        </div>

        <Badge role={props.user.role} />
      </div>

      <div class="users-card__meta">
        <div class="users-card__line">
          <Calendar size={14} />
          <span>Registrado: {formattedDate()}</span>
        </div>

        <div class="users-card__line">
          <Show when={props.user.isActive} fallback={<Badge variant="danger">Inactivo</Badge>}>
            <span class="users-card__active">
              <CheckCircle size={14} /> Activo
            </span>
          </Show>
        </div>
      </div>

      <Show when={props.onDelete}>
        <div class="users-card__actions">
          <Button
            variant="ghost"
            size="sm"
            class="btn--touch users-card__delete"
            onClick={() => props.onDelete?.(props.user.id)}
            icon={<Trash2 size={14} />}
          >
            Eliminar
          </Button>
        </div>
      </Show>
    </div>
  );
};
