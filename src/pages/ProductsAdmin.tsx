import { Component, createSignal, onMount, For, Show } from 'solid-js';
import { Portal } from 'solid-js/web';
import { MainLayout } from '@components/layout/MainLayout';
import { Product, CreateProductDTO, UpdateProductDTO, PaginationMeta, isSoldOut } from '@core/entities/product.entity';
import { Category } from '@core/entities/category.entity';
import { productService, categoryService } from '@infrastructure/services';
import { authStore } from '@state/auth.store';
import { Button } from '@components/ui/Button';
import { Input } from '@components/ui/Input';
import './Products.css';
import { Plus, Edit, Trash2, Package, Search, RefreshCw, AlertCircle, CheckCircle2, X, ChevronLeft, ChevronRight, Image } from 'lucide-solid';

export const ProductsAdminPage: Component = () => {
  const [products, setProducts] = createSignal<Product[]>([]);
  const [categories, setCategories] = createSignal<Category[]>([]);
  const [filterCategory, setFilterCategory] = createSignal<string>('');
  const [searchQuery, setSearchQuery] = createSignal<string>('');
  const [page, setPage] = createSignal<number>(1);
  const [limit] = createSignal<number>(10);
  const [pagination, setPagination] = createSignal<PaginationMeta | null>(null);

  const [isLoading, setIsLoading] = createSignal<boolean>(false);
  const [error, setError] = createSignal<string | null>(null);
  const [successMsg, setSuccessMsg] = createSignal<string | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = createSignal<boolean>(false);
  const [editingProduct, setEditingProduct] = createSignal<Product | null>(null);
  const [formData, setFormData] = createSignal<{
    categoryId: string;
    name: string;
    description: string;
    price: string;
    stock: string;
    imageUrl: string;
    isActive: boolean;
  }>({
    categoryId: '',
    name: '',
    description: '',
    price: '0.00',
    stock: '0',
    imageUrl: '',
    isActive: true,
  });
  const [modalError, setModalError] = createSignal<string | null>(null);
  const [isSubmitting, setIsSubmitting] = createSignal<boolean>(false);

  // Delete modal state
  const [deletingId, setDeletingId] = createSignal<string | null>(null);

  const fetchCategories = async () => {
    try {
      const data = await categoryService.getCategories({ activeOnly: true });
      setCategories(data);
    } catch (err: unknown) {
      console.error('Error al obtener categorías:', err);
    }
  };

  const fetchProducts = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await productService.getProducts({
        categoryId: filterCategory() || undefined,
        search: searchQuery() || undefined,
        activeOnly: false,
        page: page(),
        limit: limit(),
      });
      setProducts(res.items);
      setPagination(res.pagination || null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al cargar productos';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  onMount(() => {
    fetchCategories();
    fetchProducts();
  });

  const openCreateModal = () => {
    const firstCategory = categories().length > 0 ? categories()[0].id : '';
    setEditingProduct(null);
    setFormData({
      categoryId: firstCategory,
      name: '',
      description: '',
      price: '',
      stock: '0',
      imageUrl: '',
      isActive: true,
    });
    setModalError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (prod: Product) => {
    setEditingProduct(prod);
    setFormData({
      categoryId: prod.categoryId,
      name: prod.name,
      description: prod.description || '',
      price: String(prod.price),
      stock: String(prod.stock),
      imageUrl: prod.imageUrl || '',
      isActive: prod.isActive,
    });
    setModalError(null);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingProduct(null);
    setModalError(null);
  };

  const handleSubmit = async (e: Event) => {
    e.preventDefault();
    setModalError(null);

    const categoryId = formData().categoryId;
    const name = formData().name.trim();
    const priceNum = parseFloat(formData().price);
    const stockNum = parseInt(formData().stock, 10);

    // Dynamic validations matching Domain & Zod constraints
    if (!categoryId) {
      setModalError('Debes seleccionar una categoría.');
      return;
    }
    if (!name || name.length < 2) {
      setModalError('El nombre del producto debe tener al menos 2 caracteres.');
      return;
    }
    if (name.length > 150) {
      setModalError('El nombre no puede exceder 150 caracteres.');
      return;
    }
    if (isNaN(priceNum) || priceNum <= 0) {
      setModalError('El precio debe ser un número mayor a 0 (precio > 0).');
      return;
    }
    if (isNaN(stockNum) || stockNum < 0) {
      setModalError('El stock debe ser un número entero mayor o igual a 0 (stock >= 0).');
      return;
    }

    const token = authStore.token();
    if (!token) {
      setModalError('Sesión expirada. Vuelve a iniciar sesión.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingProduct()) {
        const dto: UpdateProductDTO = {
          categoryId,
          name,
          description: formData().description.trim() || null,
          price: priceNum,
          stock: stockNum,
          imageUrl: formData().imageUrl.trim() || null,
          isActive: formData().isActive,
        };
        await productService.updateProduct(editingProduct()!.id, dto, token);
        setSuccessMsg(`Producto "${name}" actualizado exitosamente.`);
      } else {
        const dto: CreateProductDTO = {
          categoryId,
          name,
          description: formData().description.trim() || null,
          price: priceNum,
          stock: stockNum,
          imageUrl: formData().imageUrl.trim() || null,
        };
        await productService.createProduct(dto, token);
        setSuccessMsg(`Producto "${name}" creado exitosamente.`);
      }
      closeModal();
      fetchProducts();
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al guardar el producto';
      setModalError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    const token = authStore.token();
    if (!token) return;

    try {
      await productService.deleteProduct(id, token);
      setSuccessMsg('Producto eliminado exitosamente (Soft Delete).');
      setDeletingId(null);
      fetchProducts();
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al eliminar producto';
      setError(msg);
      setDeletingId(null);
    }
  };

  const getCategoryName = (catId: string) => {
    const found = categories().find((c) => c.id === catId);
    return found ? found.name : 'Categoría';
  };

  return (
    <MainLayout>
      <div class="page">
        {/* Encabezado */}
        <div class="page-header">
          <div>
            <h1 class="page-header__title">Gestión de Productos</h1>
            <p class="products-subtitle">
              Administración completa del catálogo, precios (precio &gt; 0) y control de stock (stock &gt;= 0).
            </p>
          </div>

          <div class="page-header__actions">
            <Button variant="outline" size="sm" class="btn--touch" onClick={fetchProducts} icon={<RefreshCw size={14} />}>
              Refrescar
            </Button>
            <Button variant="primary" class="btn--touch" onClick={openCreateModal} icon={<Plus size={16} />}>
              Nuevo Producto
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

        {/* Buscador y filtro de categoría (apilados en móvil) */}
        <div class="card products-filters">
          <div class="products-filters__search">
            <Input
              type="text"
              placeholder="Buscar por nombre de producto..."
              aria-label="Buscar producto por nombre"
              value={searchQuery()}
              onInput={(e) => {
                setSearchQuery(e.currentTarget.value);
                setPage(1);
                fetchProducts();
              }}
              icon={<Search size={18} />}
            />
          </div>

          <div class="products-filters__category">
            <select
              class="field__control"
              aria-label="Filtrar por categoría"
              value={filterCategory()}
              onChange={(e) => {
                setFilterCategory(e.currentTarget.value);
                setPage(1);
                fetchProducts();
              }}
            >
              <option value="">Todas las Categorías</option>
              <For each={categories()}>
                {(cat) => <option value={cat.id}>{cat.name}</option>}
              </For>
            </select>
          </div>
        </div>

        {/* Tabla de productos */}
        <div class="products-table-card">
          <Show when={isLoading()}>
            <div class="products-loading">
              <RefreshCw size={24} class="products-spin" />
              <span>Cargando productos...</span>
            </div>
          </Show>

          <Show when={!isLoading() && products().length === 0}>
            <div class="empty-state">
              <Package size={40} />
              <p class="products-empty__title">No se encontraron productos</p>
              <p>Crea un nuevo producto o limpia los filtros.</p>
            </div>
          </Show>

          <Show when={!isLoading() && products().length > 0}>
            <div class="products-table-wrap">
              <table class="data-table data-table--stack">
                <thead>
                  <tr>
                    <th>Producto</th>
                    <th>Categoría</th>
                    <th>Precio</th>
                    <th>Stock</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  <For each={products()}>
                    {(prod) => (
                      <tr>
                        <td data-label="Producto" class="products-cell--main">
                          <div class="products-product">
                            <div class="products-thumb">
                              <Show when={prod.imageUrl} fallback={<Image size={20} />}>
                                <img class="products-thumb__img" src={prod.imageUrl!} alt={prod.name} />
                              </Show>
                            </div>
                            <div>
                              <div class="products-name">{prod.name}</div>
                              <div class="products-desc">{prod.description || 'Sin descripción'}</div>
                            </div>
                          </div>
                        </td>
                        <td data-label="Categoría">
                          <span class="products-category">{getCategoryName(prod.categoryId)}</span>
                        </td>
                        <td data-label="Precio" class="products-price">
                          ${Number(prod.price).toFixed(2)}
                        </td>
                        <td data-label="Stock">
                          <span class="products-stock">
                            <span class={`badge ${prod.stock > 0 ? 'badge--success' : 'badge--danger'}`}>
                              {prod.stock} un.
                            </span>
                            {/* Badge "Agotado" de J3: se conserva tal cual */}
                            <Show when={isSoldOut(prod)}>
                              <span class="badge badge--danger">Agotado</span>
                            </Show>
                          </span>
                        </td>
                        <td data-label="Estado">
                          <span class={`badge ${prod.isActive ? 'badge--info' : 'badge--neutral'}`}>
                            {prod.isActive ? 'ACTIVO' : 'INACTIVO'}
                          </span>
                        </td>
                        <td data-label="Acciones" class="products-cell--actions">
                          <div class="products-actions">
                            <Button variant="ghost" size="sm" class="btn--touch" onClick={() => openEditModal(prod)} icon={<Edit size={14} />}>
                              Editar
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              class="btn--touch products-actions__danger"
                              onClick={() => setDeletingId(prod.id)}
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

          {/* Paginación */}
          <Show when={pagination() && pagination()!.totalPages > 1}>
            <div class="products-pagination">
              <span class="products-pagination__info">
                Página <strong>{pagination()?.page}</strong> de <strong>{pagination()?.totalPages}</strong> ({pagination()?.totalItems} productos)
              </span>
              <div class="products-pagination__actions">
                <Button
                  variant="outline"
                  size="sm"
                  class="btn--touch"
                  disabled={!pagination()?.hasPreviousPage}
                  onClick={() => { setPage(page() - 1); fetchProducts(); }}
                  icon={<ChevronLeft size={16} />}
                >
                  Anterior
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  class="btn--touch"
                  disabled={!pagination()?.hasNextPage}
                  onClick={() => { setPage(page() + 1); fetchProducts(); }}
                  icon={<ChevronRight size={16} />}
                >
                  Siguiente
                </Button>
              </div>
            </div>
          </Show>
        </div>

        {/* Modal de crear / editar (pantalla completa en móvil) */}
        <Show when={isModalOpen()}>
          <Portal>
          <div class="modal-backdrop">
            <div class="modal animate-fade-in" role="dialog" aria-modal="true" aria-labelledby="product-modal-title">
              <div class="modal__header">
                <h3 id="product-modal-title" class="products-modal__title">
                  {editingProduct() ? 'Editar Producto' : 'Nuevo Producto'}
                </h3>
                <button type="button" class="products-icon-btn" onClick={closeModal} aria-label="Cerrar">
                  <X size={20} />
                </button>
              </div>

              <form class="products-form" onSubmit={handleSubmit}>
                <div class="modal__body">
                  <div class="form-grid">
                    <Show when={modalError()}>
                      <div class="alert alert--error field--full" role="alert">
                        <AlertCircle size={16} />
                        <span>{modalError()}</span>
                      </div>
                    </Show>

                    <div class="field field--full">
                      <label class="field__label" for="product-category">
                        Categoría *
                      </label>
                      <select
                        id="product-category"
                        class="field__control"
                        value={formData().categoryId}
                        onChange={(e) => setFormData({ ...formData(), categoryId: e.currentTarget.value })}
                        required
                      >
                        <option value="" disabled>Selecciona una categoría</option>
                        <For each={categories()}>
                          {(cat) => <option value={cat.id}>{cat.name}</option>}
                        </For>
                      </select>
                    </div>

                    <div class="field--full">
                      <Input
                        label="Nombre del Producto *"
                        placeholder="ej. Hamburguesa Doble Queso"
                        value={formData().name}
                        onInput={(e) => setFormData({ ...formData(), name: e.currentTarget.value })}
                        required
                      />
                    </div>

                    <Input
                      label="Precio ($) * (precio > 0)"
                      type="number"
                      inputmode="decimal"
                      step="0.01"
                      placeholder="9.99"
                      value={formData().price}
                      onInput={(e) => setFormData({ ...formData(), price: e.currentTarget.value })}
                      required
                    />

                    <Input
                      label="Stock (unidades) * (stock >= 0)"
                      type="number"
                      inputmode="numeric"
                      step="1"
                      placeholder="25"
                      value={formData().stock}
                      onInput={(e) => setFormData({ ...formData(), stock: e.currentTarget.value })}
                      required
                    />

                    <div class="field--full">
                      <Input
                        label="URL de Imagen (Opcional)"
                        inputmode="url"
                        placeholder="https://ejemplo.com/imagen.jpg"
                        value={formData().imageUrl}
                        onInput={(e) => setFormData({ ...formData(), imageUrl: e.currentTarget.value })}
                      />
                    </div>

                    <Show when={formData().imageUrl}>
                      <div class="products-preview field--full">
                        <img
                          class="products-preview__img"
                          src={formData().imageUrl}
                          alt="Vista previa de la imagen"
                          onError={(e) => (e.currentTarget.style.display = 'none')}
                        />
                      </div>
                    </Show>

                    <div class="field field--full">
                      <label class="field__label" for="product-description">
                        Descripción (Opcional)
                      </label>
                      <textarea
                        id="product-description"
                        class="field__control products-textarea"
                        rows={3}
                        placeholder="Ingredientes o descripción del producto..."
                        value={formData().description}
                        onInput={(e) => setFormData({ ...formData(), description: e.currentTarget.value })}
                      />
                    </div>

                    <Show when={editingProduct()}>
                      <div class="field--full">
                        <label class="products-check" for="isActiveProd">
                          <input
                            class="products-check__input"
                            type="checkbox"
                            id="isActiveProd"
                            checked={formData().isActive}
                            onChange={(e) => setFormData({ ...formData(), isActive: e.currentTarget.checked })}
                          />
                          <span>Producto Activo en el Menú</span>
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
                    {editingProduct() ? 'Guardar Cambios' : 'Crear Producto'}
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
            <div class="modal products-confirm animate-fade-in" role="alertdialog" aria-modal="true" aria-labelledby="product-delete-title">
              <div class="modal__body stack">
                <div class="products-confirm__head">
                  <Trash2 size={24} />
                  <h3 id="product-delete-title" class="products-confirm__title">Confirmar Eliminación</h3>
                </div>
                <p class="products-confirm__text">
                  ¿Estás seguro de eliminar este producto? Se aplicará Soft Delete (`deletedAt`).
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
