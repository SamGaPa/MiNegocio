import { Component, inject, signal } from '@angular/core';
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
import { ProductoFotoService } from '../services/producto-foto.service';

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
  private readonly fotos = inject(ProductoFotoService);
  private readonly formBuilder = inject(FormBuilder);

  readonly productosConStock = this.negocio.productosConStock;
  readonly formulario = this.formBuilder.group({
    nombre: ['', textoObligatorio],
    categoria: ['', textoObligatorio],
    stockInicial: [0 as number | null, enteroNoNegativo],
    stockMinimo: [2 as number | null, enteroNoNegativo],
  });

  readonly mensaje = signal('');
  idEditando: string | null = null;
  readonly procesando = signal(false);

  async guardarProducto(): Promise<void> {
    this.mensaje.set('');
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      this.mensaje.set('Revisa los campos marcados antes de guardar.');
      return;
    }

    const valores = this.formulario.getRawValue();
    const nombre = valores.nombre?.trim() ?? '';
    const categoria = valores.categoria?.trim() ?? '';
    const stockInicial = valores.stockInicial;
    const stockMinimo = valores.stockMinimo;
    if (stockInicial === null || stockMinimo === null) return;

    this.procesando.set(true);
    try {
      if (this.idEditando) {
        await this.negocio.editarProducto(this.idEditando, { nombre, categoria, stockMinimo });
        this.mensaje.set('Producto actualizado correctamente.');
      } else {
        await this.negocio.agregarProducto({ nombre, categoria, stockInicial, stockMinimo, activo: true });
        this.mensaje.set('Producto registrado correctamente.');
      }
      this.cancelarEdicion();
    } catch (error) {
      this.mensaje.set(error instanceof Error ? error.message : 'No fue posible guardar el producto.');
    } finally {
      this.procesando.set(false);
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
    this.mensaje.set('Puedes editar el nombre, la categoría y el stock mínimo.');
  }

  cancelarEdicion(): void {
    this.idEditando = null;
    this.formulario.controls.stockInicial.enable();
    this.formulario.reset({ nombre: '', categoria: '', stockInicial: 0, stockMinimo: 2 });
  }

  async cambiarEstado(producto: Producto): Promise<void> {
    this.mensaje.set('');
    this.procesando.set(true);
    try {
      const activo = !producto.activo;
      await this.negocio.actualizarEstadoProducto(producto.id, activo);
      this.mensaje.set(activo ? 'Producto reactivado.' : 'Producto marcado como inactivo.');
    } catch (error) {
      this.mensaje.set(error instanceof Error ? error.message : 'No fue posible actualizar el producto.');
    } finally {
      this.procesando.set(false);
    }
  }

  async tomarFoto(producto: Producto): Promise<void> {
    await this.guardarFoto(producto, () => this.fotos.tomarFoto());
  }

  async elegirFoto(producto: Producto): Promise<void> {
    await this.guardarFoto(producto, () => this.fotos.elegirFoto());
  }

  private async guardarFoto(producto: Producto, obtenerFoto: () => Promise<string | null>): Promise<void> {
    if (this.procesando()) return;
    this.procesando.set(true);
    this.mensaje.set('');
    try {
      const fuente = await obtenerFoto();
      if (!fuente) return;
      const fotoLocal = await this.crearMiniatura(fuente);
      await this.negocio.actualizarFotoProducto(producto.id, fotoLocal);
      this.mensaje.set('Foto guardada solo en este dispositivo.');
    } catch (error) {
      this.mensaje.set(error instanceof Error ? error.message : 'No fue posible guardar la foto.');
    } finally {
      this.procesando.set(false);
    }
  }

  async eliminarFoto(producto: Producto): Promise<void> {
    if (this.procesando() || !producto.fotoLocal) return;
    this.procesando.set(true);
    this.mensaje.set('');
    try {
      await this.negocio.actualizarFotoProducto(producto.id, undefined);
      this.mensaje.set('La foto local fue eliminada.');
    } catch (error) {
      this.mensaje.set(error instanceof Error ? error.message : 'No fue posible eliminar la foto.');
    } finally {
      this.procesando.set(false);
    }
  }

  campoInvalido(nombre: 'nombre' | 'categoria' | 'stockInicial' | 'stockMinimo'): boolean {
    const campo = this.formulario.controls[nombre];
    return campo.invalid && (campo.touched || campo.dirty);
  }

  obtenerImagenProducto(producto: Producto): string {
    return producto.fotoLocal ?? this.iconos.obtenerUrl(producto.id);
  }

  private async crearMiniatura(fuente: string): Promise<string> {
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

function cargarImagen(fuente: string): Promise<HTMLImageElement> {
  return new Promise((resolver, rechazar) => {
    const imagen = new Image();
    imagen.onload = () => resolver(imagen);
    imagen.onerror = () => rechazar(new Error('La imagen seleccionada no es compatible.'));
    imagen.src = fuente;
  });
}
