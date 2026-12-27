import { app } from './app.js';
import { config } from './config.js';

const server = app.listen(config.port, (error) => {
  if (error) {
    console.error(
      error.code === 'EADDRINUSE'
        ? `Port ${config.port} is already in use. Close the other terminal that is running this website.`
        : error.message,
    );
    process.exit(1);
  }
  console.log(`Backend running on http://localhost:${config.port}`);
  console.log(`Saving the shop in ${config.dataDir}`);
});

for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(() => process.exit(0)));
