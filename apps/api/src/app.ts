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
import { publicRouter } from "./routes/public.js";

export function createApp(): Express {
  const env = getEnv();
  const app = express();

  app.set("trust proxy", 1);
  app.use(helmet());
  app.use(
    cors({
      origin: (origin, cb) => {
        // Cho phép same-origin (không gửi Origin header) hoặc đúng PUBLIC_BASE_URL / preview Vercel
        if (!origin) return cb(null, true);
        if (
          origin === env.PUBLIC_BASE_URL ||
          origin.endsWith(".vercel.app") ||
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
  app.use("/api/v1/admin", adminRouter);

  app.use("/api", (_req: Request, res: Response) => {
    res.status(404).json({
      error: {
        code: "NOT_FOUND",
        message: "Đường dẫn API không tồn tại.",
      },
    });
  });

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
