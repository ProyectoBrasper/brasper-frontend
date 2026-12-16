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
import { ProjectsStore } from '../../../application/projects.store';
import { Client } from '../../../domain/model/client.entity';

/**
 * Clients the company quotes and invoices projects to.
 */
@Component({
  selector: 'app-client-list',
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
  templateUrl: './client-list.html',
  styles: `
    .active-filter { margin-bottom: 20px; }
    tr.inactive td { color: var(--mat-sys-outline); }
  `,
})
export class ClientList implements OnInit {
  private readonly projectsStore = inject(ProjectsStore);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly translate = inject(TranslateService);

  readonly loading = this.projectsStore.loading;
  readonly error = this.projectsStore.error;
  readonly canWrite = this.projectsStore.canWrite;
  readonly displayedColumns = computed(() => {
    const columns = ['businessName', 'ruc', 'contactName', 'phone', 'email', 'status'];
    return this.canWrite() ? [...columns, 'actions'] : columns;
  });

  readonly sort = viewChild(MatSort);
  readonly paginator = viewChild(MatPaginator);

  readonly dataSource = computed(() => {
    const source = new MatTableDataSource<Client>(applyActiveFilter(this.projectsStore.clients(), this.filter()));
    source.sortingDataAccessor = (client, column) =>
      column === 'status' ? (client.active ? 0 : 1) : String(client[column as keyof Client] ?? '').toLowerCase();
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

  /** Active by default: an inactive client keeps its history but is no longer offered for new work. */
  readonly filter = signal<ActiveFilter>('ACTIVE');
  readonly activeCount = computed(() => this.projectsStore.clients().filter((item) => item.active).length);
  readonly totalCount = computed(() => this.projectsStore.clients().length);

  readonly initials = initialsOf;

  ngOnInit(): void {
    this.projectsStore.loadClients();
  }

  onEdit(id: number): void {
    if (this.canWrite()) {
      void this.router.navigate(['/projects/clients', id, 'edit']);
    }
  }

  /** Deactivates or reactivates after a confirmation; what it already has (projects and invoices) does not change. */
  onToggleActive(client: Client): void {
    const key = client.active ? 'clients.deactivate' : 'clients.reactivate';
    ConfirmDialog.confirm(this.dialog, {
      title: this.translate.instant(key + 'Title'),
      message: this.translate.instant(key + 'Message', { name: client.businessName }),
    }).subscribe(() => this.projectsStore.setClientActive(client.id, !client.active));
  }

  onAdd(): void {
    void this.router.navigate(['/projects/clients/new']);
  }
}
