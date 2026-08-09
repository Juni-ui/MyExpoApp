import { createApp } from './app.js';
import { config } from './config.js';
import { getDb } from './db/index.js';

getDb(); // ensure schema is applied on boot

const app = createApp();

app.listen(config.port, () => {
  console.log(`MyExpoApp backend listening on http://localhost:${config.port}`);
  console.log(`API docs: http://localhost:${config.port}/docs`);
});
