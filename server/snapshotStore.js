import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createClient } from 'redis';
import { logError, logWarn, serializeError } from './logger.js';
import {
    IS_PRODUCTION,
    LOCAL_META_PATH,
    LOCAL_SNAPSHOT_PATH,
    META_KEY,
    REDIS_URL,
    SNAPSHOT_KEY,
    SNAPSHOT_STORE_MODE,
} from './runtimeConfig.js';

function safeParse(value, fallback = null) {
    if (!value) {
        return fallback;
    }

    try {
        return JSON.parse(value);
    } catch (error) {
        logError('snapshot_parse_failed', {
            error: serializeError(error),
        });
        return fallback;
    }
}

async function readJsonFile(filePath) {
    try {
        const value = await readFile(filePath, 'utf8');
        return safeParse(value);
    } catch (error) {
        if (error.code === 'ENOENT') {
            return null;
        }

        throw error;
    }
}

async function writeJsonFile(filePath, value) {
    await mkdir(path.dirname(filePath), { recursive: true });
    const tempPath = `${filePath}.tmp`;
    await writeFile(tempPath, JSON.stringify(value, null, 2), 'utf8');
    await rename(tempPath, filePath);
}

export async function createRedisSnapshotStore({
    url = REDIS_URL,
    snapshotKey = SNAPSHOT_KEY,
    metaKey = META_KEY,
} = {}) {
    const client = createClient({
        url,
        socket: {
            reconnectStrategy: false,
        },
    });
    client.on('error', (error) => {
        logError('redis_client_error', { error: serializeError(error) });
    });

    try {
        await client.connect();
    } catch (error) {
        try {
            client.destroy();
        } catch {
            // The connect attempt can already leave the client closed.
        }
        throw error;
    }

    return {
        kind: 'redis',
        async ping() {
            await client.ping();
            return true;
        },
        async loadSnapshot() {
            const value = await client.get(snapshotKey);
            return safeParse(value);
        },
        async loadMeta() {
            const value = await client.get(metaKey);
            return safeParse(value);
        },
        async save({ snapshot, meta }) {
            await client
                .multi()
                .set(snapshotKey, JSON.stringify(snapshot))
                .set(metaKey, JSON.stringify(meta))
                .exec();

            return { snapshot, meta };
        },
        async close() {
            await client.quit();
        },
    };
}

export function createFileSnapshotStore({
    snapshotPath = LOCAL_SNAPSHOT_PATH,
    metaPath = LOCAL_META_PATH,
} = {}) {
    return {
        kind: 'file',
        async ping() {
            await mkdir(path.dirname(snapshotPath), { recursive: true });
            return true;
        },
        async loadSnapshot() {
            return readJsonFile(snapshotPath);
        },
        async loadMeta() {
            return readJsonFile(metaPath);
        },
        async save({ snapshot, meta }) {
            await Promise.all([
                writeJsonFile(snapshotPath, snapshot),
                writeJsonFile(metaPath, meta),
            ]);

            return { snapshot, meta };
        },
        async close() {
            return true;
        },
    };
}

export function createMemorySnapshotStore(initialState = {}) {
    let snapshot = initialState.snapshot ?? null;
    let meta = initialState.meta ?? null;

    return {
        kind: 'memory',
        async ping() {
            return true;
        },
        async loadSnapshot() {
            return snapshot;
        },
        async loadMeta() {
            return meta;
        },
        async save(nextState) {
            snapshot = nextState.snapshot;
            meta = nextState.meta;
            return nextState;
        },
        async close() {
            return true;
        },
    };
}

export async function createSnapshotStore(options = {}) {
    const {
        mode = SNAPSHOT_STORE_MODE,
        snapshotPath = LOCAL_SNAPSHOT_PATH,
        metaPath = LOCAL_META_PATH,
        ...redisOptions
    } = options;

    if (IS_PRODUCTION && mode !== 'redis') {
        throw new Error('Production runtime requires SNAPSHOT_STORE_MODE=redis');
    }

    if (mode === 'redis') {
        return createRedisSnapshotStore(redisOptions);
    }

    if (mode === 'file') {
        return createFileSnapshotStore({ snapshotPath, metaPath });
    }

    if (mode !== 'auto') {
        throw new Error(`Unsupported snapshot store mode: ${mode}`);
    }

    try {
        return await createRedisSnapshotStore(redisOptions);
    } catch (error) {
        logWarn('snapshot_store_fallback_activated', {
            requestedMode: mode,
            fallbackMode: 'file',
            error: serializeError(error),
        });
        return createFileSnapshotStore({ snapshotPath, metaPath });
    }
}
