import { inject, provideAppInitializer } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { RouteReuseStrategy, provideRouter, withComponentInputBinding, withPreloading, PreloadAllModules } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { IonicRouteStrategy, provideIonicAngular } from '@ionic/angular';

import { routes } from './app/app.routes';
import { AppComponent } from './app/app.component';
import { NegocioService } from './app/services/negocio.service';
import { AuthService } from './app/services/auth.service';
import { apiAuthInterceptor } from './app/interceptors/api-auth.interceptor';

bootstrapApplication(AppComponent, {
  providers: [
    { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
    provideIonicAngular(),
    provideHttpClient(withInterceptors([apiAuthInterceptor])),
    provideRouter(routes, withPreloading(PreloadAllModules), withComponentInputBinding()),
    provideAppInitializer(async () => {
      const auth = inject(AuthService);
      const negocio = inject(NegocioService);
      const haySesion = await auth.restaurarSesion().catch(() => false);
      if (haySesion) {
        await negocio.restaurarCacheDeUsuario().catch(() => undefined);
      } else {
        await negocio.inicializar().catch(() => undefined);
      }
    }),
  ],
});
