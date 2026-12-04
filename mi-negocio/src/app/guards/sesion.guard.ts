import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/** Protege las secciones con datos de negocio; la API mantiene la autorización real. */
export const requiereSesion: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.estaAutenticado() || inject(Router).createUrlTree(['/login']);
};

/** Evita que una sesión activa vuelva a las pantallas de acceso por historial del navegador. */
export const soloInvitado: CanActivateFn = () => {
  const auth = inject(AuthService);
  return !auth.estaAutenticado() || inject(Router).createUrlTree(['/tabs/inicio']);
};
