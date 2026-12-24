import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import fs from "node:fs";

const pyodidePackage = path.resolve(__dirname, "node_modules/pyodide");
const pyodideAssets = ["pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"];
const pyodideBuildAssets = () => ({
  name: "pyodide-static-files",
  apply: "build",
  buildStart() {
    for (const file of pyodideAssets) {
      this.emitFile({ type: "asset", fileName: `pyodide/${file}`, source: fs.readFileSync(path.join(pyodidePackage, file)) });
    }
  },
});

const pyodideDevAssets = () => ({
  name: "pyodide-dev-files",
  apply: "serve",
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const pathname = new URL(req.url || "/", "http://vite.local").pathname;
      if (!pathname.startsWith("/pyodide/")) return next();
      const file = decodeURIComponent(pathname.slice("/pyodide/".length));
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
  plugins: [react(), pyodideBuildAssets(), pyodideDevAssets()],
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
