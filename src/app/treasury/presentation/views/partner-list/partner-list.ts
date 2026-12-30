import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTableModule } from '@angular/material/table';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { Period } from '../../../../shared/domain/model/period';
import { ActiveFilter, applyActiveFilter } from '../../../../shared/presentation/active-filter';
import { ConfirmDialog } from '../../../../shared/presentation/components/confirm-dialog/confirm-dialog';
import { PageHeader } from '../../../../shared/presentation/components/page-header/page-header';
import { PeriodSelector } from '../../../../shared/presentation/components/period-selector/period-selector';
import { StatusChip } from '../../../../shared/presentation/components/status-chip/status-chip';
import { initialsOf } from '../../../../shared/presentation/initials';
import { MoneyPipe } from '../../../../shared/presentation/money.pipe';
import { TreasuryStore } from '../../../application/treasury.store';
import { RegisterContributionCommand, RegisterPartnerCommand } from '../../../domain/model/partner.commands';
import { Partner, PartnerContribution } from '../../../domain/model/partner.entity';
import { contributionsIn, contributionsTotal } from '../../../domain/services/partner-figures';
import {
  RegisterContributionData,
  RegisterContributionDialog,
} from '../../components/register-contribution-dialog/register-contribution-dialog';
import {
  PartnerDialogData,
  RegisterPartnerDialog,
} from '../../components/register-partner-dialog/register-partner-dialog';

const today = new Date();

/**
 * Partners and their contributions (`/treasury/partners`): one card per partner with what they put in overall, and
 * the contributions of the chosen month (the backend sends them inside each partner, so the month is filtered here).
 * Admin and accounting register, correct and deactivate partners and register contributions; management only reads.
 */
@Component({
  selector: 'app-partner-list',
  imports: [
    DatePipe,
    MatTableModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatIconModule,
    MatProgressBarModule,
    TranslatePipe,
    MoneyPipe,
    PageHeader,
    PeriodSelector,
    StatusChip,
  ],
  templateUrl: './partner-list.html',
  styleUrl: './partner-list.css',
})
export class PartnerList implements OnInit {
  private readonly treasuryStore = inject(TreasuryStore);
  private readonly dialog = inject(MatDialog);
  private readonly translate = inject(TranslateService);

  /** Active by default. The contributions of the month below include every partner: they are history. */
  readonly filter = signal<ActiveFilter>('ACTIVE');
  readonly activeCount = computed(() => this.treasuryStore.activePartners().length);
  readonly totalCount = computed(() => this.treasuryStore.partners().length);
  /** In the order they were registered, as the mockup shows them (a new partner goes last). */
  readonly partners = computed(() =>
    applyActiveFilter(this.treasuryStore.partners(), this.filter()).sort((a, b) => a.id - b.id),
  );
  readonly period = signal(new Period(today.getFullYear(), today.getMonth() + 1));
  readonly rows = computed(() => contributionsIn(this.treasuryStore.partners(), this.period()));
  readonly periodTotal = computed(() => contributionsTotal(this.rows()));
  readonly loading = this.treasuryStore.loading;
  readonly error = this.treasuryStore.error;
  readonly canWrite = this.treasuryStore.canWrite;
  readonly columns = ['contributedOn', 'partner', 'concept', 'amount', 'reimbursable', 'destination'];

  ngOnInit(): void {
    this.treasuryStore.clearError();
    this.treasuryStore.loadPartners();
    if (this.treasuryStore.bankAccounts().length === 0) {
      this.treasuryStore.loadBankAccounts();
    }
  }

  initials(partner: Partner): string {
    return initialsOf(partner.fullName);
  }

  /** Where the money went: an account, an expense the partner paid out of pocket, or nowhere. */
  destination(contribution: PartnerContribution): string {
    if (contribution.bankAccountId !== null) {
      const account = this.treasuryStore.getBankAccountById(contribution.bankAccountId);
      return account ? `${this.translate.instant('bank.' + account.bank)} · ${account.accountNumber}` : '…';
    }
    if (contribution.expenseId !== null) {
      return this.translate.instant('partners.expensePaid', { id: contribution.expenseId });
    }
    return this.translate.instant('partners.noAccount');
  }

  onRegisterPartner(): void {
    this.dialog
      .open<RegisterPartnerDialog, void, RegisterPartnerCommand>(RegisterPartnerDialog, { width: '480px' })
      .afterClosed()
      .subscribe((command) => {
        if (command) {
          this.treasuryStore.registerPartner(command);
        }
      });
  }

  /** Corrects the name or role; the dialog opens with the current values. */
  onEditPartner(partner: Partner): void {
    this.dialog
      .open<RegisterPartnerDialog, PartnerDialogData, RegisterPartnerCommand>(RegisterPartnerDialog, {
        data: { partner },
        width: '480px',
      })
      .afterClosed()
      .subscribe((command) => {
        if (command) {
          this.treasuryStore.updatePartner(partner.id, command);
        }
      });
  }

  /** Deactivates or reactivates after a confirmation; the contributions it already has do not change. */
  onToggleActive(partner: Partner): void {
    const key = partner.active ? 'partners.deactivate' : 'partners.reactivate';
    ConfirmDialog.confirm(this.dialog, {
      title: this.translate.instant(key + 'Title'),
      message: this.translate.instant(key + 'Message', { name: partner.fullName }),
    }).subscribe(() => this.treasuryStore.setPartnerActive(partner.id, !partner.active));
  }

  onRegisterContribution(partner: Partner): void {
    this.dialog
      .open<RegisterContributionDialog, RegisterContributionData, RegisterContributionCommand>(
        RegisterContributionDialog,
        { data: { partner, bankAccounts: this.treasuryStore.activeBankAccounts() }, width: '520px' },
      )
      .afterClosed()
      .subscribe((command) => {
        if (command) {
          this.treasuryStore.registerContribution(partner.id, command);
        }
      });
  }
}
