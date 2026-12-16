import { defineConfig } from 'vitest/config';

// Loaded by the Angular unit-test builder (`runnerConfig: true` in angular.json). The first test of each component
// spec compiles it with Angular Material; with the whole suite running in parallel that can take more than the
// default 5 s (tests) or 10 s (hooks) on a busy machine, so the suite failed at random. 20 s gives room for it.
export default defineConfig({
  test: {
    testTimeout: 20_000,
    hookTimeout: 20_000,
  },
});
