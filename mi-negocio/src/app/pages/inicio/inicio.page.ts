import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonButton, IonCard, IonCardContent, IonCardHeader, IonCardSubtitle, IonCardTitle, IonContent, IonIcon, IonItem, IonList, IonNote, IonSelect, IonSelectOption, IonHeader, IonSpinner, IonTitle, IonToolbar } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { locationOutline, notificationsOutline } from 'ionicons/icons';
import { NegocioService } from '../../services/negocio.service';
import { ResultadoCiudad, UbicacionService } from '../../services/ubicacion.service';

@Component({
  selector: 'app-inicio', standalone: true, templateUrl: './inicio.page.html', styleUrls: ['./inicio.page.scss'],
  imports: [RouterLink, IonHeader, IonToolbar, IonTitle, IonContent, IonCard, IonCardHeader, IonCardTitle, IonCardSubtitle, IonCardContent, IonSelect, IonSelectOption, IonItem, IonList, IonNote, IonButton, IonIcon, IonSpinner],
})
export class InicioPage {
  private readonly negocio = inject(NegocioService);
  private readonly ubicacion = inject(UbicacionService);
  private readonly hoy = new Date();
  readonly mesSeleccionado = signal(this.hoy.getMonth() + 1);
  readonly anioSeleccionado = signal(this.hoy.getFullYear());
  readonly productosActivos = this.negocio.productosActivos;
  readonly productosConStockBajo = this.negocio.productosConStockBajo;
  readonly gastos = this.negocio.gastos;
  readonly aniosDisponibles = computed(() => [...new Set([this.hoy.getFullYear(), ...this.gastos().map((g) => Number(g.fecha.slice(0, 4)))])].sort((a, b) => b - a));
  readonly totalMensual = computed(() => this.negocio.totalGastosDelPeriodo(this.anioSeleccionado(), this.mesSeleccionado()));
  readonly formatoMoneda = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', minimumFractionDigits: 2, maximumFractionDigits: 2 });
  readonly meses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  readonly consultandoCiudad = signal(false);
  readonly resultadoCiudad = signal<ResultadoCiudad | null>(null);
  readonly errorCiudad = signal<string | null>(null);

  constructor() {
    addIcons({ locationOutline, notificationsOutline });
  }

  cambiarMes(v: unknown): void { this.mesSeleccionado.set(Number(v)); }
  cambiarAnio(v: unknown): void { this.anioSeleccionado.set(Number(v)); }
  formatearMXN(valor: number): string { return this.formatoMoneda.format(valor); }

  async consultarCiudad(): Promise<void> {
    if (this.consultandoCiudad()) return;
    this.consultandoCiudad.set(true);
    this.resultadoCiudad.set(null);
    this.errorCiudad.set(null);
    try {
      this.resultadoCiudad.set(await this.ubicacion.consultarCiudad());
    } catch (error) {
      this.errorCiudad.set(error instanceof Error ? error.message : 'No fue posible consultar tu ciudad. Inténtalo de nuevo.');
    } finally {
      this.consultandoCiudad.set(false);
    }
  }
}
