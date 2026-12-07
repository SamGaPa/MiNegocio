import { Injectable } from '@angular/core';
import { Camera, CameraErrorCode, MediaTypeSelection } from '@capacitor/camera';

@Injectable({ providedIn: 'root' })
export class ProductoFotoService {
  /** Solicita el permiso de cámara únicamente después de que la persona pulsa el botón. */
  async tomarFoto(): Promise<string | null> {
    const permisos = await Camera.requestPermissions({ permissions: ['camera'] });
    if (permisos.camera !== 'granted') {
      throw new Error('No autorizaste la cámara. Puedes habilitarla después desde Ajustes.');
    }
    try {
      const resultado = await Camera.takePhoto({
        quality: 80,
        targetWidth: 1024,
        targetHeight: 1024,
        correctOrientation: true,
        saveToGallery: false,
        webUseInput: true,
      });
      return this.leerResultado(resultado.webPath ?? resultado.uri);
    } catch (error) {
      if (this.esCancelacion(error)) return null;
      throw new Error('No fue posible tomar la foto. Verifica el permiso de cámara e inténtalo de nuevo.');
    }
  }

  /**
   * Android moderno usa el selector de fotos del sistema: permite elegir una
   * imagen concreta sin conceder acceso completo a la galería.
   */
  async elegirFoto(): Promise<string | null> {
    try {
      await Camera.requestPermissions({ permissions: ['photos'] });
      const resultado = await Camera.chooseFromGallery({
        mediaType: MediaTypeSelection.Photo,
        allowMultipleSelection: false,
        quality: 80,
        targetWidth: 1024,
        targetHeight: 1024,
        correctOrientation: true,
        webUseInput: true,
      });
      const foto = resultado.results[0];
      return foto ? await this.leerResultado(foto.webPath ?? foto.uri) : null;
    } catch (error) {
      if (this.esCancelacion(error)) return null;
      throw new Error('No fue posible abrir el selector de fotos. Inténtalo de nuevo.');
    }
  }

  private async leerResultado(origen: string | undefined): Promise<string> {
    if (!origen) throw new Error('La fotografía no se pudo leer.');
    const respuesta = await fetch(origen);
    if (!respuesta.ok) throw new Error('La fotografía no se pudo leer.');
    return this.leerComoDataUrl(await respuesta.blob());
  }

  private leerComoDataUrl(archivo: Blob): Promise<string> {
    return new Promise((resolver, rechazar) => {
      const lector = new FileReader();
      lector.onload = () => typeof lector.result === 'string'
        ? resolver(lector.result)
        : rechazar(new Error('La fotografía no se pudo leer.'));
      lector.onerror = () => rechazar(new Error('La fotografía no se pudo leer.'));
      lector.readAsDataURL(archivo);
    });
  }

  private esCancelacion(error: unknown): boolean {
    const codigo = typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : '';
    const mensaje = error instanceof Error ? error.message.toLowerCase() : '';
    return codigo === CameraErrorCode.TakePhotoCancelled
      || codigo === CameraErrorCode.ChooseMediaCancelled
      || mensaje.includes('cancel');
  }
}
