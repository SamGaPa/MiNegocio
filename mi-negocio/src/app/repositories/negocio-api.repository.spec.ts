import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { NegocioApiRepository } from './negocio-api.repository';

describe('NegocioApiRepository', () => {
  it('carga el estado remoto validado y usa la ruta protegida de la API propia', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), NegocioApiRepository] });
    const repositorio = TestBed.inject(NegocioApiRepository);
    const http = TestBed.inject(HttpTestingController);

    const carga = repositorio.cargar();
    const solicitud = http.expectOne('http://localhost:3000/api/v1/estado');
    expect(solicitud.request.method).toBe('GET');
    solicitud.flush({ schemaVersion: 1, productos: [], gastos: [], movimientos: [] });

    await expect(carga).resolves.toEqual({ schemaVersion: 1, productos: [], gastos: [], movimientos: [] });
    http.verify();
  });

  it('rechaza una respuesta remota que no cumple el contrato de estado', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), NegocioApiRepository] });
    const repositorio = TestBed.inject(NegocioApiRepository);
    const http = TestBed.inject(HttpTestingController);

    const carga = repositorio.cargar();
    http.expectOne('http://localhost:3000/api/v1/estado').flush({ schemaVersion: 1, productos: [{ id: 'p', activo: 1 }], gastos: [], movimientos: [] });

    await expect(carga).rejects.toThrow('datos de negocio inválidos');
    http.verify();
  });

  it('no envía la miniatura local del producto a la API', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), NegocioApiRepository] });
    const repositorio = TestBed.inject(NegocioApiRepository);
    const http = TestBed.inject(HttpTestingController);

    const alta = repositorio.crearProducto({ id: '550e8400-e29b-41d4-a716-446655440000', nombre: 'Taza', categoria: 'Hogar', stockInicial: 1, stockMinimo: 0, activo: true, fotoLocal: 'data:image/jpeg;base64,AA==' });
    const solicitud = http.expectOne('http://localhost:3000/api/v1/estado/productos');
    expect(solicitud.request.body.fotoLocal).toBeUndefined();
    solicitud.flush({});

    await expect(alta).resolves.toBeUndefined();
    http.verify();
  });
});
