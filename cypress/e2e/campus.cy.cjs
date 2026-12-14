const urls = { events: '/gestion/eventos', catalog: '/eventos', people: '/participantes', registrations: '/inscripciones' };

let sequence = 0;

function uniqueLabel() {
  sequence += 1;
  return `${Date.now()}-${sequence}`;
}

function eventData(overrides = {}) {
  return {
    title: `Laboratorio de accesibilidad ${uniqueLabel()}`,
    description: 'Práctica académica guiada de diseño de interfaces inclusivas.',
    organizer: 'Comité de Tecnología Educativa',
    category: 'Taller',
    date: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
    time: '10:30',
    location: 'Laboratorio A-303',
    modality: 'Presencial',
    capacity: 4,
    image: '/images/workshop.webp',
    status: 'Programado',
    ...overrides,
  };
}

function participantData(overrides = {}) {
  const suffix = uniqueLabel();
  return {
    university_code: `PA${suffix.replace('-', '')}`,
    first_name: 'Lucía',
    last_name: `Pruebas ${sequence}`,
    email: `lucia.${suffix}@example.test`,
    participant_type: 'Estudiante',
    faculty: 'Ingeniería de Sistemas',
    status: 'Activo',
    ...overrides,
  };
}

function createFixture(resource, data) {
  return cy.request('POST', `${Cypress.env('apiUrl')}/${resource}`, data).then(({ body, status }) => {
    expect(status).to.equal(201);
    return body.data;
  });
}

function button(label) {
  return cy.contains('button', label);
}

function formField(label) {
  return cy.contains('dialog[open] label', new RegExp(`^${label}$`)).invoke('attr', 'for')
    .then((id) => cy.get(`dialog[open] #${CSS.escape(id)}`));
}

function enterEvent(data) {
  formField('Nombre del evento').type(data.title);
  formField('Categoría').select(data.category);
  formField('Descripción').type(data.description);
  formField('Organizador').type(data.organizer);
  formField('Fecha').type(data.date);
  formField('Hora').type(data.time);
  formField('Ubicación').type(data.location);
  formField('Modalidad').select(data.modality);
  formField('Capacidad máxima').clear().type(String(data.capacity));
  formField('Imagen').type(data.image);
  formField('Estado').select(data.status);
}

function fillSearch(label, query) {
  const inputSelector = `input[aria-label="${label}"], label:contains("${label}") input[type="search"]`;
  cy.get(inputSelector).filter(':visible').first().clear().type(query);
}

function openEventRow(event, action) {
  fillSearch('Buscar eventos', event.title);
  cy.get(`button[aria-label="${action} ${event.title}"]`).click();
}

function enroll(event, person) {
  button('Nueva inscripción').click();
  formField('Evento').select(String(event.id));
  formField('Participante').select(String(person.id));
  button('Registrar inscripción').click();
}

function prepareRegistration(capacity = 4) {
  createFixture('events', eventData({ capacity })).as('event');
  createFixture('participants', participantData()).as('person');
}

