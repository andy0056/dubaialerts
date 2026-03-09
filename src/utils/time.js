export function formatClockTime(isoString, locale = 'en-US') {
    if (!isoString) {
        return locale.startsWith('ar') ? 'الآن' : 'Just now';
    }

    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) {
        return locale.startsWith('ar') ? 'الآن' : 'Just now';
    }

    return date.toLocaleTimeString(locale, {
        hour: '2-digit',
        minute: '2-digit',
    });
}

export function formatRelativeTime(isoString, locale = 'en-US') {
    if (!isoString) {
        return locale.startsWith('ar') ? 'غير معروف' : 'Unknown';
    }

    const timestamp = Date.parse(isoString);
    if (Number.isNaN(timestamp)) {
        return locale.startsWith('ar') ? 'غير معروف' : 'Unknown';
    }

    const diffMs = timestamp - Date.now();
    const diffMinutes = Math.round(diffMs / 60000);
    const formatter = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });

    if (Math.abs(diffMinutes) < 60) {
        return formatter.format(diffMinutes, 'minute');
    }

    const diffHours = Math.round(diffMinutes / 60);
    if (Math.abs(diffHours) < 24) {
        return formatter.format(diffHours, 'hour');
    }

    const diffDays = Math.round(diffHours / 24);
    return formatter.format(diffDays, 'day');
}
