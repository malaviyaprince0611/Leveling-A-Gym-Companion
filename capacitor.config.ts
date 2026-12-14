import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.levelup.growth",
  appName: "LevelUp System",
  webDir: "dist",
  server: {
    androidScheme: "https",
  },
};

export default config;
