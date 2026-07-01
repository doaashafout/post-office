const express = require('express');
const router = express.Router();
const { authenticateToken, requireRole } = require('../config/auth');
const db = require('../config/db');

router.get('/', authenticateToken, requireRole('Admin'), (req, res, next) => {
  db.query(
    "SELECT * FROM transaction ORDER BY TransactionDate DESC;",
    (error, result) => {
      if (error) {
        return res.status(500).json({ error: error.message });
      }
      res.json(result);
    }
  );
});

module.exports = router;
