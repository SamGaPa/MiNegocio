import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom, TimeoutError, timeout } from 'rxjs';
import { environment } from '../../environments/environment';
import { PreferencesStorageAdapter } from '../repositories/preferences-storage.adapter';

export interface UsuarioAutenticado { id: string; email: string; nombre: string | null; }
interface RespuestaAutenticacion { token: string; usuario: UsuarioAutenticado; }
interface RespuestaRegistro { requiereVerificacion: true; email: string; }
interface SesionPersistida { version: 1; token: string; usuario: UsuarioAutenticado; }
export const CLAVE_SESION = 'mi-negocio:sesion:v1';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly almacenamiento = inject(PreferencesStorageAdapter);
  private readonly tokenInterno = signal<string | null>(null);
  private readonly usuarioInterno = signal<UsuarioAutenticado | null>(null);

  readonly token = this.tokenInterno.asReadonly();
  readonly usuario = this.usuarioInterno.asReadonly();
  readonly estaAutenticado = computed(() => this.tokenInterno() !== null);

  async iniciarSesion(email: string, contrasena: string): Promise<void> {
    const respuesta = await this.solicitar<RespuestaAutenticacion>('/api/v1/auth/login', { email, contrasena });
    await this.establecerSesion(respuesta);
  }

  async registrar(email: string, contrasena: string, aceptaAvisoPrivacidad: true): Promise<string> {
    const respuesta = await this.solicitar<RespuestaRegistro>('/api/v1/auth/registro', { email, contrasena, aceptaAvisoPrivacidad });
    if (!respuesta.requiereVerificacion || !respuesta.email) throw new Error('La respuesta del servidor no es válida.');
    return respuesta.email;
  }

  async solicitarVerificacion(email: string): Promise<void> { await this.solicitar('/api/v1/auth/verificacion/solicitar', { email }); }
  async confirmarVerificacion(email: string, codigo: string): Promise<void> {
    await this.establecerSesion(await this.solicitar<RespuestaAutenticacion>('/api/v1/auth/verificacion/confirmar', { email, codigo }));
  }
  async solicitarRecuperacion(email: string): Promise<void> { await this.solicitar('/api/v1/auth/recuperacion/solicitar', { email }); }
  async confirmarRecuperacion(email: string, codigo: string, contrasena: string): Promise<void> {
    await this.solicitar('/api/v1/auth/recuperacion/confirmar', { email, codigo, contrasena });
  }

  /** Restaura solamente una sesión emitida previamente por el servidor y aún vigente. */
  async restaurarSesion(): Promise<boolean> {
    const valor = await this.almacenamiento.obtener(CLAVE_SESION);
    if (valor === null) return false;
    try {
      const sesion: unknown = JSON.parse(valor);
      if (!esSesionPersistidaValida(sesion) || tokenExpirado(sesion.token)) {
        await this.almacenamiento.eliminar(CLAVE_SESION);
        return false;
      }
      this.tokenInterno.set(sesion.token);
      this.usuarioInterno.set(sesion.usuario);
      return true;
    } catch {
      await this.almacenamiento.eliminar(CLAVE_SESION);
      return false;
    }
  }

  async cerrarSesion(): Promise<void> {
    this.tokenInterno.set(null);
    this.usuarioInterno.set(null);
    await this.almacenamiento.eliminar(CLAVE_SESION);
  }

  private async solicitar<T = unknown>(ruta: string, cuerpo: object): Promise<T> {
    try {
      return await firstValueFrom(this.http.post<T>(`${environment.apiUrl}${ruta}`, cuerpo).pipe(timeout(20_000)));
    } catch (error) { throw new Error(mensajeDeError(error)); }
  }

  private async establecerSesion(respuesta: RespuestaAutenticacion): Promise<void> {
    if (!respuesta.token || !respuesta.usuario?.id || !respuesta.usuario.email) throw new Error('La respuesta del servidor no es válida.');
    if (tokenExpirado(respuesta.token)) throw new Error('La sesión recibida ya no es válida. Inicia sesión nuevamente.');
    const sesion: SesionPersistida = { version: 1, token: respuesta.token, usuario: respuesta.usuario };
    await this.almacenamiento.guardar(CLAVE_SESION, JSON.stringify(sesion));
    this.tokenInterno.set(respuesta.token);
    this.usuarioInterno.set(respuesta.usuario);
  }
}

function esSesionPersistidaValida(valor: unknown): valor is SesionPersistida {
  if (typeof valor !== 'object' || valor === null) return false;
  const sesion = valor as Partial<SesionPersistida>;
  return sesion.version === 1
    && typeof sesion.token === 'string'
    && typeof sesion.usuario?.id === 'string'
    && typeof sesion.usuario.email === 'string'
    && (typeof sesion.usuario.nombre === 'string' || sesion.usuario.nombre === null);
}

function tokenExpirado(token: string): boolean {
  try {
    const partes = token.split('.');
    if (partes.length !== 3) return true;
    const base64 = partes[1].replace(/-/g, '+').replace(/_/g, '/');
    const carga = JSON.parse(atob(base64.padEnd(base64.length + (4 - base64.length % 4) % 4, '='))) as { exp?: unknown };
    return typeof carga.exp !== 'number' || carga.exp * 1_000 <= Date.now();
  } catch {
    return true;
  }
}

function mensajeDeError(error: unknown): string {
  if (error instanceof TimeoutError) return 'El servidor tardó demasiado en responder. Inténtalo de nuevo.';
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) return 'No fue posible conectar con el servidor. Verifica que la API esté en ejecución.';
    if (typeof error.error?.error === 'string') return error.error.error;
  }
  return 'No fue posible completar la solicitud. Inténtalo de nuevo.';
}
