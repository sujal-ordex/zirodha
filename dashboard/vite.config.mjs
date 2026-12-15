import { defineConfig, transformWithOxc } from "vite";
import react from "@vitejs/plugin-react";

const jsxInJsPlugin = () => ({
  name: "jsx-in-js",
  enforce: "pre",
  async transform(code, id) {
    if (!id.includes("node_modules") && id.endsWith(".js")) {
      return transformWithOxc(code, id, { lang: "jsx" });
    }
  },
});

export default defineConfig({
  plugins: [
    jsxInJsPlugin(),
    react({
      include: /\.(js|jsx|ts|tsx)$/,
    }),
  ],
  server: {
    port: 3001,
    open: true,
  },
});
