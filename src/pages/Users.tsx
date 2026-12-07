import { Component, createSignal, createMemo, onMount, For, Show } from 'solid-js';
import { MainLayout } from '@components/layout/MainLayout';
import { userService } from '@infrastructure/services';
import { authStore } from '@state/auth.store';
import { User, UserRole, CreateUserDTO } from '@core/entities/user.entity';
import { UserCard } from '@components/features/users/UserCard';
import { CreateUserModal } from '@components/features/users/CreateUserModal';
import { Input } from '@components/ui/Input';
import { Button } from '@components/ui/Button';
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
      <div style={{ display: 'flex', 'flex-direction': 'column', gap: '28px' }}>
        {/* Header */}
        <div style={{ display: 'flex', 'align-items': 'center', 'justify-content': 'space-between', 'flex-wrap': 'wrap', gap: '16px' }}>
          <div>
            <h1 style={{ 'font-size': '28px', 'font-weight': '800', color: 'var(--app-white)', margin: '0' }}>
              Gestión de Usuarios
            </h1>
            <p style={{ color: 'var(--text-secondary)', 'font-size': '14px', 'margin-top': '4px' }}>
              Administración centralizada de cuentas y roles para la plataforma delivery.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '12px' }}>
            <Button variant="outline" icon={<RefreshCw size={16} />} onClick={fetchUsers}>
              Refrescar
            </Button>
            <Button variant="primary" icon={<UserPlus size={16} />} onClick={() => setIsModalOpen(true)}>
              Nuevo Usuario
            </Button>
          </div>
        </div>

        {/* Search & Role Filter Bar */}
        <div
          style={{
            display: 'flex',
            'align-items': 'center',
            'justify-content': 'space-between',
            gap: '16px',
            'flex-wrap': 'wrap',
            'background-color': 'var(--app-dark-100)',
            padding: '16px',
            'border-radius': 'var(--radius-lg)',
            border: '1px solid var(--border-color)',
          }}
        >
          <div style={{ flex: '1', 'min-width': '260px' }}>
            <Input
              placeholder="Buscar por nombre o correo..."
              value={search()}
              onInput={(e) => setSearch(e.currentTarget.value)}
              icon={<Search size={18} />}
            />
          </div>

          {/* Role Filter Pills */}
          <div style={{ display: 'flex', gap: '8px', 'flex-wrap': 'wrap' }}>
            <For each={roles}>
              {(roleItem) => (
                <button
                  onClick={() => setSelectedRole(roleItem.key)}
                  style={{
                    padding: '8px 16px',
                    'border-radius': 'var(--radius-pill)',
                    'font-size': '13px',
                    'font-weight': '600',
                    border: '1px solid',
                    'border-color': selectedRole() === roleItem.key ? 'var(--app-green)' : 'var(--border-color)',
                    'background-color': selectedRole() === roleItem.key ? 'var(--app-green-light)' : 'transparent',
                    color: selectedRole() === roleItem.key ? 'var(--app-green)' : 'var(--text-secondary)',
                    cursor: 'pointer',
                    transition: 'var(--transition-fast)',
                  }}
                >
                  {roleItem.label}
                </button>
              )}
            </For>
          </div>
        </div>

        <Show when={error()}>
          <div role="alert" style={{ color: 'var(--app-danger)', padding: '12px', display: 'flex', gap: '8px' }}>
            <AlertCircle size={18} />
            <span>{error()}</span>
          </div>
        </Show>

        {/* Users List Grid */}
        <Show when={!isLoading()} fallback={<div style={{ color: 'var(--text-muted)', 'text-align': 'center', padding: '40px' }}>Cargando usuarios...</div>}>
          <Show
            when={filteredUsers().length > 0}
            fallback={
              <div
                style={{
                  'text-align': 'center',
                  padding: '60px 20px',
                  'background-color': 'var(--app-dark-100)',
                  'border-radius': 'var(--radius-lg)',
                  border: '1px dashed var(--border-color)',
                }}
              >
                <UsersIcon size={40} color="var(--app-gray-500)" />
                <h3 style={{ color: 'var(--app-white)', 'margin-top': '12px' }}>{error() ? 'No se pudo mostrar la lista' : 'No se encontraron usuarios'}</h3>
                <p style={{ color: 'var(--text-muted)', 'font-size': '14px', 'margin-top': '4px' }}>
                  Intenta cambiar los términos de búsqueda o el filtro de rol.
                </p>
              </div>
            }
          >
            <div style={{ display: 'grid', 'grid-template-columns': 'repeat(auto-fill, minmax(320px, 1fr))', gap: '20px' }}>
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
