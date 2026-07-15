import { Component, OnInit, OnDestroy, AfterViewChecked, inject, DestroyRef, ElementRef, NgZone } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Chart, DoughnutController, ArcElement, Tooltip } from 'chart.js';
import { AuthService } from '../../services/auth.service';
import { FeeService } from '../../services/payment.service';
import { CategoryFee, PaymentType } from '../../models/payment.model';

Chart.register(DoughnutController, ArcElement, Tooltip);

export interface FeeChartData {
  categoryName: string;
  paidCount: number;
  unpaidCount: number;
  isEmpty: boolean;
  type: PaymentType;
}

type PaymentStatus = 'paid' | 'pending' | null;

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, TranslatePipe],
  templateUrl: './dashboard.component.html',
})
export class DashboardComponent implements OnInit, AfterViewChecked, OnDestroy {
  private readonly authService = inject(AuthService);
  private readonly feeService = inject(FeeService);
  private readonly translate = inject(TranslateService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly el = inject(ElementRef);
  private readonly zone = inject(NgZone);
  private charts: Chart[] = [];
  private chartsRendered = false;

  feeCharts: FeeChartData[] = [];
  feeActiveTab: PaymentType = 'league';
  allFees: CategoryFee[] = [];
  playStatus: 'enabled' | 'not-enabled' | 'no-fee' | null = null;
  matchStatus: PaymentStatus = null;
  leagueStatus: PaymentStatus = null;
  travelStatus: PaymentStatus = null;
  loading = true;
  error: string | null = null;

  ngOnInit(): void {
    const user = this.authService.user();

    if (user?.role === 'admin') {
      this.feeService
        .getCurrentFees()
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (fees) => {
            this.allFees = fees;
            this.loadCharts();

            this.loading = false;
            this.chartsRendered = false;
          },
          error: () => {
            this.error = this.translate.instant('DASHBOARD.ERROR');
            this.loading = false;
          },
        });
    }

    if (user && (user.role === 'player' || user.role === 'captain')) {
      this.feeService
        .getCurrentFees()
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (fees) => {
            const matchFees = fees.filter((f) => f.type === 'match');
            const leagueFees = fees.filter((f) => f.type === 'league');
            const travelFees = fees.filter((f) => f.type === 'travel');

            if (matchFees.length === 0 || !matchFees[0]?.playerFees.find((pf) => pf.userId === user.id)) {
              this.playStatus = 'no-fee';
              this.loading = false;
              return;
            }

            const myFee = matchFees[0]?.playerFees.find((pf) => pf.userId === user.id);
            this.matchStatus = myFee?.status ?? null;

            const myLeague = leagueFees[0]?.playerFees.find((pf) => pf.userId === user.id);
            this.leagueStatus = myLeague?.status ?? null;

            const myTravel = travelFees[0]?.playerFees.find((pf) => pf.userId === user.id);
            this.travelStatus = myTravel?.status ?? null;

            const feePaid = myFee?.status === 'paid';
            const leaguePaid = !myLeague || myLeague.status === 'paid';
            const travelPaid = !myTravel || myTravel.status === 'paid';
            this.playStatus = feePaid && leaguePaid && travelPaid ? 'enabled' : 'not-enabled';
            this.loading = false;
          },
        });
    }
  }

  setFeeTab(tab: PaymentType): void {
    this.feeActiveTab = tab;
    this.charts = this.charts.filter((chart) => {
      const canvas = chart.canvas;
      if (canvas?.dataset['feeChartIndex'] !== undefined) {
        chart.destroy();
        return false;
      }

      return true;
    });

    this.loadCharts();
  }

  ngAfterViewChecked(): void {
    if (this.chartsRendered || this.loading || this.error) {
      return;
    }
    const feeCanvases = this.el.nativeElement.querySelectorAll('canvas[data-fee-chart-index]') as NodeListOf<HTMLCanvasElement>;
    if (feeCanvases.length === 0) {
      return;
    }
    this.chartsRendered = true;
    this.zone.runOutsideAngular(() => {
      feeCanvases.forEach((canvas) => {
        const index = Number(canvas.dataset['feeChartIndex']);
        const chartData = this.feeCharts[index];
        if (!chartData || chartData.isEmpty) return;
        const chart = new Chart(canvas, {
          type: 'doughnut',
          data: {
            labels: [this.translate.instant('DASHBOARD.PAID'), this.translate.instant('DASHBOARD.UNPAID')],
            datasets: [
              {
                data: [chartData.paidCount, chartData.unpaidCount],
                backgroundColor: ['#22c55e', '#ef4444'],
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: { legend: { display: false } },
          },
        });
        this.charts.push(chart);
      });
    });
  }

  ngOnDestroy(): void {
    this.charts.forEach((chart) => chart.destroy());
  }

  private loadCharts(): void {
    this.feeCharts = this.allFees
      .filter((fee) => fee.type === this.feeActiveTab)
      .map((fee) => ({
        categoryName: fee.categoryName,
        paidCount: fee.paidCount,
        unpaidCount: fee.unpaidCount,
        isEmpty: fee.paidCount === 0 && fee.unpaidCount === 0,
        type: fee.type,
      }));
  }
}
