function emit(level, event, fields = {}) {
    const payload = {
        ts: new Date().toISOString(),
        level,
        event,
        ...fields,
    };

    const line = JSON.stringify(payload);
    if (level === 'error' || level === 'warn') {
        console.error(line);
        return;
    }

    console.log(line);
}

export function serializeError(error) {
    if (!(error instanceof Error)) {
        return { message: String(error) };
    }

    return {
        message: error.message,
        stack: error.stack,
    };
}

export function logInfo(event, fields) {
    emit('info', event, fields);
}

export function logWarn(event, fields) {
    emit('warn', event, fields);
}

export function logError(event, fields) {
    emit('error', event, fields);
}
