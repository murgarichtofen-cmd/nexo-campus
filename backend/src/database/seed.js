import { calendarDate, insertRow, transaction } from './database.js';

// El calendario inicial se ancla a la fecha de instalación en Lima.
const sampleEvents = [
  {
    title: 'Foro de Innovación 2026',
    category: 'Conferencia',
    description: 'Un encuentro para explorar la innovación aplicada, el impacto de las tecnologías emergentes y las oportunidades que conectan la investigación universitaria con la práctica profesional.',
    organizer: 'Escuela de Ingeniería',
    offset: 3,
    time: '09:00',
    location: 'Auditorio principal',
    modality: 'Presencial',
    capacity: 120,
    image: 'innovation',
  },
  {
    title: 'Taller de diseño de interfaces',
    category: 'Taller',
    description: 'Una sesión práctica para formular hipótesis, construir un prototipo navegable y evaluar la accesibilidad de una interfaz mediante ejercicios en equipo.',
    organizer: 'Semillero de Diseño Digital',
    offset: 6,
    time: '15:30',
    location: 'Laboratorio de cómputo 2',
    modality: 'Presencial',
    capacity: 35,
    image: 'workshop',
  },
  {
    title: 'Seminario de ciencia de datos',
    category: 'Seminario',
    description: 'Investigadores invitados presentan proyectos de análisis de datos y muestran cómo comunicar hallazgos reproducibles a una audiencia interdisciplinaria.',
    organizer: 'Coordinación de Investigación',
    offset: 9,
    time: '18:00',
    location: 'Sala virtual de investigación',
    modality: 'Virtual',
    capacity: 80,
    image: 'science',
  },
  {
    title: 'Comunicación científica aplicada',
    category: 'Seminario',
    description: 'Estrategias para organizar argumentos, preparar pósteres de investigación y presentar resultados en contextos universitarios.',
    organizer: 'Programa de Estudios Generales',
    offset: 12,
    time: '11:00',
    location: 'Sala A-203',
    modality: 'Híbrida',
    capacity: 65,
    image: 'seminar',
  },
  {
    title: 'Feria de proyectos estudiantiles',
    category: 'Feria',
    description: 'Presentación comentada de prototipos y proyectos integradores desarrollados durante el ciclo académico.',
    organizer: 'Dirección Académica',
    offset: 17,
    time: '10:00',
    location: 'Patio central',
    modality: 'Presencial',
    capacity: 150,
    image: 'innovation',
  },
  {
    title: 'Introducción a la robótica móvil',
    category: 'Taller',
    description: 'Diseño y experimentación con sensores y estrategias de navegación para vehículos educativos de pequeña escala.',
    organizer: 'Club de Robótica',
    offset: 21,
    time: '16:30',
    location: 'Laboratorio de electrónica',
    modality: 'Presencial',
    capacity: 28,
    image: 'workshop',
  },
  {
    title: 'Investigación con laboratorios abiertos',
    category: 'Conferencia',
    description: 'Experiencias de colaboración entre unidades de investigación y estudiantes en proyectos de distintas especialidades.',
    organizer: 'Coordinación de Investigación',
    offset: 25,
    time: '17:00',
    location: 'Auditorio de innovación',
    modality: 'Híbrida',
    capacity: 90,
    image: 'science',
  },
  {
    title: 'Congreso de aprendizaje digital',
    category: 'Congreso',
    description: 'Ponencias sobre evaluación formativa, inclusión y metodologías activas en entornos digitales universitarios.',
    organizer: 'Facultad de Humanidades',
    offset: -12,
    time: '09:30',
    location: 'Auditorio principal',
    modality: 'Híbrida',
    capacity: 115,
    image: 'seminar',
    status: 'Finalizado',
  },
  {
    title: 'Visualización de información',
    category: 'Taller',
    description: 'Ejercicios de selección de gráficos y diseño de visualizaciones para conjuntos de datos académicos abiertos.',
    organizer: 'Grupo de Ciencia de Datos',
    offset: -8,
    time: '14:00',
    location: 'Laboratorio de cómputo 1',
    modality: 'Presencial',
    capacity: 30,
    image: 'workshop',
    status: 'Finalizado',
  },
  {
    title: 'Ética en la innovación tecnológica',
    category: 'Conferencia',
    description: 'Diálogo sobre implicaciones sociales, calidad de la evidencia y responsabilidad al adoptar nuevas tecnologías.',
    organizer: 'Programa de Estudios Generales',
    offset: -4,
    time: '16:00',
    location: 'Sala de conferencias B',
    modality: 'Virtual',
    capacity: 75,
    image: 'innovation',
    status: 'Finalizado',
  },
];

const firstNames = ['Abril', 'Ariana', 'Bruno', 'Daniela', 'Emilio', 'Lucía', 'Mateo', 'Noelia', 'Rafael', 'Valeria'];
const lastNames = ['Durán Prado', 'Ferreyra Luna', 'Palomino Rojas', 'Vidal Soto'];
const faculties = ['Ingeniería', 'Ciencias Empresariales', 'Humanidades', 'Ciencias de la Salud'];

export function seedDemo(db) {
  return transaction(db, () => {
    if (db.prepare("SELECT 1 FROM metadata WHERE key = 'demo-seed-v1'").get()) return false;

    const events = sampleEvents.map(({ offset, image, status = 'Programado', ...fields }) => insertRow(db, 'events', {
      ...fields,
      date: calendarDate(new Date(Date.now() + offset * 86400000)),
      image: `/images/${image}.webp`,
      status,
    }));

    // Los nombres son ficticios y el dominio example.test está reservado para ejemplos.
    const participants = Array.from({ length: 24 }, (_, index) => {
      const ordinal = String(index + 1).padStart(3, '0');
      return insertRow(db, 'participants', {
        university_code: `DEMO-${ordinal}`,
        first_name: firstNames[index % firstNames.length],
        last_name: lastNames[Math.floor(index / firstNames.length)],
        email: `participante${ordinal}@example.test`,
        participant_type: index % 6 === 0 ? 'Docente' : 'Estudiante',
        faculty: faculties[index % faculties.length],
        status: index === 23 ? 'Inactivo' : 'Activo',
      });
    });

    events.forEach((eventId, index) => {
      const sampleCount = [14, 9, 6, 3, 4, 2, 0, 7, 5, 4][index];
      for (let seat = 0; seat < sampleCount; seat += 1) {
        const participantId = participants[(index * 3 + seat) % (participants.length - 1)];
        insertRow(db, 'registrations', { event_id: eventId, participant_id: participantId });
      }
    });
    db.prepare("INSERT INTO metadata (key, value) VALUES ('demo-seed-v1', '1')").run();
    return true;
  });
}
