import { Component, inject } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, ValidatorFn } from '@angular/forms';
import {
  IonBadge,
  IonButton,
  IonCard,
  IonCardContent,
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonInput,
  IonItem,
  IonList,
  IonNote,
} from '@ionic/angular';

import { Producto } from '../models/producto.model';
import { NegocioService } from '../services/negocio.service';
import { ProductoIconoService } from '../services/producto-icono.service';

const textoObligatorio: ValidatorFn = (control: AbstractControl): ValidationErrors | null =>
  typeof control.value === 'string' && control.value.trim() ? null : { requerido: true };

const enteroNoNegativo: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const valor = control.value;
  if (valor === null || valor === '' || typeof valor !== 'number' || !Number.isInteger(valor) || valor < 0) {
    return { enteroNoNegativo: true };
  }
  return null;
};

@Component({
  selector: 'app-home',
  standalone: true,
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  imports: [
    ReactiveFormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonInput,
    IonButton,
    IonList,
    IonItem,
    IonNote,
    IonCard,
    IonCardContent,
    IonBadge,
  ],
})
export class HomePage {
  private readonly negocio = inject(NegocioService);
  private readonly iconos = inject(ProductoIconoService);
  private readonly formBuilder = inject(FormBuilder);

  readonly productosConStock = this.negocio.productosConStock;
  readonly formulario = this.formBuilder.group({
    nombre: ['', textoObligatorio],
    categoria: ['', textoObligatorio],
    stockInicial: [0 as number | null, enteroNoNegativo],
    stockMinimo: [2 as number | null, enteroNoNegativo],
  });

  mensaje = '';
  idEditando: string | null = null;
  procesando = false;

  async guardarProducto(): Promise<void> {
    this.mensaje = '';
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      this.mensaje = 'Revisa los campos marcados antes de guardar.';
      return;
    }

    const valores = this.formulario.getRawValue();
    const nombre = valores.nombre?.trim() ?? '';
    const categoria = valores.categoria?.trim() ?? '';
    const stockInicial = valores.stockInicial;
    const stockMinimo = valores.stockMinimo;
    if (stockInicial === null || stockMinimo === null) return;

    this.procesando = true;
    try {
      if (this.idEditando) {
        await this.negocio.editarProducto(this.idEditando, { nombre, categoria, stockMinimo });
        this.mensaje = 'Producto actualizado correctamente.';
      } else {
        await this.negocio.agregarProducto({ nombre, categoria, stockInicial, stockMinimo, activo: true });
        this.mensaje = 'Producto registrado correctamente.';
      }
      this.cancelarEdicion();
    } catch (error) {
      this.mensaje = error instanceof Error ? error.message : 'No fue posible guardar el producto.';
    } finally {
      this.procesando = false;
    }
  }

  prepararEdicion(producto: Producto): void {
    this.idEditando = producto.id;
    this.formulario.reset({
      nombre: producto.nombre,
      categoria: producto.categoria,
      stockInicial: producto.stockInicial,
      stockMinimo: producto.stockMinimo,
    });
    this.formulario.controls.stockInicial.disable();
    this.mensaje = 'Puedes editar el nombre, la categoría y el stock mínimo.';
  }

  cancelarEdicion(): void {
    this.idEditando = null;
    this.formulario.controls.stockInicial.enable();
    this.formulario.reset({ nombre: '', categoria: '', stockInicial: 0, stockMinimo: 2 });
  }

  async cambiarEstado(producto: Producto): Promise<void> {
    this.mensaje = '';
    this.procesando = true;
    try {
      const activo = !producto.activo;
      await this.negocio.actualizarEstadoProducto(producto.id, activo);
      this.mensaje = activo ? 'Producto reactivado.' : 'Producto marcado como inactivo.';
    } catch (error) {
      this.mensaje = error instanceof Error ? error.message : 'No fue posible actualizar el producto.';
    } finally {
      this.procesando = false;
    }
  }

  async seleccionarFoto(evento: Event, producto: Producto): Promise<void> {
    const selector = evento.target as HTMLInputElement;
    const archivo = selector.files?.item(0);
    selector.value = '';
    if (!archivo) return;
    if (!archivo.type.startsWith('image/')) {
      this.mensaje = 'Selecciona un archivo de imagen válido.';
      return;
    }
    if (archivo.size > 10 * 1024 * 1024) {
      this.mensaje = 'La imagen original no puede superar 10 MB.';
      return;
    }

    this.procesando = true;
    this.mensaje = '';
    try {
      const fotoLocal = await this.crearMiniatura(archivo);
      await this.negocio.actualizarFotoProducto(producto.id, fotoLocal);
      this.mensaje = 'Foto guardada solo en este dispositivo.';
    } catch (error) {
      this.mensaje = error instanceof Error ? error.message : 'No fue posible guardar la foto.';
    } finally {
      this.procesando = false;
    }
  }

  async eliminarFoto(producto: Producto): Promise<void> {
    if (this.procesando || !producto.fotoLocal) return;
    this.procesando = true;
    this.mensaje = '';
    try {
      await this.negocio.actualizarFotoProducto(producto.id, undefined);
      this.mensaje = 'La foto local fue eliminada.';
    } catch (error) {
      this.mensaje = error instanceof Error ? error.message : 'No fue posible eliminar la foto.';
    } finally {
      this.procesando = false;
    }
  }

  campoInvalido(nombre: 'nombre' | 'categoria' | 'stockInicial' | 'stockMinimo'): boolean {
    const campo = this.formulario.controls[nombre];
    return campo.invalid && (campo.touched || campo.dirty);
  }

  obtenerImagenProducto(producto: Producto): string {
    return producto.fotoLocal ?? this.iconos.obtenerUrl(producto.id);
  }

  private async crearMiniatura(archivo: File): Promise<string> {
    const fuente = await leerComoDataUrl(archivo);
    const imagen = await cargarImagen(fuente);
    for (const dimensionMaxima of [512, 384, 256]) {
      const escala = Math.min(1, dimensionMaxima / Math.max(imagen.naturalWidth, imagen.naturalHeight));
      const ancho = Math.max(1, Math.round(imagen.naturalWidth * escala));
      const alto = Math.max(1, Math.round(imagen.naturalHeight * escala));
      const lienzo = document.createElement('canvas');
      lienzo.width = ancho;
      lienzo.height = alto;
      const contexto = lienzo.getContext('2d');
      if (!contexto) throw new Error('Tu dispositivo no permite procesar la imagen.');
      contexto.drawImage(imagen, 0, 0, ancho, alto);
      const miniatura = lienzo.toDataURL('image/jpeg', 0.7);
      if (miniatura.length <= 200_000) return miniatura;
    }
    throw new Error('No fue posible reducir la imagen lo suficiente. Prueba con otra foto.');
  }
}

function leerComoDataUrl(archivo: File): Promise<string> {
  return new Promise((resolver, rechazar) => {
    const lector = new FileReader();
    lector.onload = () => typeof lector.result === 'string'
      ? resolver(lector.result)
      : rechazar(new Error('No fue posible leer la imagen.'));
    lector.onerror = () => rechazar(new Error('No fue posible leer la imagen.'));
    lector.readAsDataURL(archivo);
  });
}

function cargarImagen(fuente: string): Promise<HTMLImageElement> {
  return new Promise((resolver, rechazar) => {
    const imagen = new Image();
    imagen.onload = () => resolver(imagen);
    imagen.onerror = () => rechazar(new Error('La imagen seleccionada no es compatible.'));
    imagen.src = fuente;
  });
}
