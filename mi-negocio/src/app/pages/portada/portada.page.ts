import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonButton, IonCard, IonCardContent, IonContent, IonHeader, IonIcon, IonTitle, IonToolbar } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { arrowForwardOutline, lockClosedOutline, walletOutline } from 'ionicons/icons';

@Component({
  selector: 'app-portada',
  standalone: true,
  templateUrl: './portada.page.html',
  styleUrls: ['./portada.page.scss'],
  imports: [RouterLink, IonHeader, IonToolbar, IonTitle, IonContent, IonIcon, IonButton, IonCard, IonCardContent],
})
export class PortadaPage {
  constructor() { addIcons({ walletOutline, arrowForwardOutline, lockClosedOutline }); }
}
