import { Bank, BankAccountType } from './bank-account.entity';

/**
 * Corrects a bank account (backend `UpdateBankAccountResource`). Bank and number can always change; type, opening
 * balance and opening date only while the account has no movements (the backend answers 409 otherwise). The
 * currency never changes, so it is not sent.
 */
export interface UpdateBankAccountCommand {
  bank: Bank;
  accountNumber: string;
  type: BankAccountType;
  openingBalance: number;
  openedOn: string;
}
