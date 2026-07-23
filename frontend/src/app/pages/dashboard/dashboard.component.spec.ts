import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { of, throwError, Subject } from 'rxjs';
import { DashboardComponent } from './dashboard.component';
import { AuthService } from '../../services/auth.service';
import { FeeService } from '../../services/payment.service';
import { provideTranslateTesting, setupTestTranslations } from '../../testing/translate-testing';
import { CategoryFee, PlayerFee } from '../../models/payment.model';

const mockMatchFees: CategoryFee[] = [
  {
    id: 'fee-1', categoryId: 'cat-1', categoryName: 'Sub 14',
    totalAmount: 3000, availablePlayers: 10, perPlayerAmount: 300,
    periodStartDate: '2026-06-15', createdBy: 'admin-1', createdAt: '2026-06-15T00:00:00Z',
    type: 'match', playerFees: [], paidCount: 7, unpaidCount: 3,
  },
  {
    id: 'fee-2', categoryId: 'cat-2', categoryName: 'Sub 16',
    totalAmount: 4000, availablePlayers: 8, perPlayerAmount: 500,
    periodStartDate: '2026-06-15', createdBy: 'admin-1', createdAt: '2026-06-15T00:00:00Z',
    type: 'match', playerFees: [], paidCount: 5, unpaidCount: 3,
  },
];

const mockLeagueFees: CategoryFee[] = [
  {
    id: 'league-1', categoryId: 'cat-1', categoryName: 'Sub 14',
    totalAmount: 2000, availablePlayers: 10, perPlayerAmount: 200,
    periodStartDate: '2026-06-01', createdBy: 'admin-1', createdAt: '2026-06-01T00:00:00Z',
    type: 'league', playerFees: [], paidCount: 8, unpaidCount: 2,
  },
];

const mockTravelFeeAdmin: CategoryFee[] = [
  {
    id: 'travel-admin-1', categoryId: 'cat-1', categoryName: 'Sub 14',
    totalAmount: 1500, availablePlayers: 10, perPlayerAmount: 150,
    periodStartDate: '2026-06-15', createdBy: 'admin-1', createdAt: '2026-06-15T00:00:00Z',
    type: 'travel', playerFees: [], paidCount: 4, unpaidCount: 6,
  },
];

const mockAllFees: CategoryFee[] = [...mockMatchFees, ...mockLeagueFees, ...mockTravelFeeAdmin];

const mockPlayerFeePaid: PlayerFee = {
  id: 'pf-1', feeId: 'fee-1', userId: 'user-1',
  playerName: 'Mateo Alvarez', status: 'paid', paidAt: '2026-06-16T10:00:00Z',
};

const mockPlayerFeePending: PlayerFee = {
  id: 'pf-1', feeId: 'fee-1', userId: 'user-1',
  playerName: 'Mateo Alvarez', status: 'pending', paidAt: null,
};

const mockFeesWithPaidPlayer: CategoryFee[] = [{
  id: 'fee-1', categoryId: 'cat-1', categoryName: 'Sub 14',
  totalAmount: 3000, availablePlayers: 10, perPlayerAmount: 300,
  periodStartDate: '2026-06-15', createdBy: 'admin-1', createdAt: '2026-06-15T00:00:00Z',
  type: 'match', playerFees: [mockPlayerFeePaid], paidCount: 1, unpaidCount: 0,
}];

const mockFeesWithPendingPlayer: CategoryFee[] = [{
  id: 'fee-1', categoryId: 'cat-1', categoryName: 'Sub 14',
  totalAmount: 3000, availablePlayers: 10, perPlayerAmount: 300,
  periodStartDate: '2026-06-15', createdBy: 'admin-1', createdAt: '2026-06-15T00:00:00Z',
  type: 'match', playerFees: [mockPlayerFeePending], paidCount: 0, unpaidCount: 1,
}];

const mockTravelPaid: CategoryFee = {
  id: 'travel-1', categoryId: 'cat-1', categoryName: 'Sub 14',
  totalAmount: 1500, availablePlayers: 10, perPlayerAmount: 150,
  periodStartDate: '2026-06-15', createdBy: 'admin-1', createdAt: '2026-06-15T00:00:00Z',
  type: 'travel',
  playerFees: [{ id: 'tpf-1', feeId: 'travel-1', userId: 'user-1', playerName: 'Mateo Alvarez', status: 'paid', paidAt: '2026-06-16T11:00:00Z' }],
  paidCount: 1, unpaidCount: 0,
};

