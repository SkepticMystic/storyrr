import { paraglideVitePlugin } from "@inlang/paraglide-js";
import { defineConfig } from "vite";
import { devtools } from "@tanstack/devtools-vite";

import { tanstackStart } from "@tanstack/react-start/plugin/vite";

import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { nitro } from "nitro/vite";

const config = defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [
    devtools(),
    paraglideVitePlugin({
      project: "./project.inlang",
      outdir: "./src/paraglide",
      emitTsDeclarations: true,
      // No locale in URLs: the locale is a user preference (cookie), falling back to the browser's.
      strategy: ["cookie", "preferredLanguage", "baseLocale"],
    }),
    nitro({
      rollupConfig: { external: [/^@sentry\//] },
      // The JavaScript and CSS are stored gzip- and Brotli-compressed next to the originals and
      // served that way (a third of the bytes), with or without a reverse proxy in front.
      compressPublicAssets: true,
      // Opens the database and starts the jobs at startup, not on the first request.
      plugins: ["./src/nitro/startup.ts"],
    }),
    tailwindcss(),
    tanstackStart(),
    viteReact(),
  ],
});

export default config;
