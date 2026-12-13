/* Boot: pick the variant, build its engine, start the app. */
import { getVariant, DEFAULT_VARIANT_ID } from './variants/index.js';
import { createEngine } from './engine/create-engine.js';
import { createApp } from './ui/app.js';

const engine = createEngine(getVariant(DEFAULT_VARIANT_ID));
createApp(engine).start();

// Open index.html?test to run the engine self-tests in the console.
if (new URLSearchParams(location.search).has('test')) {
  import('../tests/engine.test.js').then(m => m.runTests(console));
}
