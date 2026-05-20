import { Router, type IRouter } from "express";
import healthRouter from "./health";
import homeRouter from "./home";
import chatRouter from "./chat";
import memoryRouter from "./memory";
import relationshipsRouter from "./relationships";
import journalRouter from "./journal";
import analysisRouter from "./analysis";

const router: IRouter = Router();

router.use(healthRouter);
router.use(homeRouter);
router.use(chatRouter);
router.use(memoryRouter);
router.use(relationshipsRouter);
router.use(journalRouter);
router.use(analysisRouter);

export default router;
