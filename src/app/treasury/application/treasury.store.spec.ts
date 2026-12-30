import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { IamStore } from '../../iam/application/iam.store';
import { Role } from '../../iam/domain/model/role';
import { Bank, BankAccount, BankAccountType } from '../domain/model/bank-account.entity';
import { TreasuryApi } from '../infrastructure/treasury-api';
import { TreasuryStore } from './treasury.store';

const account = (id: number, currentBalance: number, type = BankAccountType.CHECKING, currency = 'PEN') =>
  new BankAccount({ id, bank: 'BCP', accountNumber: `00${id}`, type, currency, openingBalance: currentBalance, currentBalance });

/** The 4 accounts of DATOS.md §8 (S/ 494,350.00 in total). */
const datosAccounts = () => [
  account(1, 318450),
  account(2, 96200),
  account(3, 76200, BankAccountType.DETRACTIONS),
  account(4, 3500, BankAccountType.PETTY_CASH),
];

describe('TreasuryStore', () => {
  let api: Record<string, ReturnType<typeof vi.fn>>;
  let router: { navigate: ReturnType<typeof vi.fn> };
  let role: Role;

  const createStore = () => {
    TestBed.configureTestingModule({
      providers: [
        { provide: TreasuryApi, useValue: api },
        { provide: IamStore, useValue: { hasAnyRole: (...roles: Role[]) => roles.includes(role) } },
        { provide: Router, useValue: router },
      ],
    });
    return TestBed.inject(TreasuryStore);
  };

  beforeEach(() => {
    role = Role.ROLE_ACCOUNTING;
    router = { navigate: vi.fn() };
    api = {
      getBankAccounts: vi.fn().mockReturnValue(of(datosAccounts())),
      openBankAccount: vi.fn(),
      updateBankAccount: vi.fn(),
    };
  });

  it('adds up the cash of the PEN accounts (DATOS.md: S/ 494,350.00)', () => {
    const store = createStore();
    store.loadBankAccounts();
    expect(store.totalBalance()).toBe(494350);
  });

  it('adds in cents and leaves accounts in other currencies out of the PEN total', () => {
    api['getBankAccounts'].mockReturnValue(of([account(1, 0.1), account(2, 0.2), account(3, 500, BankAccountType.CHECKING, 'USD')]));
    const store = createStore();
    store.loadBankAccounts();
    expect(store.totalBalance()).toBe(0.3);
  });

  it('adds the opened account and navigates to the list', () => {
    api['openBankAccount'].mockReturnValue(of(account(5, 20000)));
    const store = createStore();
    store.loadBankAccounts();
    store.openBankAccount(
      { bank: Bank.BBVA, accountNumber: '0011-0234-0200987654', type: BankAccountType.CHECKING, currency: 'PEN', openingBalance: 20000, openedOn: '2026-11-09' },
      ['/treasury/bank-accounts'],
    );
    expect(store.bankAccounts()).toHaveLength(5);
    expect(store.totalBalance()).toBe(514350);
    expect(router.navigate).toHaveBeenCalledWith(['/treasury/bank-accounts']);
  });

  it('shows the API error and stays on the form when the number already exists', () => {
    api['openBankAccount'].mockReturnValue(throwError(() => new Error('Ya existe una cuenta bancaria con ese número.')));
    const store = createStore();
    store.openBankAccount(
      { bank: Bank.BCP, accountNumber: '193-2456789-0-12', type: BankAccountType.CHECKING, currency: 'PEN', openingBalance: 0, openedOn: '2026-11-09' },
      ['/treasury/bank-accounts'],
    );
    expect(store.error()).toBe('Ya existe una cuenta bancaria con ese número.');
    expect(store.loading()).toBe(false);
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('replaces the corrected account and goes back to its detail', () => {
    const corrected = new BankAccount({ id: 2, bank: 'BCP', accountNumber: '002-9', type: BankAccountType.CHECKING, currency: 'PEN', openingBalance: 96200, openedOn: '2026-01-01', currentBalance: 96200 });
    api['updateBankAccount'].mockReturnValue(of(corrected));
    const store = createStore();
    store.loadBankAccounts();
    const command = { bank: Bank.BCP, accountNumber: '002-9', type: BankAccountType.CHECKING, openingBalance: 96200, openedOn: '2026-01-01' };
    store.updateBankAccount(2, command, ['/treasury/bank-accounts', '2']);
    expect(api['updateBankAccount']).toHaveBeenCalledWith(2, command);
    expect(store.bankAccounts()).toHaveLength(4);
    expect(store.getBankAccountById(2)?.accountNumber).toBe('002-9');
    expect(router.navigate).toHaveBeenCalledWith(['/treasury/bank-accounts', '2']);
  });

  it('keeps the form open with the message when an account with movements changes its opening data', () => {
    const message = 'La cuenta ya tiene movimientos: su tipo, saldo inicial y fecha de apertura ya no se pueden cambiar.';
    api['updateBankAccount'].mockReturnValue(throwError(() => new Error(message)));
    const store = createStore();
    store.updateBankAccount(
      1,
      { bank: Bank.BCP, accountNumber: '001', type: BankAccountType.CHECKING, openingBalance: 1, openedOn: '2026-01-01' },
      ['/treasury/bank-accounts', '1'],
    );
    expect(store.error()).toBe(message);
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('lets admin and accounting write but not management', () => {
    expect(createStore().canWrite()).toBe(true);
    TestBed.resetTestingModule();
    role = Role.ROLE_MANAGEMENT;
    expect(createStore().canWrite()).toBe(false);
  });

  it('stops offering a deactivated account but keeps it for its history', () => {
    const inactive = new BankAccount({ id: 2, bank: 'BCP', accountNumber: '002', type: BankAccountType.CHECKING, currency: 'PEN', openingBalance: 0, currentBalance: 0, active: false });
    api['setBankAccountActive'] = vi.fn().mockReturnValue(of(inactive));
    const store = createStore();
    store.loadBankAccounts();
    store.setBankAccountActive(2, false);
    expect(api['setBankAccountActive']).toHaveBeenCalledWith(2, false);
    expect(store.activeBankAccounts().map((a) => a.id)).toEqual([1, 3, 4]);
    expect(store.getBankAccountById(2)?.active).toBe(false);
  });

  it('shows the API error and keeps the account active when it still has money', () => {
    api['setBankAccountActive'] = vi.fn().mockReturnValue(throwError(() => new Error('Solo se desactiva una cuenta con saldo 0.')));
    const store = createStore();
    store.loadBankAccounts();
    store.setBankAccountActive(1, false);
    expect(store.error()).toBe('Solo se desactiva una cuenta con saldo 0.');
    expect(store.activeBankAccounts()).toHaveLength(4);
  });
});
