export interface Producto {
  id: string;
  nombre: string;
  categoria: string;
  stockInicial: number;
  stockMinimo: number;
  activo: boolean;
  /** Miniatura local opcional; nunca se transmite a la API ni se sincroniza entre dispositivos. */
  fotoLocal?: string;
}
