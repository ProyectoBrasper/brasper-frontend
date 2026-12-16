import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DateAdapter, MAT_DATE_FORMATS, MAT_DATE_LOCALE } from '@angular/material/core';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { PERU_DATE_FORMATS, PeruDateAdapter } from '../../../../shared/presentation/peru-date-adapter';
import { StaffStore } from '../../../application/staff.store';
import { Employee } from '../../../domain/model/employee.entity';
import { EmployeeForm } from './employee-form';

// The first test compiles the form with Material; with the full suite running in parallel it can pass 5 s.
describe('EmployeeForm when correcting an employee', { timeout: 20_000 }, () => {
  it('lets the name be corrected, keeps the DNI and the hiring date locked, and sends the name', () => {
    const employee = new Employee({
      id: 7,
      fullName: 'Ana Peres',
      dni: '45678912',
      position: 'Asistente',
      monthlySalary: 3200,
      currency: 'PEN',
      hiredOn: '2026-03-01',
      terminatedOn: null,
      active: true,
    });
    const store = {
      loading: signal(false),
      error: signal<string | null>(null),
      clearError: vi.fn(),
      loadEmployee: vi.fn(),
      hireEmployee: vi.fn(),
      updateEmployee: vi.fn(),
      getEmployeeById: (id: number | null) => (id === 7 ? employee : undefined),
    };
    TestBed.configureTestingModule({
      imports: [EmployeeForm],
      providers: [
        provideTranslateService({ lang: 'es' }),
        provideRouter([]),
        { provide: DateAdapter, useClass: PeruDateAdapter },
        { provide: MAT_DATE_FORMATS, useValue: PERU_DATE_FORMATS },
        { provide: MAT_DATE_LOCALE, useValue: 'es-PE' },
        { provide: StaffStore, useValue: store },
      ],
    });
    const fixture = TestBed.createComponent(EmployeeForm);
    fixture.componentRef.setInput('id', '7');
    fixture.detectChanges();
    const form = fixture.componentInstance;
    const controls = form.employeeForm.controls;

    expect([controls.fullName.enabled, controls.dni.enabled, controls.hiredOn.enabled]).toEqual([true, false, false]);

    controls.fullName.setValue('   ');
    form.onSubmit();
    expect(store.updateEmployee).not.toHaveBeenCalled();

    controls.fullName.setValue('Ana Pérez');
    form.onSubmit();
    expect(store.updateEmployee).toHaveBeenCalledWith(
      7,
      { fullName: 'Ana Pérez', position: 'Asistente', monthlySalary: 3200, currency: 'PEN' },
      ['/staff/employees'],
    );
  });
});
