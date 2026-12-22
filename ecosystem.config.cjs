// PM2 process file for a Linux server: keeps both SkinSense services running.
//   pm2 start ecosystem.config.cjs
//   pm2 save && pm2 startup     (start again after a reboot)
//
// All ports live in server/.env: PORT for the website + API, and
// AI_SERVICE_URL for the AI service (its port is read from that URL here).
const fs = require("fs");
const path = require("path");

function readServerEnv() {
  const file = path.join(__dirname, "server", ".env");
  if (!fs.existsSync(file)) return {};
  return Object.fromEntries(
    fs
      .readFileSync(file, "utf8")
      .split(/\r?\n/)
      .map((line) => line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/))
      .filter(Boolean)
      .map(([, key, value]) => [key, value.replace(/^["']|["']$/g, "")]),
  );
}

const serverEnv = readServerEnv();
const aiPort =
  new URL(serverEnv.AI_SERVICE_URL || "http://127.0.0.1:8000").port || "8000";

module.exports = {
  apps: [
    {
      name: "skinsense-ai",
      cwd: path.join(__dirname, "ai-service"),
      script: "main.py",
      interpreter: path.join(__dirname, "ai-service", ".venv", "bin", "python"),
      env: {
        AI_HOST: "127.0.0.1",
        AI_PORT: aiPort,
      },
    },
    {
      name: "skinsense-web",
      cwd: path.join(__dirname, "server"),
      script: "server.js",
      env: {
        NODE_ENV: "production",
      },
    },
  ],
};
