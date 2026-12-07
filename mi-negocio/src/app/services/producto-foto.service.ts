import { Injectable } from '@angular/core';
import { Camera, CameraErrorCode, CameraResultType, CameraSource } from '@capacitor/camera';

@Injectable({ providedIn: 'root' })
export class ProductoFotoService {
  /** Solicita el permiso de cámara únicamente después de que la persona pulsa el botón. */
  async tomarFoto(): Promise<string | null> {
    const permisos = await Camera.requestPermissions({ permissions: ['camera'] });
    if (permisos.camera !== 'granted') {
      throw new Error('No autorizaste la cámara. Puedes habilitarla después desde Ajustes.');
    }
    try {
      const resultado = await Camera.getPhoto({
        quality: 80,
        width: 1024,
        height: 1024,
        correctOrientation: true,
        saveToGallery: false,
        source: CameraSource.Camera,
        resultType: CameraResultType.DataUrl,
        webUseInput: true,
      });
      if (!resultado.dataUrl) throw new Error('La fotografía no se pudo leer.');
      return resultado.dataUrl;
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
      const resultado = await Camera.getPhoto({
        quality: 80,
        width: 1024,
        height: 1024,
        correctOrientation: true,
        source: CameraSource.Photos,
        resultType: CameraResultType.DataUrl,
        webUseInput: true,
      });
      if (!resultado.dataUrl) throw new Error('La fotografía no se pudo leer.');
      return resultado.dataUrl;
    } catch (error) {
      if (this.esCancelacion(error)) return null;
      throw new Error('No fue posible abrir el selector de fotos. Inténtalo de nuevo.');
    }
  }

  private esCancelacion(error: unknown): boolean {
    const codigo = typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : '';
    const mensaje = error instanceof Error ? error.message.toLowerCase() : '';
    return codigo === CameraErrorCode.TakePhotoCancelled
      || codigo === CameraErrorCode.ChooseMediaCancelled
      || mensaje.includes('cancel');
  }
}
