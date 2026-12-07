import { registerPlugin } from '@capacitor/core';

export interface CiudadNativa {
  ciudad: string;
  estado?: string;
  pais?: string;
}

interface UbicacionNativaPlugin {
  obtenerCiudad(opciones: { latitud: number; longitud: number }): Promise<CiudadNativa>;
}

/** Puente pequeño para usar el Geocoder del propio Android, sin servicios externos. */
export const UbicacionNativa = registerPlugin<UbicacionNativaPlugin>('UbicacionNativa');
