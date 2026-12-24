import * as Vite from "vite";
import checker from "vite-plugin-checker";
import fs from "fs";
import path from "path";
import { viteStaticCopy } from "vite-plugin-static-copy";

const MODULE_ID = "crucible-effects-panel";

const config = Vite.defineConfig(({ mode }): Vite.UserConfig => {
    const buildMode = mode === "production" ? "production" : "development";
    const outDir = "dist";

    const plugins = [checker({ typescript: true }), touchVendorMjsPlugin(outDir)];

    console.log(`Build mode: ${buildMode}`);

    if (buildMode === "production") {
        plugins.push(...viteStaticCopy({ targets: [{ src: "README.md", dest: "." }] }));
    }

    const codeSplitting: Vite.Rolldown.CodeSplittingOptions =
        buildMode === "production"
            ? {
                  groups: [
                      {
                          name: "vendor",
                          test: /node_modules/,
                      },
                  ],
              }
            : {};

    const minify =
        buildMode === "production"
            ? {
                  compress: { keepNames: { class: true, function: true } },
                  mangle: false,
                  codegen: { removeWhitespace: true },
              }
            : false;

    return {
        base: "./",
        publicDir: "static",
        define: {
            BUILD_MODE: JSON.stringify(buildMode),
        },
        resolve: { tsconfigPaths: true },
        build: {
            outDir,
            emptyOutDir: false,
            minify: false,
            sourcemap: buildMode === "development",
            lib: {
                name: MODULE_ID,
                entry: "src/ts/module.ts",
                formats: ["es"],
                fileName: MODULE_ID,
            },
            rolldownOptions: {
                external: [
                    // Foundry VTT internal modules
                    /^@client\//,
                    /^@common\//,
                ],
                output: {
                    assetFileNames: `styles/${MODULE_ID}.css`,
                    chunkFileNames: "[name].mjs",
                    entryFileNames: `${MODULE_ID}.mjs`,
                    codeSplitting,
                    minify,
                },
                watch: { buildDelay: 100 },
            },
            target: "es2024",
        },

        plugins,
        css: {
            devSourcemap: buildMode === "development",
        },
    };
});

function touchVendorMjsPlugin(outDir: string): Vite.Plugin {
    // Foundry expects all esm files listed in module.json to exist: create an empty vendor module when no vendor chunk is built
    return {
        name: "touch-vendor-mjs",
        apply: "build",
        writeBundle: {
            async handler() {
                fs.closeSync(fs.openSync(path.resolve(outDir, "vendor.mjs"), "a"));
            },
        },
    };
}

export default config;
