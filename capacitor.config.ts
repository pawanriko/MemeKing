import type { CapacitorConfig } from "@capacitor/cli";

// Native shell around the same Vite build (webDir: dist).
// The app talks to the deployed Worker via VITE_API_BASE at build time
// (see .env.example); without it, API calls go to the page origin,
// which only works for the web/PWA build served by the Worker itself.
const config: CapacitorConfig = {
  appId: "com.memeking.app",
  appName: "MemeKing",
  webDir: "dist",
  backgroundColor: "#FFF3C4",
  server: {
    androidScheme: "https",
  },
};

export default config;
