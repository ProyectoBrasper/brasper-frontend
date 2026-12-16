import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { ProjectsStore } from '../../../application/projects.store';
import { Client } from '../../../domain/model/client.entity';
import { ClientForm } from './client-form';

// The first test compiles the form with Material; with the full suite running in parallel it can pass 5 s.
describe('ClientForm when correcting a client', { timeout: 20_000 }, () => {
  it('lets the RUC be corrected and sends it with the rest of the client', () => {
    const client = new Client({ id: 4, businessName: 'Linings SAC', ruc: '20123456789', contactName: '', phone: '', email: '' });
    const store = {
      loading: signal(false),
      error: signal<string | null>(null),
      clients: signal([client]),
      clearError: vi.fn(),
      loadClients: vi.fn(),
      createClient: vi.fn(),
      updateClient: vi.fn(),
    };
    TestBed.configureTestingModule({
      imports: [ClientForm],
      providers: [provideTranslateService({ lang: 'es' }), provideRouter([]), { provide: ProjectsStore, useValue: store }],
    });
    const fixture = TestBed.createComponent(ClientForm);
    fixture.componentRef.setInput('id', '4');
    fixture.detectChanges();
    const form = fixture.componentInstance;

    expect(form.clientForm.controls.ruc.enabled).toBe(true);
    expect(form.clientForm.controls.ruc.value).toBe('20123456789');

    form.clientForm.controls.ruc.setValue('2012345678');
    form.onSubmit();
    expect(store.updateClient).not.toHaveBeenCalled();

    form.clientForm.controls.ruc.setValue('20123456780');
    form.onSubmit();
    const [sent] = store.updateClient.mock.calls[0];
    expect([sent.id, sent.ruc]).toEqual([4, '20123456780']);
  });
});
