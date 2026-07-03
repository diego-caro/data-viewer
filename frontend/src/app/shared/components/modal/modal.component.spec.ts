import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslateService } from '@ngx-translate/core';
import { ModalComponent } from './modal.component';
import { provideTranslateTesting, setupTestTranslations } from '../../../testing/translate-testing';

describe('ModalComponent', () => {
  let component: ModalComponent;
  let fixture: ComponentFixture<ModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ModalComponent],
      providers: [...provideTranslateTesting()],
    }).compileComponents();

    setupTestTranslations(TestBed.inject(TranslateService));
    fixture = TestBed.createComponent(ModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render title, description, and confirm button text from inputs', () => {
    component.title = 'ADMIN_PAYMENTS.DELETE_TITLE';
    component.description = 'ADMIN_PAYMENTS.DELETE_CONFIRM';
    component.buttonText = 'ADMIN_PAYMENTS.DELETE';
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h3')?.textContent).toContain('Delete Payment');
    expect(compiled.querySelector('p')?.textContent).toContain('Are you sure you want to delete this payment?');
    expect(compiled.querySelector('[data-testid="confirm-delete-button"]')?.textContent).toContain('Delete');
  });

  it('should render already-translated text unchanged', () => {
    component.title = 'Plain title';
    component.description = 'Plain description';
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h3')?.textContent).toContain('Plain title');
    expect(compiled.querySelector('p')?.textContent).toContain('Plain description');
  });

  it('should emit confirmed when the confirm button is clicked', () => {
    const confirmedSpy = jest.fn();
    component.confirmed.subscribe(confirmedSpy);

    const confirmBtn = fixture.nativeElement.querySelector('[data-testid="confirm-delete-button"]') as HTMLButtonElement;
    confirmBtn.click();

    expect(confirmedSpy).toHaveBeenCalledTimes(1);
  });

  it('should emit cancelled when the cancel button is clicked', () => {
    const cancelledSpy = jest.fn();
    component.cancelled.subscribe(cancelledSpy);

    const cancelBtn = fixture.nativeElement.querySelector('[data-testid="cancel-delete-button"]') as HTMLButtonElement;
    cancelBtn.click();

    expect(cancelledSpy).toHaveBeenCalledTimes(1);
  });

  it('should hide the confirm button when showConfirm is false', () => {
    component.showConfirm = false;
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[data-testid="confirm-delete-button"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('[data-testid="cancel-delete-button"]')).not.toBeNull();
  });
});
