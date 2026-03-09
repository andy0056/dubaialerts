import { startApiServer } from './api.js';
import { logError, serializeError } from './logger.js';

startApiServer().catch((error) => {
    logError('api_server_start_failed', { error: serializeError(error) });
    process.exit(1);
});
