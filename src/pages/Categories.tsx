import { Component, createSignal, onMount, For, Show } from 'solid-js';
import { Portal } from 'solid-js/web';
import { MainLayout } from '@components/layout/MainLayout';
import { Category, CreateCategoryDTO, UpdateCategoryDTO } from '@core/entities/category.entity';
import { categoryService } from '@infrastructure/services';
import { authStore } from '@state/auth.store';
import { Button } from '@components/ui/Button';
import { Input } from '@components/ui/Input';
import './Categories.css';
import { Plus, Edit, Trash2, Tag, RefreshCw, AlertCircle, CheckCircle2, X } from 'lucide-solid';

export const CategoriesPage: Component = () => {
  const [categories, setCategories] = createSignal<Category[]>([]);
  const [isLoading, setIsLoading] = createSignal<boolean>(false);
  const [error, setError] = createSignal<string | null>(null);
  const [successMsg, setSuccessMsg] = createSignal<string | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = createSignal<boolean>(false);
  const [editingCategory, setEditingCategory] = createSignal<Category | null>(null);
  const [formData, setFormData] = createSignal<{ name: string; description: string; isActive: boolean }>({
    name: '',
    description: '',
    isActive: true,
  });
  const [modalError, setModalError] = createSignal<string | null>(null);
  const [isSubmitting, setIsSubmitting] = createSignal<boolean>(false);

  // Delete modal state
  const [deletingId, setDeletingId] = createSignal<string | null>(null);

  const fetchCategories = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await categoryService.getCategories({ activeOnly: false });
      setCategories(data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al cargar las categorías';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  onMount(() => {
    fetchCategories();
  });

  const openCreateModal = () => {
    setEditingCategory(null);
    setFormData({ name: '', description: '', isActive: true });
    setModalError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (category: Category) => {
    setEditingCategory(category);
    setFormData({
      name: category.name,
      description: category.description || '',
      isActive: category.isActive,
    });
    setModalError(null);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingCategory(null);
    setModalError(null);
  };

  const handleSubmit = async (e: Event) => {
    e.preventDefault();
    setModalError(null);

    const name = formData().name.trim();
    if (!name) {
      setModalError('El nombre de la categoría es requerido.');
      return;
    }
    if (name.length > 100) {
      setModalError('El nombre no puede exceder 100 caracteres.');
      return;
    }

    const token = authStore.token();
    if (!token) {
      setModalError('Sesión no válida. Vuelve a iniciar sesión.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingCategory()) {
        const dto: UpdateCategoryDTO = {
          name,
          description: formData().description.trim() || null,
          isActive: formData().isActive,
        };
        await categoryService.updateCategory(editingCategory()!.id, dto, token);
        setSuccessMsg(`Categoría "${name}" actualizada con éxito.`);
      } else {
        const dto: CreateCategoryDTO = {
          name,
          description: formData().description.trim() || null,
        };
        await categoryService.createCategory(dto, token);
        setSuccessMsg(`Categoría "${name}" creada con éxito.`);
      }
      closeModal();
      fetchCategories();
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al guardar la categoría';
      setModalError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    const token = authStore.token();
    if (!token) return;

    try {
      await categoryService.deleteCategory(id, token);
      setSuccessMsg('Categoría eliminada con éxito (Soft Delete).');
      setDeletingId(null);
      fetchCategories();
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al eliminar la categoría';
      setError(msg);
      setDeletingId(null);
    }
  };

  return (
    <MainLayout>
      <div class="page">
        {/* Encabezado */}
        <div class="page-header">
          <div>
            <h1 class="page-header__title">Gestión de Categorías</h1>
            <p class="categories-subtitle">Administra las categorías del menú.</p>
          </div>

          <div class="page-header__actions">
            <Button variant="outline" size="sm" class="btn--touch" onClick={fetchCategories} icon={<RefreshCw size={14} />}>
              Refrescar
            </Button>
            <Button variant="primary" class="btn--touch" onClick={openCreateModal} icon={<Plus size={16} />}>
              Nueva Categoría
            </Button>
          </div>
        </div>

        {/* Notificaciones */}
        <Show when={successMsg()}>
          <div class="alert alert--success animate-fade-in" role="status">
            <CheckCircle2 size={18} />
            <span>{successMsg()}</span>
          </div>
        </Show>

        <Show when={error()}>
          <div class="alert alert--error" role="alert">
            <AlertCircle size={18} />
            <span>{error()}</span>
          </div>
        </Show>

        {/* Tabla de categorías */}
        <div class="categories-table-card">
          <Show when={isLoading()}>
            <div class="categories-loading">
              <RefreshCw size={24} class="categories-spin" />
              <span>Cargando categorías...</span>
            </div>
          </Show>

          <Show when={!isLoading() && categories().length === 0}>
            <div class="empty-state">
              <Tag size={40} />
              <p class="categories-empty__title">No hay categorías registradas</p>
              <p>Haz clic en "Nueva Categoría" para crear la primera.</p>
            </div>
          </Show>

          <Show when={!isLoading() && categories().length > 0}>
            <div class="categories-table-wrap">
              <table class="data-table data-table--stack">
                <thead>
                  <tr>
                    <th>Nombre</th>
                    <th>Descripción</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  <For each={categories()}>
                    {(cat) => (
                      <tr>
                        <td data-label="Nombre" class="categories-cell--main">
                          <div class="categories-name">
                            <div class="categories-icon">
                              <Tag size={16} />
                            </div>
                            <span class="categories-name__text">{cat.name}</span>
                          </div>
                        </td>
                        <td data-label="Descripción" class="categories-desc">
                          {cat.description || <span class="categories-desc--empty">Sin descripción</span>}
                        </td>
                        <td data-label="Estado">
                          <span class={`badge ${cat.isActive ? 'badge--success' : 'badge--neutral'}`}>
                            {cat.isActive ? 'ACTIVA' : 'INACTIVA'}
                          </span>
                        </td>
                        <td data-label="Acciones" class="categories-cell--actions">
                          <div class="categories-actions">
                            <Button variant="ghost" size="sm" class="btn--touch" onClick={() => openEditModal(cat)} icon={<Edit size={14} />}>
                              Editar
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              class="btn--touch categories-actions__danger"
                              onClick={() => setDeletingId(cat.id)}
                              icon={<Trash2 size={14} />}
                            >
                              Eliminar
                            </Button>
                          </div>
                        </td>
                      </tr>
                    )}
                  </For>
                </tbody>
              </table>
            </div>
          </Show>
        </div>

        {/* Modal de crear / editar (pantalla completa en móvil) */}
        <Show when={isModalOpen()}>
          <Portal>
          <div class="modal-backdrop">
            <div class="modal animate-fade-in" role="dialog" aria-modal="true" aria-labelledby="category-modal-title">
              <div class="modal__header">
                <h3 id="category-modal-title" class="categories-modal__title">
                  {editingCategory() ? 'Editar Categoría' : 'Nueva Categoría'}
                </h3>
                <button type="button" class="categories-icon-btn" onClick={closeModal} aria-label="Cerrar">
                  <X size={20} />
                </button>
              </div>

              <form class="categories-form" onSubmit={handleSubmit}>
                <div class="modal__body">
                  <div class="form-grid">
                    <Show when={modalError()}>
                      <div class="alert alert--error field--full" role="alert">
                        <AlertCircle size={16} />
                        <span>{modalError()}</span>
                      </div>
                    </Show>

                    <div class="field--full">
                      <Input
                        label="Nombre de la Categoría *"
                        placeholder="ej. Hamburguesas, Bebidas, Postres"
                        value={formData().name}
                        onInput={(e) => setFormData({ ...formData(), name: e.currentTarget.value })}
                        required
                      />
                    </div>

                    <div class="field field--full">
                      <label class="field__label" for="category-description">
                        Descripción
                      </label>
                      <textarea
                        id="category-description"
                        class="field__control categories-textarea"
                        rows={3}
                        placeholder="Descripción opcional de la categoría..."
                        value={formData().description}
                        onInput={(e) => setFormData({ ...formData(), description: e.currentTarget.value })}
                      />
                    </div>

                    <Show when={editingCategory()}>
                      <div class="field--full">
                        <label class="categories-check" for="isActiveCat">
                          <input
                            class="categories-check__input"
                            type="checkbox"
                            id="isActiveCat"
                            checked={formData().isActive}
                            onChange={(e) => setFormData({ ...formData(), isActive: e.currentTarget.checked })}
                          />
                          <span>Categoría Activa en el Menú</span>
                        </label>
                      </div>
                    </Show>
                  </div>
                </div>

                <div class="modal__footer">
                  <Button type="button" variant="outline" class="btn--touch" onClick={closeModal}>
                    Cancelar
                  </Button>
                  <Button type="submit" variant="primary" class="btn--touch" isLoading={isSubmitting()}>
                    {editingCategory() ? 'Guardar Cambios' : 'Crear Categoría'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
          </Portal>
        </Show>

        {/* Modal de confirmación de borrado */}
        <Show when={deletingId()}>
          <Portal>
          <div class="modal-backdrop">
            <div class="modal categories-confirm animate-fade-in" role="alertdialog" aria-modal="true" aria-labelledby="category-delete-title">
              <div class="modal__body stack">
                <div class="categories-confirm__head">
                  <Trash2 size={24} />
                  <h3 id="category-delete-title" class="categories-confirm__title">Confirmar Eliminación</h3>
                </div>
                <p class="categories-confirm__text">
                  ¿Estás seguro de que deseas eliminar esta categoría? Se aplicará un Soft Delete (`deletedAt`).
                </p>
              </div>
              <div class="modal__footer">
                <Button variant="outline" fullWidth class="btn--touch" onClick={() => setDeletingId(null)}>
                  Cancelar
                </Button>
                <Button variant="danger" fullWidth class="btn--touch" onClick={() => handleDelete(deletingId()!)}>
                  Sí, Eliminar
                </Button>
              </div>
            </div>
          </div>
          </Portal>
        </Show>
      </div>
    </MainLayout>
  );
};
