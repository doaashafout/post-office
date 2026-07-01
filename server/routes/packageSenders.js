const express = require('express');
const router = express.Router();
const { authenticateToken, requireRole } = require('../config/auth');
const db = require('../config/db');

router.get('/', authenticateToken, requireRole('Admin'), (req, res, next) => {
  db.query(
    "SELECT p.PackageID, p.SenderID, p.Weight, p.Dimensions, p.Type, p.Status, p.DateSent, p.destination, cu.CustomerUser, cu.firstname, cu.lastname, cu.Email FROM package p JOIN customer_user cu ON p.SenderID = cu.UserID;",
    (error, result) => {
      if (error) {
        return res.status(500).json({ error: error.message });
      }
      res.json(result);
    }
  );
});

module.exports = router;
