import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { DependenciasUbicacion, DEPENDENCIAS_UBICACION, UbicacionService } from './ubicacion.service';

describe('UbicacionService', () => {
  let servicio: UbicacionService;
  let simulacion: DependenciasUbicacion;

  beforeEach(() => {
    simulacion = {
      esPlataformaNativa: vi.fn(() => true),
      solicitarPermisoUbicacion: vi.fn(async () => ({ location: 'granted', coarseLocation: 'granted' })),
      obtenerPosicion: vi.fn(async () => ({ coords: { latitude: 16.75, longitude: -93.12 } })),
      obtenerCiudad: vi.fn(async () => ({ ciudad: 'Tuxtla Gutiérrez', estado: 'Chiapas', pais: 'México' })),
      solicitarPermisoNotificaciones: vi.fn(async () => ({ display: 'granted' })),
      crearCanal: vi.fn(async () => undefined),
      programarNotificacion: vi.fn(async () => undefined),
    };
    TestBed.configureTestingModule({ providers: [{ provide: DEPENDENCIAS_UBICACION, useValue: simulacion }] });
    servicio = TestBed.inject(UbicacionService);
  });

  afterEach(() => TestBed.resetTestingModule());

  it('consulta la ciudad y agenda una notificación local de prueba', async () => {
    const resultado = await servicio.consultarCiudad();

    expect(simulacion.solicitarPermisoUbicacion).toHaveBeenCalled();
    expect(simulacion.obtenerCiudad).toHaveBeenCalledWith({ latitud: 16.75, longitud: -93.12 });
    expect(resultado.ciudad.ciudad).toBe('Tuxtla Gutiérrez');
    expect(resultado.notificacion).toBe('enviada');
    expect(simulacion.programarNotificacion).toHaveBeenCalledWith(expect.objectContaining({
      title: 'Mi Negocio', body: expect.stringContaining('Tuxtla Gutiérrez, Chiapas'),
    }));
  });

  it('no solicita notificaciones si se rechaza la ubicación', async () => {
    (simulacion.solicitarPermisoUbicacion as ReturnType<typeof vi.fn>).mockResolvedValue({ location: 'denied', coarseLocation: 'denied' });

    await expect(servicio.consultarCiudad()).rejects.toThrow('No autorizaste la ubicación');
    expect(simulacion.solicitarPermisoNotificaciones).not.toHaveBeenCalled();
  });

  it('rechaza la consulta en la versión web', async () => {
    (simulacion.esPlataformaNativa as ReturnType<typeof vi.fn>).mockReturnValue(false);

    await expect(servicio.consultarCiudad()).rejects.toThrow('APK instalado en Android');
  });
});
