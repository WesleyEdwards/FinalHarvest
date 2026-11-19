import {defineConfig} from "vite"
import react from "@vitejs/plugin-react"

const proxy = {
  "/api": {
    target: "http://0.0.0.0:8086",
    rewrite: (path: string) => path.replace(/^\/api/, "")
  }
}

export default defineConfig({
  plugins: [react()],
  server: {host: true, port: 8919, proxy},
  preview: {port: 8920, proxy},
  test: {environment: "node"}
})
