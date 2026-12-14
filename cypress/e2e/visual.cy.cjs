const views = [
  ['/', '01-panel'],
  ['/eventos', '02-explorador'],
  ['/gestion/eventos', '04-gestion-eventos'],
  ['/participantes', '08-participantes'],
  ['/inscripciones', '09-inscripciones'],
  ['/calendario', '10-calendario'],
  ['/pagina-inexistente', '11-error-404'],
];

const widths = [360, 390, 768, 1024, 1280, 1440, 1920];
const captureWidths = new Set([390, 1440]);

function assertLayout(width, path) {
  if (path === '/pagina-inexistente') cy.contains('main', 'Página no encontrada').should('be.visible');
  else cy.get('main h1').should('be.visible');
  cy.get('main .loading-state, main .skeleton-block').should('not.exist');
  cy.document().then((document) => document.fonts.ready);
  cy.document().its('documentElement.scrollWidth').should('be.lte', width);
}

describe('Inspección visual y de resoluciones', () => {
  let demoEventId;

  before(() => {
    cy.request(`${Cypress.env('apiUrl')}/events`).then(({ body }) => {
      const event = body.data.find(({ title }) => title === 'Foro de Innovación 2026');
      expect(event, 'evento demostrativo para la captura').to.exist;
      demoEventId = event.id;
    });
  });

  for (const width of widths) {
    it(`mantiene las páginas dentro de ${width} px`, () => {
      cy.viewport(width, width < 768 ? 844 : 960);
      const checks = [...views.slice(0, 2), [`/eventos/${demoEventId}`, '03-detalle'], ...views.slice(2)];
      for (const [path, evidenceName] of checks) {
        cy.visit(path);
        assertLayout(width, path);
        if (path === '/' || captureWidths.has(width)) cy.screenshot(`${evidenceName}-${width}`, { capture: 'viewport' });
      }
    });
  }

  it('captura el formulario de alta, la búsqueda y la edición', () => {
    cy.visit('/gestion/eventos');
    cy.contains('button', 'Nuevo evento').click();
    cy.get('dialog[open] input[name="title"]').should('be.visible');
    cy.screenshot('05-crear-evento-1440', { capture: 'viewport' });
    cy.get('dialog[open] button[aria-label="Cerrar"]').click();
    cy.get('main input[type="search"]').first().type('Foro de Innovación');
    cy.get('main tbody tr').should('have.length', 1);
    cy.contains('tbody tr', 'Foro de Innovación 2026').should('be.visible');
    cy.screenshot('06-busqueda-eventos-1440', { capture: 'viewport' });
    cy.get('button[aria-label="Editar Foro de Innovación 2026"]').click();
    cy.get('dialog[open] input[name="title"]').should('have.value', 'Foro de Innovación 2026');
    cy.screenshot('07-editar-evento-1440', { capture: 'viewport' });
  });
});
