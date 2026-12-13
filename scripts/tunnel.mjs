import { spawn } from "node:child_process";

const port = process.argv[2] ?? process.env.PORT ?? "3000";
if (!/^\d{1,5}$/.test(port) || Number(port) < 1 || Number(port) > 65535) {
  console.error("Usage: npm run tunnel -- [local-port]");
  process.exit(2);
}

const child = spawn("ngrok", ["http", port], { stdio: "inherit", shell: process.platform === "win32" });
child.on("error", (error) => {
  console.error(error.code === "ENOENT" ? "ngrok is not installed or is not on PATH. Install it, configure its auth token locally, then retry." : "Could not start ngrok.");
  process.exitCode = 1;
});
child.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  else process.exitCode = code ?? 1;
});
