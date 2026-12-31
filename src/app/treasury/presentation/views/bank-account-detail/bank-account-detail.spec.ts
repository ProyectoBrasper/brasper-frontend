import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { of } from 'rxjs';
import { TreasuryStore } from '../../../application/treasury.store';
import { BankAccount, BankAccountType } from '../../../domain/model/bank-account.entity';
import { BankAccountDetail } from './bank-account-detail';

const account = (currentBalance: number, active: boolean) =>
  new BankAccount({ id: 1, bank: 'BCP', accountNumber: '001', type: BankAccountType.CHECKING, currency: 'PEN', openingBalance: 0, currentBalance, active });

describe('BankAccountDetail status', () => {
  const setBankAccountActive = vi.fn();
  const open = vi.fn();

  const create = (current: BankAccount) => {
    TestBed.configureTestingModule({
      imports: [BankAccountDetail],
      providers: [
        provideTranslateService({ lang: 'es' }),
        provideRouter([]),
        { provide: MatDialog, useValue: { open } },
        {
          provide: TreasuryStore,
          useValue: {
            bankAccounts: signal([current]),
            activeBankAccounts: signal([current]),
            movements: signal([]),
            movementTotals: signal({ inflows: 0, outflows: 0 }),
            loading: signal(false),
            error: signal(null),
            canWrite: signal(true),
            clearError: vi.fn(),
            loadBankAccount: vi.fn(),
            loadBankAccounts: vi.fn(),
            loadMovements: vi.fn(),
            getBankAccountById: () => current,
            setBankAccountActive,
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(BankAccountDetail);
    fixture.componentRef.setInput('id', '1');
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const button = (key: string) =>
      [...element.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.includes(key));
    return { element, button };
  };

  beforeEach(() => {
    setBankAccountActive.mockReset();
    open.mockReset().mockReturnValue({ afterClosed: () => of(true) });
  });

  it('deactivates an account with a zero balance after the confirmation', () => {
    create(account(0, true)).button('bankAccounts.deactivate')!.click();
    expect(setBankAccountActive).toHaveBeenCalledWith(1, false);
  });

  it('does not ask to deactivate an account that still has money', () => {
    const button = create(account(10, true)).button('bankAccounts.deactivate')!;
    expect(button.getAttribute('aria-disabled')).toBe('true');
    button.click();
    expect(open).not.toHaveBeenCalled();
    expect(setBankAccountActive).not.toHaveBeenCalled();
  });

  it('offers an inactive account only to be reactivated, never to move money', () => {
    const { element, button } = create(account(0, false));
    expect(button('bankAccounts.adjustment')).toBeUndefined();
    expect(button('bankAccounts.transfer')).toBeUndefined();
    expect(element.querySelector('.inactive-note')).not.toBeNull();
    button('bankAccounts.reactivate')!.click();
    expect(setBankAccountActive).toHaveBeenCalledWith(1, true);
  });
});
