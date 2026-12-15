import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/crypto.js";

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim();
  const password = process.env.ADMIN_INITIAL_PASSWORD;

  if (!email || !password) {
    throw new Error(
      "Cần đặt ADMIN_EMAIL và ADMIN_INITIAL_PASSWORD trong .env trước khi seed admin.",
    );
  }

  const prisma = new PrismaClient();
  try {
    const existing = await prisma.adminUser.findUnique({ where: { email } });
    if (existing) {
      console.log(`Admin ${email} đã tồn tại — bỏ qua, không tạo trùng.`);
      return;
    }

    const passwordHash = await hashPassword(password);
    await prisma.adminUser.create({
      data: { email, passwordHash },
    });
    console.log(`Đã tạo tài khoản admin: ${email}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
