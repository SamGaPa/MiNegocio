import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonButton, IonCard, IonCardContent, IonContent, IonHeader, IonIcon, IonTitle, IonToolbar } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { informationCircleOutline, logOutOutline, personCircleOutline, shieldCheckmarkOutline } from 'ionicons/icons';
import { AuthService } from '../../services/auth.service';
import { NegocioService } from '../../services/negocio.service';

@Component({
  selector: 'app-cuenta', standalone: true, templateUrl: './cuenta.page.html',
  imports: [RouterLink, IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardContent, IonIcon, IonButton],
})
export class CuentaPage {
  private readonly auth = inject(AuthService);
  private readonly negocio = inject(NegocioService);
  private readonly router = inject(Router);
  readonly usuario = this.auth.usuario;

  constructor() { addIcons({ personCircleOutline, logOutOutline, shieldCheckmarkOutline, informationCircleOutline }); }

  async cerrarSesion(): Promise<void> {
    await this.auth.cerrarSesion();
    this.negocio.limpiarEstadoEnMemoria();
    await this.router.navigateByUrl('/', { replaceUrl: true });
  }
}
