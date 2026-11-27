# Testing evidence
Run `node TestCases/run_tests.js` from the extracted package root.
Expected pass totals: 44 named cases, 10 invariants, 3810 differential comparisons.
The checked-in JSON/CSV are actual results from Node.js v24.22.3 on Linux x64.
test_summary.txt is the exact console summary. demo_output.txt is the compact CLI output.
manual_trace.json contains the exact example machine, active states and acceptance result.
The CSV preserves full pattern/input values, including the boundary tests.
Empty CSV cells in the input column mean the empty string. A pattern containing ε is distinct.
Every CSV test row identifies its pattern (machine definition), string, expected and actual status.
The screenshot 01_cli_demonstration.png shows T01/T02/T03/T05/T08 output evidence.
The screenshot 02_test_summary.png displays the recorded suite summary.
These are terminal captures of actual recorded output, not browser UI screenshots.
Optional browser test instructions are in the root README. See browser_check_status.json for status.
