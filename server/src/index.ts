import { config } from './config.js';
import { createApp } from './app.js';

createApp().listen(config.port, '0.0.0.0', () => {
  console.log(`SafeVoice API listening on http://0.0.0.0:${config.port}`);
});
