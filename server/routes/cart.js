const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../config/auth');
const db = require('../config/db');

router.get('/', authenticateToken, (req, res, next) => {
  db.query("SELECT * FROM cart", (error, result) => {
    if (error) {
      return res.status(500).json({ error: error.message });
    }
    res.json(result);
  });
});

module.exports = router;
