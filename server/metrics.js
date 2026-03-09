function escapeLabelValue(value) {
    return String(value)
        .replace(/\\/g, '\\\\')
        .replace(/\n/g, '\\n')
        .replace(/"/g, '\\"');
}

function formatLabels(labels = {}) {
    const entries = Object.entries(labels);
    if (entries.length === 0) {
        return '';
    }

    return `{${entries.map(([key, value]) => `${key}="${escapeLabelValue(value)}"`).join(',')}}`;
}

function createMetricStore() {
    return new Map();
}

export function createApiMetrics() {
    const requestTotals = createMetricStore();
    const requestErrors = createMetricStore();
    const requestDurationSums = createMetricStore();
    const requestDurationCounts = createMetricStore();

    return {
        recordRequest(method, path, statusCode, durationMs) {
            const labels = {
                method,
                path,
                status: String(statusCode),
            };
            const key = JSON.stringify(labels);
            requestTotals.set(key, {
                labels,
                value: (requestTotals.get(key)?.value || 0) + 1,
            });

            requestDurationSums.set(key, {
                labels,
                value: (requestDurationSums.get(key)?.value || 0) + durationMs,
            });

            requestDurationCounts.set(key, {
                labels,
                value: (requestDurationCounts.get(key)?.value || 0) + 1,
            });

            if (statusCode >= 400) {
                requestErrors.set(key, {
                    labels,
                    value: (requestErrors.get(key)?.value || 0) + 1,
                });
            }
        },

        renderPrometheus({ snapshot, meta, readiness }) {
            const lines = [
                '# HELP console_api_requests_total Total API requests',
                '# TYPE console_api_requests_total counter',
            ];

            requestTotals.forEach((metric) => {
                lines.push(`console_api_requests_total${formatLabels(metric.labels)} ${metric.value}`);
            });

            lines.push('# HELP console_api_request_errors_total API request errors');
            lines.push('# TYPE console_api_request_errors_total counter');
            requestErrors.forEach((metric) => {
                lines.push(`console_api_request_errors_total${formatLabels(metric.labels)} ${metric.value}`);
            });

            lines.push('# HELP console_api_request_duration_ms_sum Total API request duration');
            lines.push('# TYPE console_api_request_duration_ms_sum counter');
            requestDurationSums.forEach((metric) => {
                lines.push(`console_api_request_duration_ms_sum${formatLabels(metric.labels)} ${metric.value.toFixed(2)}`);
            });

            lines.push('# HELP console_api_request_duration_ms_count API request duration sample count');
            lines.push('# TYPE console_api_request_duration_ms_count counter');
            requestDurationCounts.forEach((metric) => {
                lines.push(`console_api_request_duration_ms_count${formatLabels(metric.labels)} ${metric.value}`);
            });

            lines.push('# HELP console_snapshot_age_seconds Snapshot age in seconds');
            lines.push('# TYPE console_snapshot_age_seconds gauge');
            lines.push(`console_snapshot_age_seconds ${readiness.snapshotAgeSeconds ?? -1}`);

            lines.push('# HELP console_snapshot_ready Snapshot readiness state');
            lines.push('# TYPE console_snapshot_ready gauge');
            lines.push(`console_snapshot_ready ${readiness.ready ? 1 : 0}`);

            lines.push('# HELP console_news_clusters_total Total clustered stories');
            lines.push('# TYPE console_news_clusters_total gauge');
            lines.push(`console_news_clusters_total ${snapshot?.news?.totalClusters || 0}`);

            lines.push('# HELP console_news_articles_total Total usable news articles');
            lines.push('# TYPE console_news_articles_total gauge');
            lines.push(`console_news_articles_total ${snapshot?.news?.totalArticles || 0}`);

            lines.push('# HELP console_source_status Current source status');
            lines.push('# TYPE console_source_status gauge');
            (snapshot?.sourceHealth || []).forEach((source) => {
                ['ok', 'degraded', 'stale', 'failed'].forEach((status) => {
                    lines.push(
                        `console_source_status${formatLabels({ source: source.source, status })} ${source.status === status ? 1 : 0}`,
                    );
                });
            });

            lines.push('# HELP console_source_article_count Current article count per source');
            lines.push('# TYPE console_source_article_count gauge');
            (snapshot?.sourceHealth || []).forEach((source) => {
                lines.push(`console_source_article_count${formatLabels({ source: source.source })} ${source.articleCount || 0}`);
            });

            lines.push('# HELP console_source_freshness_seconds Seconds since last successful source scrape');
            lines.push('# TYPE console_source_freshness_seconds gauge');
            (snapshot?.sourceHealth || []).forEach((source) => {
                const lastSuccessAt = Date.parse(source.lastSuccessAt || '');
                const freshnessSeconds = Number.isNaN(lastSuccessAt)
                    ? -1
                    : Math.max(0, Math.floor((Date.now() - lastSuccessAt) / 1000));

                lines.push(
                    `console_source_freshness_seconds${formatLabels({ source: source.source })} ${freshnessSeconds}`,
                );
            });

            lines.push('# HELP console_scrape_runs_total Total scrape runs by source and outcome');
            lines.push('# TYPE console_scrape_runs_total counter');
            Object.values(meta?.sourceCache || {}).forEach((entry) => {
                lines.push(
                    `console_scrape_runs_total${formatLabels({ source: entry.source, result: 'success' })} ${entry.successCount || 0}`,
                );
                lines.push(
                    `console_scrape_runs_total${formatLabels({ source: entry.source, result: 'failure' })} ${entry.failureCount || 0}`,
                );
            });

            return `${lines.join('\n')}\n`;
        },
    };
}