const mockTravelPending: CategoryFee = {
  ...mockTravelPaid,
  playerFees: [{ id: 'tpf-1', feeId: 'travel-1', userId: 'user-1', playerName: 'Mateo Alvarez', status: 'pending', paidAt: null }],
  paidCount: 0, unpaidCount: 1,
};

describe('DashboardComponent', () => {
  let component: DashboardComponent;
  let fixture: ComponentFixture<DashboardComponent>;
  let feeServiceMock: jest.Mocked<Partial<FeeService>>;

  function createTestBed(userRole = 'admin') {
    feeServiceMock = {
      getCurrentFees: jest.fn().mockReturnValue(of(mockAllFees)),
    };

    const authServiceMock = {
      user: jest.fn().mockReturnValue({ id: 'user-1', role: userRole, categoryId: userRole === 'admin' ? null : 'cat-1' }),
      isAuthenticated: jest.fn().mockReturnValue(true),
      userName: jest.fn().mockReturnValue('Admin CEC'),
      getToken: jest.fn().mockReturnValue('token'),
    };

    return TestBed.configureTestingModule({
      imports: [DashboardComponent, RouterModule.forRoot([])],
      providers: [
        { provide: AuthService, useValue: authServiceMock },
        { provide: FeeService, useValue: feeServiceMock },
        ...provideTranslateTesting(),
      ],
    }).compileComponents().then(() => {
      setupTestTranslations(TestBed.inject(TranslateService));
    });
  }

  beforeEach(async () => {
    await createTestBed('admin');

    fixture = TestBed.createComponent(DashboardComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    fixture.detectChanges();
    expect(component).toBeTruthy();
  });

  describe('loading state', () => {
    it('should show loading initially', () => {
      expect(component.loading).toBe(true);
    });

    it('should hide loading after data is fetched', () => {
      fixture.detectChanges();
      expect(component.loading).toBe(false);
    });

    it('should render a loading indicator until fees resolve', () => {
      const feesSubject = new Subject<CategoryFee[]>();
      feeServiceMock.getCurrentFees!.mockReturnValue(feesSubject.asObservable());
      fixture = TestBed.createComponent(DashboardComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('[data-testid="loading-state"]')).toBeTruthy();

      feesSubject.next(mockAllFees);
      feesSubject.complete();
      fixture.detectChanges();
      expect(compiled.querySelector('[data-testid="loading-state"]')).toBeNull();
    });
  });

  describe('data loaded', () => {
    it('should fetch fees on init', () => {
      fixture.detectChanges();
      expect(feeServiceMock.getCurrentFees).toHaveBeenCalled();
    });

    it('should not render legacy category (player-count) chart cards', () => {
      fixture.detectChanges();
      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelectorAll('[data-testid="chart-card"]').length).toBe(0);
      expect(compiled.querySelectorAll('canvas[data-chart-index]').length).toBe(0);
      expect(compiled.querySelectorAll('[data-testid="chart-legend"]').length).toBe(0);
    });
  });

  describe('error state', () => {
    it('should show error when fees fail to load for admin', () => {
      feeServiceMock.getCurrentFees!.mockReturnValue(throwError(() => new Error('Network error')));
      fixture = TestBed.createComponent(DashboardComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();

      expect(component.error).toBeTruthy();
      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('[data-testid="error-state"]')).toBeTruthy();
    });

    it('should not show charts when error occurs', () => {
      feeServiceMock.getCurrentFees!.mockReturnValue(throwError(() => new Error('Network error')));
      fixture = TestBed.createComponent(DashboardComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelectorAll('[data-testid="fee-chart-card"]').length).toBe(0);
    });

    it('should display user-friendly error message', () => {
      feeServiceMock.getCurrentFees!.mockReturnValue(throwError(() => new Error('Network error')));
      fixture = TestBed.createComponent(DashboardComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const errorEl = compiled.querySelector('[data-testid="error-state"]');
      expect(errorEl?.textContent).toContain('Unable to load dashboard data');
    });
  });

  describe('admin fee charts', () => {
    it('should load fee data for admin', () => {
      fixture.detectChanges();
      expect(feeServiceMock.getCurrentFees).toHaveBeenCalled();
    });

    it('should create fee chart data only for active tab (league by default)', () => {
      fixture.detectChanges();
      expect(component.feeCharts.length).toBe(1);
      expect(component.feeCharts.every((c) => c.type === 'league')).toBe(true);
    });

    it('should compute correct paid/unpaid counts', () => {
      fixture.detectChanges();
      const chart = component.feeCharts.find((c) => c.categoryName === 'Sub 14');
      expect(chart).toBeTruthy();
      expect(chart!.paidCount).toBe(8);
      expect(chart!.unpaidCount).toBe(2);
    });

    it('should render fee chart cards in template for active tab', () => {
      fixture.detectChanges();
      const compiled = fixture.nativeElement as HTMLElement;
      const feeCards = compiled.querySelectorAll('[data-testid="fee-chart-card"]');
      expect(feeCards.length).toBe(1);
    });

    it('should display paid/unpaid legend', () => {
      fixture.detectChanges();
      const compiled = fixture.nativeElement as HTMLElement;
      const legends = compiled.querySelectorAll('[data-testid="fee-chart-legend"]');
      expect(legends.length).toBe(1);
      expect(legends[0].textContent).toContain('Paid: 8');
      expect(legends[0].textContent).toContain('Unpaid: 2');
    });

    it('should not render the fee charts section title (removed by SCRUM-44)', () => {
      fixture.detectChanges();
      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('[data-testid="fee-charts-title"]')).toBeNull();
    });

    it('should handle empty fees gracefully', () => {
      feeServiceMock.getCurrentFees!.mockReturnValue(of([]));
      fixture = TestBed.createComponent(DashboardComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();
      expect(component.feeCharts.length).toBe(0);
    });
  });

  describe('fee chart tabs', () => {
    it('should render 3 tab buttons', () => {
      fixture.detectChanges();
      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('[data-testid="fee-tab-match"]')).toBeTruthy();
      expect(compiled.querySelector('[data-testid="fee-tab-league"]')).toBeTruthy();
      expect(compiled.querySelector('[data-testid="fee-tab-travel"]')).toBeTruthy();
    });

    it('should default to league tab', () => {
      fixture.detectChanges();
      expect(component.feeActiveTab).toBe('league');
    });

    it('should show only match fees when match tab is clicked', () => {
      fixture.detectChanges();
      component.setFeeTab('match');
      fixture.detectChanges();

      expect(component.feeActiveTab).toBe('match');
      expect(component.feeCharts.length).toBe(2);
      expect(component.feeCharts.every((c) => c.type === 'match')).toBe(true);
    });

    it('should show only league fees when league tab is clicked', () => {
      fixture.detectChanges();
      component.setFeeTab('league');
      fixture.detectChanges();

      expect(component.feeActiveTab).toBe('league');
      expect(component.feeCharts.length).toBe(1);
      expect(component.feeCharts[0].categoryName).toBe('Sub 14');
      expect(component.feeCharts[0].type).toBe('league');
    });

    it('should show only travel fees when travel tab is clicked', () => {
      fixture.detectChanges();
      component.setFeeTab('travel');
      fixture.detectChanges();

      expect(component.feeActiveTab).toBe('travel');
      expect(component.feeCharts.length).toBe(1);
      expect(component.feeCharts[0].paidCount).toBe(4);
      expect(component.feeCharts[0].unpaidCount).toBe(6);
    });

    it('should show empty state when tab has no configured fees', () => {
      feeServiceMock.getCurrentFees!.mockReturnValue(of(mockMatchFees));
      fixture = TestBed.createComponent(DashboardComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();

      component.setFeeTab('league');
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const emptyState = compiled.querySelector('[data-testid="fee-tab-empty"]');
      expect(emptyState).toBeTruthy();
      expect(emptyState?.textContent).toContain('No fees configured for this type');
    });

    it('should update chart cards when switching tabs', () => {
      fixture.detectChanges();
      const compiled = fixture.nativeElement as HTMLElement;

      let feeCards = compiled.querySelectorAll('[data-testid="fee-chart-card"]');
      expect(feeCards.length).toBe(1);

      component.setFeeTab('match');
      fixture.detectChanges();
      feeCards = compiled.querySelectorAll('[data-testid="fee-chart-card"]');
      expect(feeCards.length).toBe(2);
    });

    it('should still show tabs with empty state when no fees exist at all', () => {
      feeServiceMock.getCurrentFees!.mockReturnValue(of([]));
      fixture = TestBed.createComponent(DashboardComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('[data-testid="fee-tab-match"]')).toBeTruthy();
      expect(compiled.querySelector('[data-testid="fee-tab-empty"]')).toBeTruthy();
    });

    it('should re-render charts when switching tabs', () => {
      fixture.detectChanges();
      expect(component.feeCharts.length).toBe(1);

      component.setFeeTab('travel');
      fixture.detectChanges();
      expect(component.feeCharts.length).toBe(1);
      expect(component.feeCharts[0].paidCount).toBe(4);
    });
  });

  describe('non-admin fee charts', () => {
    it('should load fee data for player role (used for play status)', async () => {
      TestBed.resetTestingModule();
      await createTestBed('player');
      fixture = TestBed.createComponent(DashboardComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();

      expect(feeServiceMock.getCurrentFees).toHaveBeenCalled();
    });

    it('should not show fee chart cards for player role', async () => {
      TestBed.resetTestingModule();
      await createTestBed('player');
      fixture = TestBed.createComponent(DashboardComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelectorAll('[data-testid="fee-chart-card"]').length).toBe(0);
    });
  });

  describe('play eligibility status card', () => {
    it('should show enabled status when player fee is paid', async () => {
      TestBed.resetTestingModule();
      await createTestBed('player');
      feeServiceMock.getCurrentFees!.mockReturnValue(of(mockFeesWithPaidPlayer));
      fixture = TestBed.createComponent(DashboardComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();

      expect(component.playStatus).toBe('enabled');
      const compiled = fixture.nativeElement as HTMLElement;
      const card = compiled.querySelector('[data-testid="play-status-enabled"]');
      expect(card).toBeTruthy();
      expect(card?.textContent).toContain("You're enabled to play this weekend");
    });

    it('should show not-enabled status when player fee is pending', async () => {
      TestBed.resetTestingModule();
      await createTestBed('player');
      feeServiceMock.getCurrentFees!.mockReturnValue(of(mockFeesWithPendingPlayer));
      fixture = TestBed.createComponent(DashboardComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();

      expect(component.playStatus).toBe('not-enabled');
      const compiled = fixture.nativeElement as HTMLElement;
      const card = compiled.querySelector('[data-testid="play-status-not-enabled"]');
      expect(card).toBeTruthy();
      expect(card?.textContent).toContain("you're not enabled to play this weekend");
    });

    it('should show link to fees page when fee is pending', async () => {
      TestBed.resetTestingModule();
      await createTestBed('player');
      feeServiceMock.getCurrentFees!.mockReturnValue(of(mockFeesWithPendingPlayer));
      fixture = TestBed.createComponent(DashboardComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const link = compiled.querySelector('[data-testid="play-status-not-enabled"] a');
      expect(link).toBeTruthy();
      expect(link?.textContent).toContain('Go to My Payments to pay and play this weekend');
      expect(link?.getAttribute('href')).toBe('/payments');
    });

    it('should show no-fee status when no fee configured for the week', async () => {
      TestBed.resetTestingModule();
      await createTestBed('player');
      feeServiceMock.getCurrentFees!.mockReturnValue(of([]));
      fixture = TestBed.createComponent(DashboardComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();

      expect(component.playStatus).toBe('no-fee');
      const compiled = fixture.nativeElement as HTMLElement;
      const card = compiled.querySelector('[data-testid="play-status-no-fee"]');
      expect(card).toBeTruthy();
      expect(card?.textContent).toContain('No fee configured for this week yet');
    });

    it('should show enabled status for captain with paid fee', async () => {
      TestBed.resetTestingModule();
      await createTestBed('captain');
      feeServiceMock.getCurrentFees!.mockReturnValue(of(mockFeesWithPaidPlayer));
      fixture = TestBed.createComponent(DashboardComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();

      expect(component.playStatus).toBe('enabled');
      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('[data-testid="play-status-enabled"]')).toBeTruthy();
    });

    it('should not show play status card for admin', () => {
      fixture.detectChanges();

      expect(component.playStatus).toBeNull();
      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('[data-testid="play-status-card"]')).toBeNull();
    });

    it('should handle no-fee when user not found in playerFees', async () => {
      const feesWithOtherPlayer: CategoryFee[] = [{
        ...mockFeesWithPaidPlayer[0],
        playerFees: [{ ...mockPlayerFeePaid, userId: 'other-user' }],
      }];
      TestBed.resetTestingModule();
      await createTestBed('player');
      feeServiceMock.getCurrentFees!.mockReturnValue(of(feesWithOtherPlayer));
      fixture = TestBed.createComponent(DashboardComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();

      expect(component.playStatus).toBe('no-fee');
    });

    it('should not break dashboard when fee service fails for player', async () => {
      TestBed.resetTestingModule();
      await createTestBed('player');
      feeServiceMock.getCurrentFees!.mockReturnValue(throwError(() => new Error('Fee error')));
      fixture = TestBed.createComponent(DashboardComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();

      expect(component.playStatus).toBeNull();
      expect(component.error).toBeNull();
    });
  });

  describe('travel fee eligibility', () => {
    it('should show enabled when fee is paid and no travel exists', async () => {
      TestBed.resetTestingModule();
      await createTestBed('player');
      feeServiceMock.getCurrentFees!.mockReturnValue(of(mockFeesWithPaidPlayer));
      fixture = TestBed.createComponent(DashboardComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();

      expect(component.playStatus).toBe('enabled');
      expect(component.matchStatus).toBe('paid');
      expect(component.travelStatus).toBeNull();
    });

    it('should show enabled when both fee and travel are paid', async () => {
      TestBed.resetTestingModule();
      await createTestBed('player');
      feeServiceMock.getCurrentFees!.mockReturnValue(of([...mockFeesWithPaidPlayer, mockTravelPaid]));
      fixture = TestBed.createComponent(DashboardComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();

      expect(component.playStatus).toBe('enabled');
      expect(component.matchStatus).toBe('paid');
      expect(component.travelStatus).toBe('paid');
    });

    it('should show not-enabled when fee is paid but travel is pending', async () => {
      TestBed.resetTestingModule();
      await createTestBed('player');
      feeServiceMock.getCurrentFees!.mockReturnValue(of([...mockFeesWithPaidPlayer, mockTravelPending]));
      fixture = TestBed.createComponent(DashboardComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();

      expect(component.playStatus).toBe('not-enabled');
      expect(component.matchStatus).toBe('paid');
      expect(component.travelStatus).toBe('pending');
    });

    it('should show not-enabled when fee is pending and travel is paid', async () => {
      TestBed.resetTestingModule();
      await createTestBed('player');
      feeServiceMock.getCurrentFees!.mockReturnValue(of([...mockFeesWithPendingPlayer, mockTravelPaid]));
      fixture = TestBed.createComponent(DashboardComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();

      expect(component.playStatus).toBe('not-enabled');
      expect(component.matchStatus).toBe('pending');
      expect(component.travelStatus).toBe('paid');
    });

    it('should show not-enabled when both fee and travel are pending', async () => {
      TestBed.resetTestingModule();
      await createTestBed('player');
      feeServiceMock.getCurrentFees!.mockReturnValue(of([...mockFeesWithPendingPlayer, mockTravelPending]));
      fixture = TestBed.createComponent(DashboardComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();

      expect(component.playStatus).toBe('not-enabled');
      expect(component.matchStatus).toBe('pending');
      expect(component.travelStatus).toBe('pending');
    });
  });

  describe('status pills', () => {
    it('should show match pill when player has match status', async () => {
      TestBed.resetTestingModule();
      await createTestBed('player');
      feeServiceMock.getCurrentFees!.mockReturnValue(of(mockFeesWithPaidPlayer));
      fixture = TestBed.createComponent(DashboardComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const feePill = compiled.querySelector('[data-testid="match-pill"]');
      expect(feePill).toBeTruthy();
      expect(feePill?.textContent?.trim()).toBe('Match: Paid');
    });

    it('should show pending match pill', async () => {
      TestBed.resetTestingModule();
      await createTestBed('player');
      feeServiceMock.getCurrentFees!.mockReturnValue(of(mockFeesWithPendingPlayer));
      fixture = TestBed.createComponent(DashboardComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const feePill = compiled.querySelector('[data-testid="match-pill"]');
      expect(feePill).toBeTruthy();
      expect(feePill?.textContent?.trim()).toBe('Match: Pending');
    });

    it('should show travel pill when travel fee exists', async () => {
      TestBed.resetTestingModule();
      await createTestBed('player');
      feeServiceMock.getCurrentFees!.mockReturnValue(of([...mockFeesWithPaidPlayer, mockTravelPaid]));
      fixture = TestBed.createComponent(DashboardComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const travelPill = compiled.querySelector('[data-testid="travel-pill"]');
      expect(travelPill).toBeTruthy();
      expect(travelPill?.textContent?.trim()).toBe('Travel: Paid');
    });

    it('should show pending travel pill', async () => {
      TestBed.resetTestingModule();
      await createTestBed('player');
      feeServiceMock.getCurrentFees!.mockReturnValue(of([...mockFeesWithPaidPlayer, mockTravelPending]));
      fixture = TestBed.createComponent(DashboardComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const travelPill = compiled.querySelector('[data-testid="travel-pill"]');
      expect(travelPill).toBeTruthy();
      expect(travelPill?.textContent?.trim()).toBe('Travel: Pending');
    });

    it('should not show travel pill when no travel fee exists', async () => {
      TestBed.resetTestingModule();
      await createTestBed('player');
      feeServiceMock.getCurrentFees!.mockReturnValue(of(mockFeesWithPaidPlayer));
      fixture = TestBed.createComponent(DashboardComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('[data-testid="travel-pill"]')).toBeNull();
    });

    it('should not show pills for admin', () => {
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelector('[data-testid="status-pills"]')).toBeNull();
    });
  });
});
