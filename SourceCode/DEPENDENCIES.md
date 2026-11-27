# Dependencies and environment
Runtime application dependencies: none. Browser files use standard HTML5, CSS3 and ES2021 JavaScript.
CLI/core tests: Node.js >=18. Actual test environment: v24.22.3, linux x64.
Native modules: node:assert/strict, node:fs, node:path, node:os, node:perf_hooks, node:url.
Optional development dependency: playwright 1.62.1 (pinned in package.json).
Chromium must be installed separately with npx playwright install chromium for browser tests.
The optional browser checks are supplied but are not recorded as passed.
Report authoring used python-docx 1.2.0 and LibreOffice rendering. They are not application dependencies.
Windows 11, macOS and Linux can use the browser interface or Node CLI, but only Linux core execution
was verified in this preparation run. No authentication, internet connection or API is required to run
the extracted application after prerequisites are installed.
