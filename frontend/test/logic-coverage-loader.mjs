import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";

const source = new URL("../src/", import.meta.url);
const api = new URL("shared/api/api.ts", source);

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
    if (url !== api.href) return next(url, context);
    const code = readFileSync(api, "utf8").replace("import.meta.env.VITE_API_URL", "process.env.VITE_API_URL");
    return { format: "module-typescript", source: code, shortCircuit: true };
  },
});
