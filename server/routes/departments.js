const express = require('express');
const router = express.Router();
const db = require('../config/db');

router.get('/', (req, res, next) => {
  db.query("SELECT * FROM deparments", (error, result) => {
    if (error) {
      return res.status(500).json({ error: error.message });
    }
    res.json(result);
  });
});

module.exports = router;
