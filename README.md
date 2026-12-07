## Entorno de producción

| Servicio | URL |
|---|---|
| Frontend — Netlify | https://app-delivery-frontend.netlify.app/login |
| Backend — Render | https://pedidos-delivery-backend.onrender.com/health |
| Documentación Swagger | https://pedidos-delivery-backend.onrender.com/api/docs |

## Pruebas automatizadas

El frontend utiliza Vitest y jsdom para ejecutar pruebas automatizadas de validación de datos.

- Ejecutar pruebas: `npm test`
- Generar cobertura: `npm run test:coverage`

## Integración y despliegue continuo

El pipeline de GitHub Actions contempla análisis estático, validación de tipos, pruebas automatizadas, cobertura de código, auditoría de dependencias y compilación.

El despliegue en Netlify está condicionado a las validaciones exitosas y a la configuración autorizada del entorno de producción.

## Seguridad e integridad de datos

Se eliminaron los mecanismos de simulación de usuarios ante errores de comunicación con la API. La gestión de usuarios utiliza exclusivamente información proporcionada por el backend.
## Usage

```bash
$ npm install # or pnpm install or yarn install
```

### Learn more on the [Solid Website](https://solidjs.com) and come chat with us on our [Discord](https://discord.com/invite/solidjs)

## Available Scripts

In the project directory, you can run:

### `npm run dev`

Runs the app in the development mode.<br>
Open [http://localhost:5173](http://localhost:5173) to view it in the browser.

### `npm run build`

Builds the app for production to the `dist` folder.<br>
It correctly bundles Solid in production mode and optimizes the build for the best performance.

The build is minified and the filenames include the hashes.<br>
Your app is ready to be deployed!

## Deployment

Learn more about deploying your application with the [documentations](https://vite.dev/guide/static-deploy.html)
