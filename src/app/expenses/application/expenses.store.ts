import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';
import { IamStore } from '../../iam/application/iam.store';
import { AREA_ROLES } from '../../iam/domain/model/role';
import { Expense } from '../domain/model/expense.entity';
import { CorrectExpenseCommand, RegisterExpenseCommand } from '../domain/model/register-expense.command';
import { Supplier } from '../domain/model/supplier.entity';
import { ExpensesApi } from '../infrastructure/expenses-api';

/** Expenses context state: expenses (register, correct, annul) and suppliers. */
@Injectable({ providedIn: 'root' })
export class ExpensesStore {
  private readonly expensesApi = inject(ExpensesApi);
  private readonly iamStore = inject(IamStore);
  private readonly router = inject(Router);

  private readonly expensesSignal = signal<Expense[]>([]);
  private readonly suppliersSignal = signal<Supplier[]>([]);
  /** Requests in flight; several can run at once. */
  private readonly pendingSignal = signal(0);
  private readonly errorSignal = signal<string | null>(null);

  readonly expenses = this.expensesSignal.asReadonly();
  readonly suppliers = this.suppliersSignal.asReadonly();
  /** Expenses that still count: annulled ones stay listed but are left out of every total. */
  readonly activeExpenses = computed(() => this.expensesSignal().filter((expense) => expense.isActive()));
  readonly loading = computed(() => this.pendingSignal() > 0);
  readonly error = this.errorSignal.asReadonly();
  /** Management only reads; admin, accounting and engineers write (backend rule). */
  readonly canWrite = computed(() => this.iamStore.hasAnyRole(...AREA_ROLES.operationsWrite));
  /**
   * Registering needs a bank account or a partner, and the backend only lets finance roles read them
   * (backend #120): an engineer can correct and annul expenses but cannot choose how a new one was paid.
   */
  readonly canChoosePayment = computed(() => this.iamStore.hasAnyRole(...AREA_ROLES.finance));

  loadExpenses(): void {
    this.run(this.expensesApi.getExpenses(), 'Failed to load expenses', (expenses) =>
      this.expensesSignal.set(expenses),
    );
  }

  loadSuppliers(): void {
    this.run(this.expensesApi.getSuppliers(), 'Failed to load suppliers', (suppliers) =>
      this.suppliersSignal.set(suppliers),
    );
  }

  /** Creates a supplier and navigates to `navigateTo` when the API accepts it. */
  createSupplier(supplier: Supplier, navigateTo: string[]): void {
    this.run(this.expensesApi.createSupplier(supplier), 'Failed to create supplier', (created) => {
      this.suppliersSignal.update((suppliers) => [...suppliers, created]);
      void this.router.navigate(navigateTo);
    });
  }

  /** Deactivates or reactivates a supplier and replaces it in the list. Expenses it already has do not change. */
  setSupplierActive(id: number, active: boolean): void {
    this.run(this.expensesApi.setSupplierActive(id, active), 'Failed to change the supplier status', (changed) =>
      this.suppliersSignal.update((suppliers) => suppliers.map((s) => (s.id === changed.id ? changed : s))),
    );
  }

  /** Updates a supplier: name, phone, RUC and type (a company still needs a RUC). */
  updateSupplier(supplier: Supplier, navigateTo: string[]): void {
    this.run(this.expensesApi.updateSupplier(supplier), 'Failed to update supplier', (updated) => {
      this.suppliersSignal.update((suppliers) => suppliers.map((s) => (s.id === updated.id ? updated : s)));
      void this.router.navigate(navigateTo);
    });
  }

  /** Loads one expense fresh from the API (the edit form may be opened directly by URL). */
  loadExpense(id: number): void {
    this.run(this.expensesApi.getExpenseById(id), 'Failed to load expense', (expense) => this.upsertExpense(expense));
  }

  /** Registers an expense (the backend calculates the amounts) and navigates when the API accepts it. */
  registerExpense(command: RegisterExpenseCommand, navigateTo: string[]): void {
    this.run(this.expensesApi.registerExpense(command), 'Failed to register expense', (expense) => {
      this.upsertExpense(expense);
      void this.router.navigate(navigateTo);
    });
  }

  /** Corrects the category, project and description; amounts, voucher and payment never change. */
  correctExpense(id: number, command: CorrectExpenseCommand, navigateTo: string[]): void {
    this.run(this.expensesApi.correctExpense(id, command), 'Failed to correct expense', (expense) => {
      this.upsertExpense(expense);
      void this.router.navigate(navigateTo);
    });
  }

  /** Annuls an expense (it is never deleted); the backend answers with the annulled expense. */
  annulExpense(id: number): void {
    this.run(this.expensesApi.annulExpense(id), 'Failed to annul expense', (annulled) =>
      this.expensesSignal.update((expenses) => expenses.map((e) => (e.id === annulled.id ? annulled : e))),
    );
  }

  getExpenseById(id: number): Expense | undefined {
    return this.expensesSignal().find((expense) => expense.id === id);
  }

  getSupplierById(id: number | null): Supplier | undefined {
    return id === null ? undefined : this.suppliersSignal().find((supplier) => supplier.id === id);
  }

  private upsertExpense(expense: Expense): void {
    this.expensesSignal.update((expenses) =>
      expenses.some((e) => e.id === expense.id)
        ? expenses.map((e) => (e.id === expense.id ? expense : e))
        : [...expenses, expense],
    );
  }

  clearError(): void {
    this.errorSignal.set(null);
  }

  private run<T>(request: Observable<T>, fallback: string, onSuccess: (value: T) => void): void {
    this.pendingSignal.update((pending) => pending + 1);
    this.errorSignal.set(null);
    request.subscribe({
      next: (value) => {
        onSuccess(value);
        this.pendingSignal.update((pending) => pending - 1);
      },
      error: (error: unknown) => {
        this.errorSignal.set(error instanceof Error ? error.message : fallback);
        this.pendingSignal.update((pending) => pending - 1);
      },
    });
  }
}
