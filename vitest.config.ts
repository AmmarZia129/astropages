import {defineConfig} from "vitest/config";
import path from "node:path";

// Mirrors the "@/*" -> "./src/*" path alias in tsconfig.json so unit tests
// can import modules that use it (e.g. src/lib/utilities/logic.ts).
export default defineConfig({
  resolve: {
    alias: {"@": path.resolve(__dirname, "./src")},
  },
  test: {
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
  },
});
