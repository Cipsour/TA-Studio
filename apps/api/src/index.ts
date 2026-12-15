import { app } from "./app.js";
import { getEnv } from "./env.js";

const env = getEnv();

if (env.NODE_ENV === "production" && !env.DATABASE_URL) {
  console.error("Thiếu DATABASE_URL trong môi trường production.");
  process.exit(1);
}

app.listen(env.PORT, () => {
  console.log(`TA Studio API đang chạy tại http://127.0.0.1:${env.PORT}`);
});
