export interface Product {
  id: string;
  categoryId: string;
  name: string;
  description?: string | null;
  price: number;
  stock: number;
  imageUrl?: string | null;
  isActive: boolean;
  /** Interruptor de "Agotado" (1.7). No toca el stock. */
  isAvailable: boolean;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Agotado si Cocina lo marcó como no disponible o si no queda stock (contrato §6.2).
 * `=== false` a propósito: mientras el backend no envíe el campo (antes de C3), el producto cuenta como disponible.
 */
export const isSoldOut = (p: Pick<Product, 'isAvailable' | 'stock'>): boolean =>
  p.isAvailable === false || p.stock <= 0;

export interface CreateProductDTO {
  categoryId: string;
  name: string;
  description?: string | null;
  price: number;
  stock: number;
  imageUrl?: string | null;
}

export interface UpdateProductDTO {
  categoryId?: string;
  name?: string;
  description?: string | null;
  price?: number;
  stock?: number;
  imageUrl?: string | null;
  isActive?: boolean;
}

export interface ProductFilterOptions {
  categoryId?: string;
  search?: string;
  activeOnly?: boolean;
  page?: number;
  limit?: number;
  all?: boolean;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface PaginatedProductsResult {
  items: Product[];
  pagination?: PaginationMeta;
}
