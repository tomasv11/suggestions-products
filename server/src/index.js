import cors from 'cors';
import express from 'express';
import { config } from './config.js';
import { errorHandler, router } from './routes.js';

const app = express();
app.use(cors());
app.use(express.json());
app.use(router);
app.use(errorHandler);

app.listen(config.port, () => {
  console.log(`FBT POC server listening on http://localhost:${config.port}`);
  console.log(`Algolia index: ${config.algolia.index} · default store: ${config.defaultStoreId}`);
});
