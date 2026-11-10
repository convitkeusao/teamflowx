import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";

const source = new URL("../src/", import.meta.url);
const api = new URL("lib/http.ts", source);
const store = new URL("app/store.ts", source);

registerHooks({
  resolve(specifier, context, next) {
    if (!context.parentURL?.startsWith(source.href)) return next(specifier, context);
    const target = specifier.startsWith("@/")
      ? new URL(specifier.slice(2), source)
      : specifier.startsWith(".") ? new URL(specifier, context.parentURL) : undefined;
    if (!target) return next(specifier, context);

    const withExtension = new URL(`${target.href}.ts`);
    return next(existsSync(withExtension) ? withExtension.href : target.href, context);
  },
  load(url, context, next) {
    if (url !== api.href && url !== store.href) return next(url, context);
    const sourceFile = readFileSync(new URL(url), "utf8");
    // Native Node coverage loads the reducer without linking the browser components exported by the feature.
    const code = url === store.href
      ? sourceFile.replace('"@/features/board"', '"@/features/board/store/board-moves.slice.ts"')
      : sourceFile.replace("import.meta.env.VITE_API_URL", "process.env.VITE_API_URL");
    return { format: "module-typescript", source: code, shortCircuit: true };
  },
});
