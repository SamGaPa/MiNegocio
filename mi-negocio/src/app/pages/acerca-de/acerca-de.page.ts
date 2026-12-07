import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonButton, IonCard, IonCardContent, IonContent, IonHeader, IonIcon, IonTitle, IonToolbar } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { arrowBackOutline, cloudOutline, codeSlashOutline, phonePortraitOutline } from 'ionicons/icons';

@Component({
  selector: 'app-acerca-de', standalone: true, templateUrl: './acerca-de.page.html', styleUrls: ['./acerca-de.page.scss'],
  imports: [RouterLink, IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardContent, IonButton, IonIcon],
})
export class AcercaDePage {
  constructor() { addIcons({ arrowBackOutline, cloudOutline, codeSlashOutline, phonePortraitOutline }); }
}
