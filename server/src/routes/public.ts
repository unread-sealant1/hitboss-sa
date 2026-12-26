import { Router } from "express";
import { createBooking } from "../controllers/bookingController";
import { subscribe, unsubscribe } from "../controllers/newsletterController";
import {
  getBiography,
  getEvent,
  getHome,
  getMusicRelease,
  getProduction,
  getSite,
  listCollaborators,
  listEvents,
  listMedia,
  listMilestones,
  listMusic,
  listPress,
  listProductions,
} from "../controllers/publicController";
import { bookingLimiter, newsletterLimiter } from "../middleware/rateLimit";
import { validate } from "../middleware/validate";
import { bookingCreateSchema, newsletterSubscribeSchema, newsletterUnsubscribeSchema } from "../validators/public";

const router = Router();

router.get("/health", (_req, res) => {
  res.json({
    success: true,
    data: { status: "ok", uptimeSeconds: Math.round(process.uptime()), timestamp: new Date().toISOString() },
  });
});

/* Public content */
router.get("/site", getSite);
router.get("/home", getHome);
router.get("/music", listMusic);
router.get("/music/:slug", getMusicRelease);
router.get("/productions", listProductions);
router.get("/productions/:slug", getProduction);
router.get("/collaborators", listCollaborators);
router.get("/events", listEvents);
router.get("/events/:slug", getEvent);
router.get("/media", listMedia);
router.get("/biography", getBiography);
router.get("/milestones", listMilestones);
router.get("/press", listPress);

/* Public submissions */
router.post("/bookings", bookingLimiter, validate(bookingCreateSchema), createBooking);
router.post("/newsletter/subscribe", newsletterLimiter, validate(newsletterSubscribeSchema), subscribe);
router.post("/newsletter/unsubscribe", validate(newsletterUnsubscribeSchema), unsubscribe);

export default router;
