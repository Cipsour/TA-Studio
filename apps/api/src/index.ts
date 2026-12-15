import { app } from "./app.js";
import { prisma } from "./db.js";
import { getEnv, isDatabaseConfigured } from "./env.js";
import { hashPassword } from "./lib/crypto.js";

async function ensureInitialAdmin(): Promise<void> {
  const env = getEnv();
  if (!isDatabaseConfigured() || !env.ADMIN_EMAIL || !env.ADMIN_INITIAL_PASSWORD) {
    return;
  }
  try {
    const email = env.ADMIN_EMAIL.toLowerCase();
    const existing = await prisma.adminUser.findUnique({ where: { email } });
    if (!existing) {
      const passwordHash = await hashPassword(env.ADMIN_INITIAL_PASSWORD);
      await prisma.adminUser.create({ data: { email, passwordHash } });
      console.log(`[bootstrap] Đã tự động tạo tài khoản admin: ${email}`);
    }
  } catch (err) {
    console.warn("[bootstrap] Chưa thể tự tạo admin (sẽ bỏ qua):", err);
  }
}

const env = getEnv();

app.listen(env.PORT, "0.0.0.0", () => {
  console.log(`TA Studio đang chạy tại http://0.0.0.0:${env.PORT}`);
  void ensureInitialAdmin();
});
