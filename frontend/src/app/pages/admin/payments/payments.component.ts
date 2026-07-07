import { Component, OnInit, inject, DestroyRef, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { FeeService } from '../../../services/payment.service';
import { PlayerService } from '../../../services/player.service';
import { CategoryFee, PaymentType } from '../../../models/payment.model';
import { Category } from '../../../models/player.model';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { FixtureService } from '../../../services/fixture.service';

@Component({
  selector: 'app-admin-fees',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe, ModalComponent],
  templateUrl: './payments.component.html',
})
export class AdminFeesComponent implements OnInit {
  private readonly feeService = inject(FeeService);
  private readonly playerService = inject(PlayerService);
  private readonly fixtureService = inject(FixtureService);
  private readonly translate = inject(TranslateService);
  private readonly destroyRef = inject(DestroyRef);

  fees: CategoryFee[] = [];
  categories: Category[] = [];
  enabledTravelCategories: Category[] = [];
  loading = true;
  error: string | null = null;
  activeTab: PaymentType = 'match';

  showForm = signal(false);
  formLoading = signal(false);
  formError = signal<string | null>(null);
  deletePayment = signal<string | null>(null);
  deleteError = signal<string | null>(null);

  formData = {
    categoryId: '',
    totalAmount: 0,
    availablePlayers: 0,
  };

  get filteredFees(): CategoryFee[] {
    return this.fees.filter((f) => f.type === this.activeTab);
  }

  get unconfiguredCategories(): Category[] {
    const configuredIds = new Set(this.filteredFees.map((f) => f.categoryId));
    return this.categories.filter((c) => !configuredIds.has(c.id));
  }

  ngOnInit(): void {
    this.loadData();
  }

  setTab(tab: PaymentType): void {
    this.activeTab = tab;
    this.showForm.set(false);
  }

  openConfigForm(categoryId: string): void {
    const existing = this.filteredFees.find((f) => f.categoryId === categoryId);
    this.formData = {
      categoryId,
      totalAmount: existing?.totalAmount ?? 0,
      availablePlayers: existing?.availablePlayers ?? 0,
    };
    this.formError.set(null);
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
    this.formError.set(null);
  }

  onSubmit(): void {
    this.formError.set(null);
    this.formLoading.set(true);

    this.feeService
      .createFee({
        categoryId: this.formData.categoryId,
        totalAmount: this.formData.totalAmount,
        availablePlayers: this.formData.availablePlayers,
        type: this.activeTab,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.formLoading.set(false);
          this.showForm.set(false);
          this.reloadFees();
        },
        error: () => {
          this.formLoading.set(false);
          this.formError.set(this.translate.instant('ADMIN_PAYMENTS.ERROR_SAVE'));
        },
      });
  }

  onMarkPaid(playerFeeId: string): void {
    this.feeService
      .markPlayerPaid(playerFeeId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.reloadFees(),
      });
  }

  getCategoryName(categoryId: string): string {
    return this.categories.find((c) => c.id === categoryId)?.name ?? categoryId;
  }

  confirmDeletePayment(id: string): void {
    this.deleteError.set(null);
    this.deletePayment.set(id);
  }

  cancelDelete(): void {
    this.deletePayment.set(null);
  }

  onConfirmDelete(): void {
    const payment = this.fees.find((f) => f.id === this.deletePayment());

    if (!payment) {
      this.deletePayment.set(null);
      return;
    }

    this.feeService
      .deletePayment({ paymentId: payment.id, type: payment.type })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.reloadFees();
          this.deletePayment.set(null);
        },
        error: () => {
          this.deleteError.set(this.translate.instant('ADMIN_PAYMENTS.ERROR_DELETE'));
          this.deletePayment.set(null);
        },
      });
  }

  isEnabledTravelCategory(categoryId: string): boolean {
    if (this.activeTab !== 'travel') {
      return false;
    }
    
    return !this.enabledTravelCategories.some((c) => c.id === categoryId);
  }

  private loadData(): void {
    forkJoin({
      fees: this.feeService.getCurrentFees(),
      categories: this.playerService.getCategories(),
      // The enabled-travel list only disables some buttons; a fixture-API outage
      // must not take down the whole payments page, so it degrades to an empty list.
      enabledTravelCategories: this.fixtureService
        .getEnabledTravelCategories()
        .pipe(catchError(() => of([] as Category[]))),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ fees, categories, enabledTravelCategories }) => {
          this.fees = fees;
          this.categories = categories;
          this.enabledTravelCategories = enabledTravelCategories;
          this.loading = false;
        },
        error: () => {
          this.error = this.translate.instant('ADMIN_PAYMENTS.ERROR_LOAD');
          this.loading = false;
        },
      });
  }

  private reloadFees(): void {
    this.feeService
      .getCurrentFees()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (fees) => {
          this.fees = fees;
        },
      });
  }
}
