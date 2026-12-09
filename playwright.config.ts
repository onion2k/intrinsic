import { defineConfig, devices } from "@playwright/test";

// Tests run against the built site, served by vite preview, never the dev
// server. SwiftShader gives headless Chromium a WebGL2 context on any
// machine; a real GPU is not reached by these tests.
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  reporter: "list",
  webServer: {
    command: "npm run build && npm run preview",
    url: "http://localhost:4173",
    reuseExistingServer: false,
  },
  use: {
    baseURL: "http://localhost:4173",
    launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] },
  },
  projects: [
    { name: "desk", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
});
