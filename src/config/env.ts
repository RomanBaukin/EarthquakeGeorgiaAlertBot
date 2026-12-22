// zod/mini, а не "zod": классический API zod 4 тянет в бандл ~450 КБ и на холодном
// изоляте рискует съесть CPU-бюджет free-плана ещё до разбора, как когда-то cheerio.
import * as z from "zod/mini";

const envSchema = z.object({
  BOT_TOKEN: z.string().check(z.minLength(1, "BOT_TOKEN обязателен")),
  SOURCE_URL: z._default(z.url(), "https://ies.iliauni.edu.ge/?page_id=183&lang=en"),
  TELEGRAM_WEBHOOK_SECRET: z.string().check(z.minLength(1, "TELEGRAM_WEBHOOK_SECRET обязателен")),
  // Telegram user id админов через запятую. Необязательна: без неё админки просто нет.
  // Мусор отбрасывается, а не роняет разбор — parseEnv зовётся на каждом апдейте, и
  // опечатка в списке админов иначе положила бы бота для всех пользователей.
  ADMIN_IDS: z.pipe(
    z.optional(z.string()),
    z.transform((raw) =>
      (raw ?? "")
        .split(",")
        .map((part) => part.trim())
        .filter((part) => /^-?\d+$/.test(part))
        .map(Number),
    ),
  ),
});

export interface Env extends z.infer<typeof envSchema> {
  DB: D1Database;
}

export function parseEnv(env: Record<string, unknown>): Env {
  const parsed = envSchema.parse(env);
  const db = env.DB as D1Database | undefined;
  if (!db) throw new Error("D1-биндинг DB не подключён");

  return { ...parsed, DB: db };
}
