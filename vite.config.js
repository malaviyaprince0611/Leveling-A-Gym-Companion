import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import fs from "node:fs";
import { componentTagger } from "lovable-tagger";

const pyodidePackage = path.resolve(__dirname, "node_modules/pyodide");
const pyodideAssets = ["pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"];
const pyodideStaticFiles = () => ({
  name: "pyodide-static-files",
  buildStart() {
    for (const file of pyodideAssets) {
      this.emitFile({ type: "asset", fileName: `pyodide/${file}`, source: fs.readFileSync(path.join(pyodidePackage, file)) });
    }
  },
  configureServer(server) {
    server.middlewares.use("/pyodide", (req, res, next) => {
      const file = decodeURIComponent(req.url.split("?")[0].replace(/^\//, ""));
      if (!pyodideAssets.includes(file)) return next();
      const types = { ".mjs": "text/javascript", ".wasm": "application/wasm", ".zip": "application/zip", ".json": "application/json" };
      res.setHeader("Content-Type", types[path.extname(file)] || "application/octet-stream");
      fs.createReadStream(path.join(pyodidePackage, file)).pipe(res);
    });
  },
});

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "127.0.0.1",
    port: 8080,
    hmr: {
      overlay: false,
    },
    proxy: {
      "/api": {
        target: "http://127.0.0.1:8000",
        changeOrigin: true,
      },
    },
  },
  plugins: [react(), pyodideStaticFiles(), mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
    alias: [
      ...(mode === "capacitor" ? [{
        find: /^@\/lib\/webQwenCoach$/,
        replacement: path.resolve(__dirname, "./src/lib/webQwenCoach.native.js"),
      }] : []),
      { find: "@", replacement: path.resolve(__dirname, "./src") },
    ],
    dedupe: ["react", "react-dom", "react/jsx-runtime", "react/jsx-dev-runtime"],
  },
}));
