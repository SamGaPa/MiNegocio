import { Routes } from '@angular/router';
import { requiereSesion, soloInvitado } from './guards/sesion.guard';

export const routes: Routes = [
  {
    path: 'tabs',
    canActivateChild: [requiereSesion],
    loadComponent: () => import('./tabs/tabs.page').then((m) => m.TabsPage),
    children: [
      {
        path: 'inicio',
        loadComponent: () => import('./pages/inicio/inicio.page').then((m) => m.InicioPage),
      },
      {
        path: 'gastos',
        loadComponent: () => import('./pages/gastos/gastos.page').then((m) => m.GastosPage),
      },
      {
        path: 'inventario',
        loadComponent: () => import('./home/home.page').then((m) => m.HomePage),
      },
      {
        path: 'movimientos',
        loadComponent: () => import('./pages/movimientos/movimientos.page').then((m) => m.MovimientosPage),
      },
      {
        path: 'tipo-cambio',
        loadComponent: () => import('./pages/tipo-cambio/tipo-cambio.page').then((m) => m.TipoCambioPage),
      },
      { path: 'cuenta', loadComponent: () => import('./pages/cuenta/cuenta.page').then((m) => m.CuentaPage) },
      { path: '', redirectTo: 'inicio', pathMatch: 'full' },
    ],
  },
  {
    path: 'home',
    redirectTo: 'tabs/inventario',
    pathMatch: 'full',
  },
  { path: '', pathMatch: 'full', canActivate: [soloInvitado], loadComponent: () => import('./pages/portada/portada.page').then((m) => m.PortadaPage) },
  { path: 'login', canActivate: [soloInvitado], loadComponent: () => import('./pages/login/login.page').then((m) => m.LoginPage) },
  { path: 'registro', canActivate: [soloInvitado], loadComponent: () => import('./pages/registro/registro.page').then((m) => m.RegistroPage) },
  { path: 'verificar-cuenta', canActivate: [soloInvitado], loadComponent: () => import('./pages/verificar-cuenta/verificar-cuenta.page').then((m) => m.VerificarCuentaPage) },
  { path: 'recuperar-contrasena', canActivate: [soloInvitado], loadComponent: () => import('./pages/recuperar-contrasena/recuperar-contrasena.page').then((m) => m.RecuperarContrasenaPage) },
  { path: 'aviso-privacidad', loadComponent: () => import('./pages/aviso-privacidad/aviso-privacidad.page').then((m) => m.AvisoPrivacidadPage) },
  { path: 'acerca-de', loadComponent: () => import('./pages/acerca-de/acerca-de.page').then((m) => m.AcercaDePage) },
  { path: '**', redirectTo: '' },
];
