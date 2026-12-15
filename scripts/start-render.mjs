import { execSync } from "node:child_process";

const dbUrl = process.env.DATABASE_URL;
if (dbUrl && !dbUrl.includes("CHANGE_ME")) {
  console.log("[start] Đồng bộ schema Prisma (15 bảng) lên PostgreSQL...");
  try {
    execSync(
      "pnpm --filter api exec prisma db push --schema=prisma/schema.prisma --skip-generate",
      { stdio: "inherit" },
    );
  } catch (err) {
    console.error("[start] Cảnh báo: prisma db push chưa chạy được:", err);
  }
} else {
  console.log("[start] Chưa đặt DATABASE_URL — khởi động ở chế độ chờ cấu hình DB.");
}

await import("../apps/api/dist/index.js");
