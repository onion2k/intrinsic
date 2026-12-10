import { defineConfig } from "vitest/config";

// The tokens are read as text by the contrast test; every other stylesheet stays stubbed.
export default defineConfig({ test: { include: ["tests/unit/**/*.test.ts"], css: { include: [/tokens\.css/] } } });
