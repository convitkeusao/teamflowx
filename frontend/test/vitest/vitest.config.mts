import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const root = fileURLToPath(new URL("../../", import.meta.url));

export default defineConfig({
  root,
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("../../src/", import.meta.url)),
      "@shared": fileURLToPath(new URL("../../../shared/", import.meta.url)),
      "@vitest/coverage-v8": fileURLToPath(import.meta.resolve("@vitest/coverage-v8")),
    },
    dedupe: ["react", "react-dom", "react-redux"],
  },
  plugins: [react()],
  test: {
    include: ["test/*.test.mjs"],
    environment: "node",
    fileParallelism: false,
    coverage: {
      provider: "v8",
      include: [
        "src/features/board/store/{board-entities,board-order.slice,board-moves.slice}.ts",
        "src/features/board/store/{board.selectors,board.thunks,columns.slice,cards.slice}.ts",
      ],
      reporter: ["text", "html", "json-summary"],
      thresholds: { lines: 50, functions: 50, branches: 50, statements: 50 },
    },
  },
});
