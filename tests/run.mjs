import { runTests } from './engine.test.js';
const { fail } = runTests(console);
process.exit(fail ? 1 : 0);
