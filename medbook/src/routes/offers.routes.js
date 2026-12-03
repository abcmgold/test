const express = require("express");
const offerService = require("../services/offerService");
const { demoAuth } = require("../middleware/demoAuth");
const { requireRole } = require("../middleware/requireRole");

const router = express.Router();

router.get("/my-offers", demoAuth, requireRole("patient"), async (req, res, next) => {
  try {
    res.json({ data: await offerService.listMyOffers(req.user.patientId) });
  } catch (error) {
    next(error);
  }
});

router.post("/offers/:id/accept", demoAuth, requireRole("patient"), async (req, res, next) => {
  try {
    res.json({
      data: await offerService.accept({ offerId: req.params.id, user: req.user, type: req.body.type }),
    });
  } catch (error) {
    next(error);
  }
});

router.post("/offers/:id/decline", demoAuth, requireRole("patient"), async (req, res, next) => {
  try {
    res.json({ data: await offerService.decline({ offerId: req.params.id, user: req.user }) });
  } catch (error) {
    next(error);
  }
});

router.get("/offers", demoAuth, requireRole("staff"), async (req, res, next) => {
  try {
    res.json({ data: await offerService.listOffersForStaff({ status: req.query.status }) });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
