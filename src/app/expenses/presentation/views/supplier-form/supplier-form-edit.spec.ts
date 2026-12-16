import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { ExpensesStore } from '../../../application/expenses.store';
import { Supplier } from '../../../domain/model/supplier.entity';
import { SupplierType } from '../../../domain/model/supplier-type';
import { SupplierForm } from './supplier-form';

// The first test compiles the form with Material; with the full suite running in parallel it can pass 5 s.
describe('SupplierForm when correcting a supplier', { timeout: 20_000 }, () => {
  let store: Record<string, unknown>;

  const create = (supplier: Supplier) => {
    store = {
      loading: signal(false),
      error: signal<string | null>(null),
      clearError: vi.fn(),
      loadSuppliers: vi.fn(),
      createSupplier: vi.fn(),
      updateSupplier: vi.fn(),
      getSupplierById: (id: number) => (id === supplier.id ? supplier : undefined),
    };
    TestBed.configureTestingModule({
      imports: [SupplierForm],
      providers: [provideTranslateService({ lang: 'es' }), provideRouter([]), { provide: ExpensesStore, useValue: store }],
    });
    const fixture = TestBed.createComponent(SupplierForm);
    fixture.componentRef.setInput('id', String(supplier.id));
    fixture.detectChanges();
    return fixture.componentInstance;
  };

  const person = () => new Supplier({ id: 3, businessName: 'Juan Quispe', ruc: '', type: SupplierType.NATURAL_PERSON, phone: '' });

  it('lets the RUC and the type be corrected', () => {
    const form = create(person());
    expect(form.supplierForm.controls.ruc.enabled).toBe(true);
    expect(form.supplierForm.controls.type.enabled).toBe(true);
  });

  it('asks a company for its RUC and sends the corrected supplier', () => {
    const form = create(person());
    form.supplierForm.controls.type.setValue(SupplierType.COMPANY);
    form.onSubmit();
    expect(store['updateSupplier']).not.toHaveBeenCalled();
    expect(form.supplierForm.controls.ruc.hasError('required')).toBe(true);

    form.supplierForm.patchValue({ businessName: 'Quispe EIRL', ruc: '20601112221' });
    form.onSubmit();
    const [sent] = (store['updateSupplier'] as ReturnType<typeof vi.fn>).mock.calls[0];
    expect([sent.id, sent.businessName, sent.ruc, sent.type]).toEqual([3, 'Quispe EIRL', '20601112221', SupplierType.COMPANY]);
  });
});
