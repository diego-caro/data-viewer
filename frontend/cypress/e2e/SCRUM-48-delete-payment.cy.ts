const mockCategories = [
  { id: 'cat-1', name: 'Sub 14' },
  { id: 'cat-2', name: 'Sub 16' },
];

const mockDivisions = [{ id: 206752, name: 'Mixto Sub 14 A' }];

const mockMatchFee = {
  id: 'fee-1', categoryId: 'cat-1', categoryName: 'Sub 14',
  totalAmount: 3000, availablePlayers: 10, perPlayerAmount: 300,
  periodStartDate: '2026-06-22', createdBy: 'admin-1', createdAt: '2026-06-22T00:00:00Z',
  type: 'match',
  playerFees: [
    { id: 'pf-1', feeId: 'fee-1', userId: 'u1', playerName: 'Alvarez, Mateo', status: 'paid', paidAt: '2026-06-23T10:00:00Z' },
    { id: 'pf-2', feeId: 'fee-1', userId: 'u2', playerName: 'Bravo, Valentina', status: 'pending', paidAt: null },
  ],
  paidCount: 1, unpaidCount: 1,
};

const mockOtherFee = {
  id: 'fee-2', categoryId: 'cat-2', categoryName: 'Sub 16',
  totalAmount: 4000, availablePlayers: 8, perPlayerAmount: 500,
  periodStartDate: '2026-06-22', createdBy: 'admin-1', createdAt: '2026-06-22T00:00:00Z',
  type: 'match', playerFees: [], paidCount: 0, unpaidCount: 0,
};

describe('SCRUM-48: Admin deletes a payment', () => {
  beforeEach(() => {
    localStorage.clear();
    cy.loginAsAdmin();
    cy.intercept('GET', '**/api/categories', { statusCode: 200, body: { data: mockCategories } });
    cy.intercept('GET', '**/api/fixture/divisions', { statusCode: 200, body: { data: mockDivisions } });
    cy.intercept('GET', '**/api/fixture/matches*', { statusCode: 200, body: { data: [] } });
    cy.intercept('GET', '**/api/payments', { statusCode: 200, body: { data: [mockMatchFee, mockOtherFee] } }).as('getPayments');
    cy.visit('/admin/payments');
    cy.wait('@getPayments');
  });

  it('should show a delete button on every fee card', () => {
    cy.get('[data-testid="delete-fee-button"]').should('have.length', 2);
  });

  it('should open the confirmation modal when delete is clicked', () => {
    cy.get('[data-testid="delete-fee-button"]').first().click();

    cy.get('[data-testid="confirm-delete-modal"]').should('be.visible');
    cy.get('[data-testid="confirm-delete-modal"]').should('contain.text', 'Delete Payment');
    cy.get('[data-testid="confirm-delete-modal"]').should('contain.text', 'Are you sure you want to delete this payment?');
  });

  it('should close the modal without deleting when cancel is clicked', () => {
    cy.intercept('DELETE', '**/api/payments', cy.spy().as('deleteCall'));

    cy.get('[data-testid="delete-fee-button"]').first().click();
    cy.get('[data-testid="cancel-delete-button"]').click();

    cy.get('[data-testid="confirm-delete-modal"]').should('not.exist');
    cy.get('[data-testid="fee-card"]').should('have.length', 2);
    cy.get('@deleteCall').should('not.have.been.called');
  });

  it('should delete the payment and its player fees on confirm', () => {
    cy.intercept('DELETE', '**/api/payments', { statusCode: 200, body: { message: 'Payment deleted' } }).as('deletePayment');

    cy.get('[data-testid="delete-fee-button"]').first().click();

    // after deletion the list reloads without the deleted fee
    cy.intercept('GET', '**/api/payments', { statusCode: 200, body: { data: [mockOtherFee] } }).as('reloadPayments');
    cy.get('[data-testid="confirm-delete-button"]').click();

    cy.wait('@deletePayment').its('request.body').should('deep.equal', {
      paymentId: 'fee-1',
      type: 'match',
    });
    cy.wait('@reloadPayments');

    cy.get('[data-testid="confirm-delete-modal"]').should('not.exist');
    cy.get('[data-testid="fee-card"]').should('have.length', 1);
    cy.get('[data-testid="fee-category-name"]').should('contain.text', 'Sub 16');
  });

  it('should show an error and keep the fee listed when the delete request fails', () => {
    cy.intercept('DELETE', '**/api/payments', {
      statusCode: 500,
      body: { error: 'Failed to delete payment' },
    }).as('deletePayment');

    cy.get('[data-testid="delete-fee-button"]').first().click();
    cy.get('[data-testid="confirm-delete-button"]').click();
    cy.wait('@deletePayment');

    cy.get('[data-testid="confirm-delete-modal"]').should('not.exist');
    cy.get('[data-testid="delete-error"]').should('contain.text', 'Failed to delete the payment');
    cy.get('[data-testid="fee-card"]').should('have.length', 2);
    cy.get('[data-testid="fee-category-name"]').first().should('contain.text', 'Sub 14');
  });
});
