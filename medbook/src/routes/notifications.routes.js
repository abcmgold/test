const express = require("express");
const notificationService = require("../services/notificationService");
const { demoAuth } = require("../middleware/demoAuth");

const router = express.Router();

router.get("/notifications", demoAuth, async (req, res, next) => {
  try {
    res.json({
      data: await notificationService.listMyNotifications({ user: req.user, since: req.query.since }),
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
