import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { HttpClient } from '@angular/common/http';
import { Supplier } from '../domain/model/supplier.entity';
import { SupplierType } from '../domain/model/supplier-type';
import { SuppliersApiEndpoint } from './suppliers-api-endpoint';

describe('SuppliersApiEndpoint', () => {
  let endpoint: SuppliersApiEndpoint;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    endpoint = new SuppliersApiEndpoint(TestBed.inject(HttpClient));
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('sends the name, phone, RUC and type when updating', () => {
    const supplier = new Supplier({
      id: 2,
      businessName: 'Electro Andes S.A.C.',
      ruc: '20512223332',
      type: SupplierType.COMPANY,
      phone: '',
    });
    endpoint.update(supplier, 2).subscribe();
    const request = http.expectOne((r) => r.url.endsWith('/suppliers/2'));
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ businessName: 'Electro Andes S.A.C.', phone: null, ruc: '20512223332', type: 'COMPANY' });
    request.flush({ id: 2, businessName: 'Electro Andes S.A.C.', ruc: '20512223332', type: 'COMPANY', phone: null });
  });

  it('creates a natural person without RUC sending null', () => {
    const supplier = new Supplier({
      id: 0,
      businessName: 'Marco Huamán',
      ruc: '',
      type: SupplierType.NATURAL_PERSON,
      phone: '976 123 456',
    });
    endpoint.create(supplier).subscribe();
    const request = http.expectOne((r) => r.url.endsWith('/suppliers'));
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      businessName: 'Marco Huamán',
      ruc: null,
      type: 'NATURAL_PERSON',
      phone: '976 123 456',
    });
    request.flush({ id: 9, businessName: 'Marco Huamán', ruc: null, type: 'NATURAL_PERSON', phone: '976 123 456' });
  });

  it('leaves a blank RUC out (null) so the backend keeps the current one', () => {
    const person = new Supplier({ id: 3, businessName: 'Juan Quispe', ruc: '  ', type: SupplierType.NATURAL_PERSON, phone: '999' });
    endpoint.update(person, 3).subscribe();
    const request = http.expectOne((r) => r.url.endsWith('/suppliers/3'));
    expect(request.request.body).toEqual({ businessName: 'Juan Quispe', phone: '999', ruc: null, type: 'NATURAL_PERSON' });
    request.flush({ id: 3, businessName: 'Juan Quispe', ruc: null, type: 'NATURAL_PERSON', phone: '999' });
  });

  it('deactivates with POST /{id}/deactivate and reactivates with POST /{id}/reactivate', () => {
    endpoint.changeStatus(2, false).subscribe((supplier) => expect(supplier.active).toBe(false));
    const off = http.expectOne((r) => r.url.endsWith('/suppliers/2/deactivate'));
    expect(off.request.method).toBe('POST');
    off.flush({ id: 2, businessName: 'Electro Andes S.A.C.', ruc: '20512223332', type: 'COMPANY', phone: null, active: false });

    endpoint.changeStatus(2, true).subscribe((supplier) => expect(supplier.active).toBe(true));
    http
      .expectOne((r) => r.url.endsWith('/suppliers/2/reactivate'))
      .flush({ id: 2, businessName: 'Electro Andes S.A.C.', ruc: '20512223332', type: 'COMPANY', phone: null, active: true });
  });
});
