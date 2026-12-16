import { Component, computed, inject, OnInit, signal, viewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { ActiveFilter, applyActiveFilter } from '../../../../shared/presentation/active-filter';
import { ConfirmDialog } from '../../../../shared/presentation/components/confirm-dialog/confirm-dialog';
import { PageHeader } from '../../../../shared/presentation/components/page-header/page-header';
import { StatusChip } from '../../../../shared/presentation/components/status-chip/status-chip';
import { initialsOf } from '../../../../shared/presentation/initials';
import { ExpensesStore } from '../../../application/expenses.store';
import { Supplier } from '../../../domain/model/supplier.entity';

/** Suppliers of the company's expenses. Any signed-in user reads; admin, accounting and engineers write. */
@Component({
  selector: 'app-supplier-list',
  imports: [
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatIconModule,
    MatProgressBarModule,
    MatTooltipModule,
    TranslatePipe,
    PageHeader,
    StatusChip,
  ],
  templateUrl: './supplier-list.html',
  styles: `
    .active-filter { margin-bottom: 20px; }
    tr.inactive td { color: var(--mat-sys-outline); }
    .tag {
      padding: 1px 8px;
      border: 1px solid var(--mat-sys-outline-variant);
      border-radius: var(--brasper-radius-sm);
      background: var(--mat-sys-surface-container);
      font: var(--mat-sys-label-small);
      color: var(--mat-sys-on-surface-variant);
    }
  `,
})
export class SupplierList implements OnInit {
  private readonly expensesStore = inject(ExpensesStore);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly translate = inject(TranslateService);

  readonly loading = this.expensesStore.loading;
  readonly error = this.expensesStore.error;
  readonly canWrite = this.expensesStore.canWrite;
  readonly displayedColumns = computed(() => {
    const columns = ['businessName', 'ruc', 'type', 'phone', 'status'];
    return this.canWrite() ? [...columns, 'actions'] : columns;
  });

  readonly sort = viewChild(MatSort);
  readonly paginator = viewChild(MatPaginator);

  readonly dataSource = computed(() => {
    const source = new MatTableDataSource<Supplier>(applyActiveFilter(this.expensesStore.suppliers(), this.filter()));
    source.sortingDataAccessor = (supplier, column) =>
      column === 'status' ? (supplier.active ? 0 : 1) : String(supplier[column as keyof Supplier] ?? '').toLowerCase();
    const sort = this.sort();
    if (sort) {
      source.sort = sort;
    }
    const paginator = this.paginator();
    if (paginator) {
      source.paginator = paginator;
    }
    return source;
  });

  /** Active by default: an inactive supplier keeps its history but is no longer offered for new work. */
  readonly filter = signal<ActiveFilter>('ACTIVE');
  readonly activeCount = computed(() => this.expensesStore.suppliers().filter((item) => item.active).length);
  readonly totalCount = computed(() => this.expensesStore.suppliers().length);

  readonly initials = initialsOf;

  ngOnInit(): void {
    this.expensesStore.loadSuppliers();
  }

  onEdit(id: number): void {
    if (this.canWrite()) {
      void this.router.navigate(['/expenses/suppliers', id, 'edit']);
    }
  }

  /** Deactivates or reactivates after a confirmation; what it already has (expenses) does not change. */
  onToggleActive(supplier: Supplier): void {
    const key = supplier.active ? 'suppliers.deactivate' : 'suppliers.reactivate';
    ConfirmDialog.confirm(this.dialog, {
      title: this.translate.instant(key + 'Title'),
      message: this.translate.instant(key + 'Message', { name: supplier.businessName }),
    }).subscribe(() => this.expensesStore.setSupplierActive(supplier.id, !supplier.active));
  }

  onAdd(): void {
    void this.router.navigate(['/expenses/suppliers/new']);
  }
}
