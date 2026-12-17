import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express, {
  type Express,
  type NextFunction,
  type Request,
  type Response,
} from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import helmet from "helmet";
import { InvalidTransitionError } from "@ta-studio/shared";
import { getEnv } from "./env.js";
import { adminRouter } from "./routes/admin.js";
import { deliveryPublicRouter } from "./routes/delivery.js";
import { publicRouter } from "./routes/public.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_DIST_DIR = path.resolve(__dirname, "../../web/dist");

export function createApp(): Express {
  const env = getEnv();
  const app = express();

  app.set("trust proxy", 1);
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin) return cb(null, true);
        if (
          origin === env.PUBLIC_BASE_URL ||
          origin.endsWith(".vercel.app") ||
          origin.endsWith(".onrender.com") ||
          origin === "http://localhost:5173"
        ) {
          return cb(null, true);
        }
        return cb(null, false);
      },
      credentials: true,
    }),
  );
  app.use(cookieParser());
  app.use(express.json({ limit: "1mb" }));

  app.use("/api/v1", publicRouter);
  app.use("/api/v1", deliveryPublicRouter);
  app.use("/api/v1/admin", adminRouter);

  app.use("/api", (_req: Request, res: Response) => {
    res.status(404).json({
      error: {
        code: "NOT_FOUND",
        message: "Đường dẫn API không tồn tại.",
      },
    });
  });

  // Phục vụ giao diện React (apps/web/dist) khi chạy trên Render / VPS
  const indexHtmlPath = path.join(WEB_DIST_DIR, "index.html");
  if (fs.existsSync(indexHtmlPath)) {
    app.use(
      "/assets",
      express.static(path.join(WEB_DIST_DIR, "assets"), {
        maxAge: "1y",
        immutable: true,
      }),
    );
    app.use(express.static(WEB_DIST_DIR, { index: false }));
    app.get("*", (_req: Request, res: Response) => {
      res.setHeader("Cache-Control", "no-cache");
      res.sendFile(indexHtmlPath);
    });
  }

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof InvalidTransitionError) {
      res.status(err.httpStatus).json({
        error: { code: err.code, message: err.message },
      });
      return;
    }

    if (getEnv().NODE_ENV !== "test") {
      console.error("[api:error]", err);
    }

    res.status(500).json({
      error: {
        code: "INTERNAL_ERROR",
        message: "Có lỗi phía máy chủ. Vui lòng thử lại sau ít phút.",
      },
    });
  });

  return app;
}

export const app = createApp();
export default app;
