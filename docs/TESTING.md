# Testing

Results from December 25, 2026, against the production build in Chromium.

| Check | Command | Result |
| --- | --- | --- |
| Types and build | `npm run build` | No errors |
| Unit tests | `npm test` | 39 passed |
| Browser tests | `npm run test:e2e` | 29 passed |
| Known vulnerabilities | `npm audit` | 0 found |

## What the browser tests cover

- **Every route** at 360, 820, 1280 and 1680 px wide, with no horizontal overflow.
- **Accessibility**: axe scans of every route and the planner dialogs against WCAG 2.1 A and AA, at desktop and phone widths, with no violations. Automated scans find only some problems, so test with a screen reader before launch.
- **Main flows**: landing page, sign-in guard and return path, new empty account, sidebar, global search, notifications, tutor, upload to answer to delete, notes, quiz scoring, planner, analytics, agent approval, settings and the phone menu.
- **3D**: the brain animates, reduced motion holds it still, and every concept label stays inside the map on desktop and phone. The layout and flow tests run without WebGL, which exercises the fallback.
- **Errors**: a test fails if the page logs any console error.

## What the unit tests cover

File parsing, search ranking, tutor replies, notes, quiz selection and grading, SM-2 scheduling, study plans, analytics, dates, agent request parsing, upload validation, sign-in redirects, and the API client (token refresh, field errors and event streams).

## Not tested

- Firefox, Safari and physical devices
- Frame rate on a real GPU
- A live FastAPI backend
- Dynamic security scanning
