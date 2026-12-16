import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl } from '@angular/forms';
import { DateAdapter, MAT_DATE_FORMATS, MAT_DATE_LOCALE } from '@angular/material/core';
import { provideRouter, Router } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { PERU_DATE_FORMATS, PeruDateAdapter } from '../../../../shared/presentation/peru-date-adapter';
import { TreasuryStore } from '../../../application/treasury.store';
import { Bank, BankAccount, BankAccountType } from '../../../domain/model/bank-account.entity';
import { BankAccountForm, OPENING_BALANCE_VALIDATORS } from './bank-account-form';

const errorsOf = (value: number | null) => new FormControl(value, OPENING_BALANCE_VALIDATORS).errors;

describe('OPENING_BALANCE_VALIDATORS', () => {
  it('accepts zero, because an account can be opened empty', () => {
    expect(errorsOf(0)).toBeNull();
  });

  it('accepts a positive amount with up to 2 decimals', () => {
    expect(errorsOf(20000)).toBeNull();
    expect(errorsOf(1850.5)).toBeNull();
  });

  it('requires a value, never negative, with at most 2 decimals and 12 integer digits', () => {
    expect(errorsOf(null)).toHaveProperty('required');
    expect(errorsOf(-1)).toHaveProperty('min');
    expect(errorsOf(10.005)).toHaveProperty('decimals');
    expect(errorsOf(1_000_000_000_000)).toHaveProperty('max');
  });
});

// The first test compiles the whole form with Material; with the full suite running in parallel it can pass 5 s.
describe('BankAccountForm', { timeout: 20_000 }, () => {
  const accounts = signal<BankAccount[]>([]);
  let store: Record<string, unknown>;
  let navigate: ReturnType<typeof vi.spyOn>;

  const create = (id?: string) => {
    store = {
      loading: signal(false),
      error: signal<string | null>(null),
      clearError: vi.fn(),
      loadBankAccount: vi.fn(),
      openBankAccount: vi.fn(),
      updateBankAccount: vi.fn(),
      getBankAccountById: (accountId: number) => accounts().find((account) => account.id === accountId),
    };
    TestBed.configureTestingModule({
      imports: [BankAccountForm],
      providers: [
        provideTranslateService({ lang: 'es' }),
        { provide: DateAdapter, useClass: PeruDateAdapter },
        { provide: MAT_DATE_FORMATS, useValue: PERU_DATE_FORMATS },
        { provide: MAT_DATE_LOCALE, useValue: 'es-PE' },
        { provide: TreasuryStore, useValue: store },
        provideRouter([]),
      ],
    });
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(BankAccountForm);
    if (id !== undefined) {
      fixture.componentRef.setInput('id', id);
    }
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => accounts.set([]));

  it('opens an account when there is no id', () => {
    const form = create().componentInstance;
    expect(form.editing()).toBe(false);
    expect(store['loadBankAccount']).not.toHaveBeenCalled();
  });

  it('re-reads the account, fills the form once it arrives and saves the correction back to its detail', () => {
    const fixture = create('2');
    const form = fixture.componentInstance;
    expect(form.editing()).toBe(true);
    expect(store['loadBankAccount']).toHaveBeenCalledWith(2);

    accounts.set([
      new BankAccount({ id: 2, bank: 'BBVA', accountNumber: '0011-02', type: BankAccountType.CHECKING, currency: 'PEN', openingBalance: 150000, openedOn: '2026-01-01', currentBalance: 96200 }),
    ]);
    fixture.detectChanges();
    expect(form.accountForm.controls.accountNumber.value).toBe('0011-02');
    expect(form.accountForm.controls.openingBalance.value).toBe(150000);
    expect(form.accountForm.controls.openedOn.value).toEqual(new Date(2026, 0, 1));

    form.accountForm.controls.bank.setValue(Bank.BCP);
    form.onSubmit();

    expect(store['updateBankAccount']).toHaveBeenCalledWith(
      2,
      { bank: Bank.BCP, accountNumber: '0011-02', type: BankAccountType.CHECKING, openingBalance: 150000, openedOn: '2026-01-01' },
      ['/treasury/bank-accounts', '2'],
    );
    expect(store['openBankAccount']).not.toHaveBeenCalled();
  });

  it('goes back to the account detail on cancel when correcting', () => {
    create('2').componentInstance.onCancel();
    expect(navigate).toHaveBeenCalledWith(['/treasury/bank-accounts', '2']);
  });
});
