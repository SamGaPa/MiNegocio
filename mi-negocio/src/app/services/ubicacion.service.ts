import { inject, Injectable, InjectionToken } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import { LocalNotifications } from '@capacitor/local-notifications';
import { CiudadNativa, UbicacionNativa } from '../plugins/ubicacion-nativa.plugin';

export interface ResultadoCiudad {
  ciudad: CiudadNativa;
  notificacion: 'enviada' | 'sin-permiso' | 'no-disponible';
}

interface NotificacionDePrueba {
  id: number;
  title: string;
  body: string;
  channelId: string;
  schedule: { at: Date };
}

export interface DependenciasUbicacion {
  esPlataformaNativa(): boolean;
  solicitarPermisoUbicacion(): Promise<{ location: string; coarseLocation: string }>;
  obtenerPosicion(): Promise<{ coords: { latitude: number; longitude: number } }>;
  obtenerCiudad(coordenadas: { latitud: number; longitud: number }): Promise<CiudadNativa>;
  solicitarPermisoNotificaciones(): Promise<{ display: string }>;
  crearCanal(): Promise<void>;
  programarNotificacion(notificacion: NotificacionDePrueba): Promise<void>;
}

export const DEPENDENCIAS_UBICACION = new InjectionToken<DependenciasUbicacion>('DEPENDENCIAS_UBICACION', {
  providedIn: 'root',
  factory: (): DependenciasUbicacion => ({
    esPlataformaNativa: () => Capacitor.isNativePlatform(),
    solicitarPermisoUbicacion: () => Geolocation.requestPermissions({ permissions: ['coarseLocation'] }),
    obtenerPosicion: () => Geolocation.getCurrentPosition({
      enableHighAccuracy: false,
      timeout: 12_000,
      maximumAge: 60_000,
    }),
    obtenerCiudad: (coordenadas) => UbicacionNativa.obtenerCiudad(coordenadas),
    solicitarPermisoNotificaciones: () => LocalNotifications.requestPermissions(),
    crearCanal: () => LocalNotifications.createChannel({
      id: 'mi-negocio-recordatorios',
      name: 'Recordatorios de Mi Negocio',
      description: 'Avisos locales solicitados desde la aplicación.',
      importance: 3,
      vibration: true,
    }),
    programarNotificacion: async (notificacion) => { await LocalNotifications.schedule({ notifications: [notificacion] }); },
  }),
});

@Injectable({ providedIn: 'root' })
export class UbicacionService {
  private readonly dependencias = inject(DEPENDENCIAS_UBICACION);

  async consultarCiudad(): Promise<ResultadoCiudad> {
    if (!this.dependencias.esPlataformaNativa()) {
      throw new Error('Consulta tu ciudad desde el APK instalado en Android.');
    }

    // La ciudad no necesita GPS preciso: solicitamos ubicación aproximada y solo al pulsar el botón.
    const permisos = await this.dependencias.solicitarPermisoUbicacion();
    if (permisos.coarseLocation !== 'granted' && permisos.location !== 'granted') {
      throw new Error('No autorizaste la ubicación. Puedes habilitarla después desde Ajustes.');
    }

    const posicion = await this.dependencias.obtenerPosicion();
    const ciudad = await this.dependencias.obtenerCiudad({
      latitud: posicion.coords.latitude,
      longitud: posicion.coords.longitude,
    });

    return { ciudad, notificacion: await this.enviarNotificacionDePrueba(ciudad) };
  }

  private async enviarNotificacionDePrueba(ciudad: CiudadNativa): Promise<ResultadoCiudad['notificacion']> {
    try {
      const permiso = await this.dependencias.solicitarPermisoNotificaciones();
      if (permiso.display !== 'granted') return 'sin-permiso';

      await this.dependencias.crearCanal();
      const id = Date.now() % 2_000_000_000;
      await this.dependencias.programarNotificacion({
        id,
        title: 'Mi Negocio',
        body: `Ubicación consultada: ${this.nombreLugar(ciudad)}. Notificación de prueba.`,
        channelId: 'mi-negocio-recordatorios',
        schedule: { at: new Date(Date.now() + 1_000) },
      });
      return 'enviada';
    } catch {
      // Consultar la ciudad sigue siendo útil aunque las notificaciones estén desactivadas.
      return 'no-disponible';
    }
  }

  private nombreLugar(ciudad: CiudadNativa): string {
    return [ciudad.ciudad, ciudad.estado].filter(Boolean).join(', ');
  }
}
