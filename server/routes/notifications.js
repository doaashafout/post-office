const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../config/auth');
const db = require('../config/db');
const { v4: uuidv4 } = require('uuid');

router.get('/', authenticateToken, (req, res, next) => {
  db.query("SELECT * FROM notifications ORDER BY timestamp DESC;", (error, result) => {
    if (error) {
      return res.status(500).json({ error: error.message });
    }
    res.json(result);
  });
});

router.post('/', authenticateToken, (req, res, next) => {
  try {
    const { userID, message } = req.body;

    if (!userID || !message) {
      return res.status(400).json({ error: 'userID and message are required' });
    }

    const notification_id = uuidv4().substring(0, 20);

    db.query(
      "INSERT INTO notifications (notification_id, userID, message) VALUES (?, ?, ?)",
      [notification_id, userID, message],
      (error) => {
        if (error) {
          return res.status(500).json({ error: 'Failed to create notification' });
        }
        res.status(201).json({ message: 'Notification created successfully' });
      }
    );
  } catch (err) {
    next(err);
  }
});

module.exports = router;
