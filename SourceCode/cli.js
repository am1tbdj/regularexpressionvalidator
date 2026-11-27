#!/usr/bin/env node
'use strict';
// Example: node cli.js '(a|b)*abb' aababb
const { validate } = require('./core.js');
const args = process.argv.slice(2);
if (args.length < 1 || args.length > 2) {
  console.error('Usage: node cli.js "PATTERN" "INPUT". Omit INPUT for the empty string.'); process.exitCode = 2;
} else {
  const result = validate(args[0], args[1] || '');
  console.log(JSON.stringify(result, null, 2));
  process.exitCode = result.status.endsWith('error') ? 2 : 0;
}
