# NEXO Campus

Sistema local de gestión de eventos académicos. Producto Académico N.º 04 de Desarrollo de Aplicaciones Web, Universidad Continental. Proyecto académico independiente con registros y escenas ilustrativas de demostración.

## Inicio en Windows 11

Requisitos: Node.js 24.2 o superior y npm. La primera instalación requiere acceso al registro público de npm y a la distribución de Cypress.

1. Ejecutar `01_Instalar_Dependencias.bat`.
2. Ejecutar `02_Iniciar_Plataforma.bat` y abrir <http://127.0.0.1:5173>.
3. Ejecutar `05_Detener_Plataforma.bat` para cerrar solo esta instancia.

| Operación | Desde la raíz |
| --- | --- |
| Dependencias | `npm.cmd ci` y `npm.cmd exec -- cypress install` |
| Desarrollo | `npm.cmd run dev` |
| Verificar código | `npm.cmd run lint` |
| Jest y Supertest | `npm.cmd test` |
| Cobertura | `npm.cmd run test:coverage` |
| Cypress con API y base propias | `npm.cmd run test:e2e` |
| Generar frontend | `npm.cmd run build` |
| Detener la instancia de desarrollo | `node scripts/run-platform.mjs --stop` |

Los lanzadores 03 y 04 ejecutan las pruebas y generan el build. El chequeo de salud está disponible en <http://127.0.0.1:3001/api/health>. Para cambiar los puertos, copiar `.env.example` a `.env` y ajustar `WEB_PORT`, `API_PORT` y `CORS_ORIGIN`. Si ambos servicios funcionan desde Express tras compilar, usar `npm.cmd start` y abrir el puerto de la API.

## Uso

- **Resumen** consulta indicadores, próximos eventos y movimientos.
- **Explorar eventos** permite buscar por título, descripción, organizador o ubicación. Se puede filtrar, ordenar, cambiar la vista y abrir el detalle.
- **Gestión de eventos** permite registrar, consultar, editar y eliminar registros elegibles.
- **Participantes** mantiene el registro de estudiantes y docentes.
- **Inscripciones** permite seleccionar un evento y participante, consultar inscritos, registrar y cancelar.
- **Calendario** muestra actividades por mes y fecha.

La aplicación guarda los registros en `backend/data/nexocampus.sqlite`. Usa una copia del archivo con la aplicación detenida para respaldo local. `node backend/src/database/initialize.js` inicializa el esquema, y el mismo comando con `--seed` carga la demostración de forma idempotente. Para comenzar con una base nueva sin demostración, establecer `DEMO_DATA=0` y apuntar `DB_PATH` a un archivo nuevo.

## Organización

- `frontend/src` contiene rutas, vistas, componentes, hojas de estilo, hooks y servicios Axios.
- `backend/src` contiene rutas Express, validación, servicios y el esquema SQLite.
- `backend/tests`, `frontend/src/tests` y `cypress/e2e` contienen las pruebas.
- `docs/` incluye arquitectura, wireframes, fuentes gráficas y verificación.

El entorno local no incorpora cuentas de acceso, autorización por rol ni operación multiuniversidad. Usa los datos ficticios incluidos. SQLite conserva el historial al cancelar inscripciones y devuelve un conflicto al intentar eliminar eventos o participantes con historial. Los servicios devuelven `{ data }` en consultas y mutaciones con cuerpo, y `{ message, errors? }` en errores. El servidor verifica duplicados, disponibilidad, estado y ambos identificadores dentro de una transacción.

## Referencias

Consulta [Referencias técnicas](docs/referencias/fuentes.md) y [Registro de imágenes](docs/referencias/imagenes.md).

