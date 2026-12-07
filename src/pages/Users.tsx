import { Component, createSignal, createMemo, onMount, For, Show } from 'solid-js';
import { MainLayout } from '@components/layout/MainLayout';
import { userService } from '@infrastructure/services';
import { authStore } from '@state/auth.store';
import { User, UserRole, CreateUserDTO } from '@core/entities/user.entity';
import { UserCard } from '@components/features/users/UserCard';
import { CreateUserModal } from '@components/features/users/CreateUserModal';
import { Input } from '@components/ui/Input';
import { Button } from '@components/ui/Button';
import './Users.css';
import { Search, UserPlus, Users as UsersIcon, RefreshCw, AlertCircle } from 'lucide-solid';

export const UsersPage: Component = () => {
  const [users, setUsers] = createSignal<User[]>([]);
  const [search, setSearch] = createSignal('');
  const [selectedRole, setSelectedRole] = createSignal<UserRole | 'ALL'>('ALL');
  const [isLoading, setIsLoading] = createSignal(true);
  const [error, setError] = createSignal<string | null>(null);
  const [isModalOpen, setIsModalOpen] = createSignal(false);

  const fetchUsers = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await userService.getUsers(authStore.token() || '');
      setUsers(data);
    } catch (err: unknown) {
      setUsers([]);
      setError(err instanceof Error ? err.message : 'No se pudieron cargar los usuarios');
    } finally {
      setIsLoading(false);
    }
  };

  onMount(() => { fetchUsers(); });

  const handleCreateUser = async (dto: CreateUserDTO) => {
    setError(null);
    // El modal captura el error y permanece abierto si el servidor rechaza el alta.
    const newUser = await userService.createUser(dto, authStore.token() || '');
    setUsers((prev) => [newUser, ...prev]);
  };

  const handleDeleteUser = async (id: string) => {
    setError(null);
    try {
      await userService.deleteUser(id, authStore.token() || '');
      setUsers((prev) => prev.filter((u) => u.id !== id));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar el usuario');
    }
  };

  const filteredUsers = createMemo(() => {
    return users().filter((user) => {
      const matchesSearch =
        user.name.toLowerCase().includes(search().toLowerCase()) ||
        user.email.toLowerCase().includes(search().toLowerCase());
      const matchesRole = selectedRole() === 'ALL' || user.role === selectedRole();
      return matchesSearch && matchesRole;
    });
  });

  const roles: Array<{ key: UserRole | 'ALL'; label: string }> = [
    { key: 'ALL', label: 'Todos' },
    { key: 'ADMIN', label: 'Admins' },
    { key: 'DELIVERY', label: 'Repartidores' },
    { key: 'RESTAURANT', label: 'Restaurantes' },
    { key: 'CUSTOMER', label: 'Clientes' },
  ];

  return (
    <MainLayout>
      <div class="page">
        {/* Encabezado */}
        <div class="page-header">
          <div>
            <h1 class="page-header__title">Gestión de Usuarios</h1>
            <p class="users-subtitle">
              Administración centralizada de cuentas y roles para la plataforma delivery.
            </p>
          </div>

          <div class="page-header__actions">
            <Button variant="outline" class="btn--touch" icon={<RefreshCw size={16} />} onClick={fetchUsers}>
              Refrescar
            </Button>
            <Button variant="primary" class="btn--touch" icon={<UserPlus size={16} />} onClick={() => setIsModalOpen(true)}>
              Nuevo Usuario
            </Button>
          </div>
        </div>

        {/* Buscador (a todo el ancho en móvil) y pestañas de rol */}
        <div class="card users-toolbar">
          <div class="users-search">
            <Input
              placeholder="Buscar por nombre o correo..."
              aria-label="Buscar usuario por nombre o correo"
              value={search()}
              onInput={(e) => setSearch(e.currentTarget.value)}
              icon={<Search size={18} />}
            />
          </div>

          {/* Pestañas de rol: se desplazan dentro de su contenedor, no la página */}
          <div class="users-tabs" role="group" aria-label="Filtrar por rol">
            <For each={roles}>
              {(roleItem) => (
                <button
                  type="button"
                  class={`users-tab${selectedRole() === roleItem.key ? ' users-tab--active' : ''}`}
                  aria-pressed={selectedRole() === roleItem.key}
                  onClick={() => setSelectedRole(roleItem.key)}
                >
                  {roleItem.label}
                </button>
              )}
            </For>
          </div>
        </div>

        <Show when={error()}>
          <div class="alert alert--error" role="alert">
            <AlertCircle size={18} />
            <span>{error()}</span>
          </div>
        </Show>

        {/* Lista de usuarios */}
        <Show when={!isLoading()} fallback={<div class="users-loading">Cargando usuarios...</div>}>
          <Show
            when={filteredUsers().length > 0}
            fallback={
              <div class="empty-state users-empty">
                <UsersIcon size={40} />
                <h3 class="users-empty__title">{error() ? 'No se pudo mostrar la lista' : 'No se encontraron usuarios'}</h3>
                <p>Intenta cambiar los términos de búsqueda o el filtro de rol.</p>
              </div>
            }
          >
            <div class="grid-cards">
              <For each={filteredUsers()}>
                {(user) => <UserCard user={user} onDelete={handleDeleteUser} />}
              </For>
            </div>
          </Show>
        </Show>

        <CreateUserModal
          isOpen={isModalOpen()}
          onClose={() => setIsModalOpen(false)}
          onSubmit={handleCreateUser}
        />
      </div>
    </MainLayout>
  );
};
