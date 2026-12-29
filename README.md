# Video review dashboard

A Next.js dashboard for reviewing camera events, recorded clips and attendance reports. The frontend expects a separate API. Check the [service URLs](src/app/config/urls.ts) before connecting to a test environment.

## Reviewing an event

Start with the [camera list](src/app/cameras/page.tsx) or [event log](src/app/logs/page.tsx). The [clip preview](src/app/components/modals/ClipPreviewModal.tsx) handles playback. The [media URL helper](src/app/utils/safeMediaUrl.ts) and [log media helpers](src/app/utils/logMedia.ts) are useful when a record loads but the clip does not.

Other views include [fire incidents](src/app/fire-logs/page.tsx), [plate records](src/app/car-plates/page.tsx) and [attendance reports](src/app/attendance-reports/page.tsx).

## Development

```bash
npm ci
npm run dev
```

The [FFmpeg setup script](scripts/ensure-frontend-ffmpeg.mjs) runs on install and before development, builds and startup. Review its configuration when working offline. The dev server listens on all interfaces at port 3000. Use synthetic records and test footage.

## Checks

| Command | Scope |
| --- | --- |
| `npm run test:dashboard` | Dashboard tests with Vitest |
| `npm run test:ffmpeg-installer` | FFmpeg setup checks |
| `npm run smoke` | Selected ESLint checks and the holiday workflow |
| `npm run perf:regression` | Performance regression checks |

[Package scripts](package.json) · [Performance findings](PERFORMANCE_OPTIMIZATION_REPORT.md) · [Recorded test results](PERFORMANCE_TEST_RESULTS.md)
