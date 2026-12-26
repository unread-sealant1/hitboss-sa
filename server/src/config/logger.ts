/* Lightweight structured logger — avoids an extra runtime dependency. */
type Level = "debug" | "info" | "warn" | "error";

const isProd = process.env.NODE_ENV === "production";

function write(level: Level, args: unknown[]) {
  if (level === "debug" && isProd) return;
  const line = `[${new Date().toISOString()}] ${level.toUpperCase()}`;
  const fn = level === "error" ? console.error : level === "warn" ? console.warn : console.log;
  fn(line, ...args);
}

export const logger = {
  debug: (...args: unknown[]) => write("debug", args),
  info: (...args: unknown[]) => write("info", args),
  warn: (...args: unknown[]) => write("warn", args),
  error: (...args: unknown[]) => write("error", args),
};
