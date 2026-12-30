import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';
import { TreasuryStore } from '../../../application/treasury.store';
import { Partner } from '../../../domain/model/partner.entity';
import { PartnerList } from './partner-list';

describe('PartnerList status', () => {
  const partners = [
    new Partner({ id: 1, fullName: 'Roberto Salas', role: null }),
    new Partner({ id: 2, fullName: 'Mariela Cuba', role: null, active: false }),
  ];
  const setPartnerActive = vi.fn();

  const create = () => {
    TestBed.configureTestingModule({
      imports: [PartnerList],
      providers: [
        provideTranslateService({ lang: 'es' }),
        provideRouter([]),
        { provide: MatDialog, useValue: { open: () => ({ afterClosed: () => of(true) }) } },
        {
          provide: TreasuryStore,
          useValue: {
            partners: signal(partners),
            activePartners: signal([partners[0]]),
            bankAccounts: signal([]),
            loading: signal(false),
            error: signal(null),
            canWrite: signal(true),
            clearError: vi.fn(),
            loadPartners: vi.fn(),
            loadBankAccounts: vi.fn(),
            setPartnerActive,
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(PartnerList);
    fixture.detectChanges();
    return fixture;
  };

  it('shows only the active partners until all are asked for', () => {
    const fixture = create();
    const names = () => [...fixture.nativeElement.querySelectorAll('.partner-card h2')].map((h) => h.textContent);
    expect(names()).toEqual(['Roberto Salas']);
    fixture.componentInstance.filter.set('ALL');
    fixture.detectChanges();
    expect(names()).toEqual(['Roberto Salas', 'Mariela Cuba']);
  });

  it('offers an inactive partner to be reactivated but not to contribute', () => {
    const fixture = create();
    fixture.componentInstance.filter.set('ALL');
    fixture.detectChanges();
    const card: HTMLElement = fixture.nativeElement.querySelector('.partner-card.inactive');
    expect(card.textContent).not.toContain('partners.registerContribution');
    [...card.querySelectorAll('button')].find((b) => b.textContent?.includes('partners.reactivate'))!.click();
    expect(setPartnerActive).toHaveBeenCalledWith(2, true);
  });
});
