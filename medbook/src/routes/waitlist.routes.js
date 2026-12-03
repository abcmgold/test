const express = require("express");
const waitlistService = require("../services/waitlistService");
const { demoAuth } = require("../middleware/demoAuth");
const { requireRole } = require("../middleware/requireRole");

const router = express.Router();

router.post("/waitlist", demoAuth, requireRole("staff"), async (req, res, next) => {
  try {
    const entry = await waitlistService.addEntry({ ...req.body, user: req.user });
    res.status(201).json({ data: entry });
  } catch (error) {
    next(error);
  }
});

router.get("/waitlist", demoAuth, requireRole("staff"), async (req, res, next) => {
  try {
    res.json({
      data: await waitlistService.listEntries({
        specializationId: req.query.specializationId,
        status: req.query.status,
      }),
    });
  } catch (error) {
    next(error);
  }
});

router.post("/waitlist/:id/remove", demoAuth, requireRole("staff"), async (req, res, next) => {
  try {
    res.json({ data: await waitlistService.removeEntry({ id: req.params.id }) });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
