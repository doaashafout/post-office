const express = require('express');
const router = express.Router();
const db = require('../config/db');

router.get('/', (req, res, next) => {
  const { trackingNumber } = req.query;

  if (!trackingNumber) {
    return res.status(400).json({ error: 'Tracking number is required' });
  }

  db.query(
    "SELECT * FROM trackinghistory WHERE TrackingID = ?",
    [trackingNumber],
    (error, result) => {
      if (error) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (result.length === 0) {
        return res.status(404).json({ error: 'No tracking information found' });
      }
      res.json(result);
    }
  );
});

router.get('/history', (req, res, next) => {
  db.query("SELECT * FROM trackinghistory ORDER BY Timestamp DESC;", (error, result) => {
    if (error) {
      return res.status(500).json({ error: error.message });
    }
    res.json(result);
  });
});

module.exports = router;
