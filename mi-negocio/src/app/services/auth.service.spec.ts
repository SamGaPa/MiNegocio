import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { PreferencesStorageAdapter } from '../repositories/preferences-storage.adapter';
import { AuthService, CLAVE_SESION } from './auth.service';

describe('AuthService', () => {
  let servicio: AuthService;
  let http: HttpTestingController;
  const almacenamiento = { obtener: vi.fn(), guardar: vi.fn(), eliminar: vi.fn() };
  const tokenVigente = () => `cabecera.${btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1_000) + 3_600 }))}.firma`;

  beforeEach(() => {
    vi.resetAllMocks();
    almacenamiento.obtener.mockResolvedValue(null);
    almacenamiento.guardar.mockResolvedValue(undefined);
    almacenamiento.eliminar.mockResolvedValue(undefined);
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), AuthService, { provide: PreferencesStorageAdapter, useValue: almacenamiento }] });
    servicio = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => { http.verify(); TestBed.resetTestingModule(); });

  it('inicia sesión con la API y conserva una sesión sin contraseña', async () => {
    const token = tokenVigente();
    const inicio = servicio.iniciarSesion('usuario@ejemplo.com', 'clave-segura');
    const solicitud = http.expectOne('http://localhost:3000/api/v1/auth/login');
    expect(solicitud.request.body).toEqual({ email: 'usuario@ejemplo.com', contrasena: 'clave-segura' });
    solicitud.flush({ token, usuario: { id: 'u-1', email: 'usuario@ejemplo.com', nombre: null } });
    await inicio;
    expect(servicio.token()).toBe(token);
    expect(servicio.usuario()?.email).toBe('usuario@ejemplo.com');
    expect(almacenamiento.guardar).toHaveBeenCalledWith(CLAVE_SESION, expect.not.stringContaining('clave-segura'));
    await servicio.cerrarSesion();
    expect(servicio.token()).toBeNull();
    expect(almacenamiento.eliminar).toHaveBeenCalledWith(CLAVE_SESION);
  });

  it('restaura una sesión vigente guardada en Preferences', async () => {
    almacenamiento.obtener.mockResolvedValue(JSON.stringify({ version: 1, token: tokenVigente(), usuario: { id: 'u-2', email: 'cache@ejemplo.com', nombre: 'Ana' } }));

    await expect(servicio.restaurarSesion()).resolves.toBe(true);
    expect(servicio.usuario()?.email).toBe('cache@ejemplo.com');
  });

  it('elimina una sesión vencida en lugar de restaurarla', async () => {
    const vencido = `cabecera.${btoa(JSON.stringify({ exp: 1 }))}.firma`;
    almacenamiento.obtener.mockResolvedValue(JSON.stringify({ version: 1, token: vencido, usuario: { id: 'u-3', email: 'vencida@ejemplo.com', nombre: null } }));

    await expect(servicio.restaurarSesion()).resolves.toBe(false);
    expect(almacenamiento.eliminar).toHaveBeenCalledWith(CLAVE_SESION);
  });

  it('registra una cuenta sin abrir sesión hasta verificar el correo', async () => {
    const registro = servicio.registrar('nueva@ejemplo.com', 'clave-segura', true);
    const solicitud = http.expectOne('http://localhost:3000/api/v1/auth/registro');
    solicitud.flush({ requiereVerificacion: true, email: 'nueva@ejemplo.com' });

    await expect(registro).resolves.toBe('nueva@ejemplo.com');
    expect(servicio.estaAutenticado()).toBe(false);
  });

  it('solicita recuperación sin enviar la contraseña ni otros datos', async () => {
    const solicitudRecuperacion = servicio.solicitarRecuperacion('persona@ejemplo.com');
    const solicitud = http.expectOne('http://localhost:3000/api/v1/auth/recuperacion/solicitar');
    expect(solicitud.request.body).toEqual({ email: 'persona@ejemplo.com' });
    solicitud.flush({ mensaje: 'Si existe una cuenta verificada, enviamos un código de recuperación.' });

    await expect(solicitudRecuperacion).resolves.toBeUndefined();
  });
});