describe('NEXO Campus en el navegador', () => {
  it('01. Crea un evento desde la administración y lo encuentra en el catálogo', () => {
    const data = eventData();
    cy.intercept('POST', '**/api/events').as('createEvent');
    cy.visit(urls.events);
    button('Nuevo evento').click();
    enterEvent(data);
    button('Guardar evento').click();
    cy.wait('@createEvent').its('response.statusCode').should('eq', 201);
    cy.contains('Evento registrado.').should('be.visible');
    cy.visit(urls.catalog);
    fillSearch('Buscar eventos', data.title);
    cy.contains(data.title).should('be.visible');
  });

  it('02. Busca un evento por su nombre y descarta los demás resultados', () => {
    createFixture('events', eventData()).then((match) => {
      createFixture('events', eventData({ title: `Semillero de robótica ${uniqueLabel()}` })).then((excluded) => {
        cy.visit(urls.catalog);
        fillSearch('Buscar eventos', match.title);
        cy.contains(match.title).should('be.visible');
        cy.contains(excluded.title).should('not.exist');
      });
    });
  });

  it('03. Guarda una edición de evento y la verifica en el catálogo', () => {
    createFixture('events', eventData()).then((event) => {
      const updatedTitle = `Auditoría inclusiva ${uniqueLabel()}`;
      cy.intercept('PUT', `**/api/events/${event.id}`).as('updateEvent');
      cy.visit(urls.events);
      openEventRow(event, 'Editar');
      formField('Nombre del evento').clear().type(updatedTitle);
      button('Guardar cambios').click();
      cy.wait('@updateEvent').its('response.statusCode').should('eq', 200);
      cy.contains('Evento actualizado.').should('be.visible');
      cy.visit(urls.catalog);
      fillSearch('Buscar eventos', updatedTitle);
      cy.contains(updatedTitle).should('be.visible');
    });
  });

  it('04. Elimina un evento solo después de confirmar', () => {
    createFixture('events', eventData()).then((event) => {
      cy.intercept('DELETE', `**/api/events/${event.id}`).as('deleteEvent');
      cy.visit(urls.events);
      openEventRow(event, 'Eliminar');
      cy.get('[role="dialog"], dialog[open]').should('be.visible').contains(event.title);
      cy.request(`${Cypress.env('apiUrl')}/events/${event.id}`).its('status').should('eq', 200);
      button('Eliminar evento').click();
      cy.wait('@deleteEvent').its('response.statusCode').should('eq', 204);
      cy.contains('Evento eliminado.').should('be.visible');
      cy.get('main').should('not.contain.text', event.title);
    });
  });

  it('05. Registra un participante en el formulario', () => {
    const person = participantData();
    cy.intercept('POST', '**/api/participants').as('createParticipant');
    cy.visit(urls.people);
    button('Nuevo participante').click();
    formField('Código universitario').type(person.university_code);
    formField('Nombres').type(person.first_name);
    formField('Apellidos').type(person.last_name);
    formField('Correo electrónico').type(person.email);
    formField('Facultad o carrera').type(person.faculty);
    button('Guardar participante').click();
    cy.wait('@createParticipant').its('response.statusCode').should('eq', 201);
    cy.contains('Participante registrado.').should('be.visible');
    fillSearch('Buscar participantes', person.university_code);
    cy.contains(person.email).should('be.visible');
  });

  it('06. Inscribe al participante mediante la interfaz', () => {
    prepareRegistration();
    cy.intercept('POST', '**/api/registrations').as('enroll');
    cy.visit(urls.registrations);
    cy.get('@event').then((event) => cy.get('@person').then((person) => enroll(event, person)));
    cy.wait('@enroll').its('response.statusCode').should('eq', 201);
    cy.contains('Inscripción registrada.').should('be.visible');
  });

  it('07. Consulta los participantes inscritos desde el detalle del evento', () => {
    prepareRegistration();
    cy.get('@event').then((event) => cy.get('@person').then((person) => {
      createFixture('registrations', { event_id: event.id, participant_id: person.id });
      cy.visit(`/eventos/${event.id}`);
      cy.contains('Participantes inscritos').should('be.visible');
      cy.contains(`${person.first_name} ${person.last_name}`).should('be.visible');
    }));
  });

  it('08. Avisa el conflicto cuando el mismo participante ya está inscrito', () => {
    prepareRegistration();
    cy.intercept('POST', '**/api/registrations').as('enroll');
    cy.get('@event').then((event) => cy.get('@person').then((person) => {
      createFixture('registrations', { event_id: event.id, participant_id: person.id });
      cy.visit(urls.registrations);
      enroll(event, person);
    }));
    cy.wait('@enroll').its('response.statusCode').should('eq', 409);
    cy.contains(/ya (está |se encuentra )?inscrit|inscripción activa/i).should('be.visible');
  });

  it('09. Impide superar la capacidad máxima de un evento', () => {
    prepareRegistration(1);
    createFixture('participants', participantData({ first_name: 'Omar' })).as('secondPerson');
    cy.get('@event').then((event) => cy.get('@person').then((person) => {
      createFixture('registrations', { event_id: event.id, participant_id: person.id });
      cy.visit(`/inscripciones?event_id=${event.id}&nuevo=1`);
      cy.get('@secondPerson').then((secondPerson) => {
        formField('Participante').select(String(secondPerson.id));
        cy.intercept('POST', '**/api/registrations').as('enroll');
        button('Registrar inscripción').click();
        cy.wait('@enroll').its('response.statusCode').should('eq', 409);
        cy.contains('dialog[open] [role="alert"]', /no tiene cupos disponibles/i).should('be.visible');
        cy.request(`${Cypress.env('apiUrl')}/events/${event.id}`).its('body.data.available_slots').should('eq', 0);
      });
    }));
  });

  it('10. Cancela una inscripción y comprueba que se recuperó el cupo', () => {
    prepareRegistration(1);
    cy.get('@event').then((event) => cy.get('@person').then((person) => {
      createFixture('registrations', { event_id: event.id, participant_id: person.id }).then((registration) => {
        cy.intercept('DELETE', `**/api/registrations/${registration.id}`).as('cancel');
        cy.visit(`${urls.registrations}?event_id=${event.id}`);
        fillSearch('Buscar inscritos', person.university_code);
        cy.get(`button[aria-label="Cancelar inscripción de ${person.first_name} ${person.last_name}"]`).click();
        cy.get('[role="dialog"], dialog[open]').contains('button', 'Cancelar inscripción').click();
        cy.wait('@cancel').its('response.statusCode').should('eq', 200);
        cy.contains('Inscripción cancelada.').should('be.visible');
        cy.request(`${Cypress.env('apiUrl')}/events/${event.id}`).its('body.data.available_slots').should('eq', 1);
      });
    }));
  });

  it('11. Navega y busca eventos en una pantalla móvil de 390 px', () => {
    cy.viewport(390, 844);
    cy.visit('/');
    cy.get('button[aria-label="Abrir menú"]').click();
    cy.get('nav a[href="/eventos"]').filter(':visible').first().click();
    cy.location('pathname').should('eq', '/eventos');
    fillSearch('Buscar eventos', 'Foro de Innovación');
    cy.contains('Foro de Innovación 2026').should('be.visible');
    cy.document().its('documentElement.scrollWidth').should('be.lte', 390);
  });

  it('12. Mantiene el formulario abierto y explica datos inválidos', () => {
    cy.visit(urls.events);
    button('Nuevo evento').click();
    button('Guardar evento').click();
    cy.get('[role="dialog"], dialog[open]').should('be.visible');
    cy.contains('dialog[open] .mg-field-error', /completa el campo nombre del evento/i).should('be.visible');
  });
});
