import { Router, type IRouter } from "express";
import { HealthCheckResponse, GetAppStatusResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/healthz", (_req, res) => {
  const data = HealthCheckResponse.parse({ status: "ok" });
  res.json(data);
});

router.get("/status", (_req, res) => {
  const data = GetAppStatusResponse.parse({
    aiEnabled: !!process.env.OPENAI_API_KEY,
    version: "1.0.0",
  });
  res.json(data);
});

export default router;
