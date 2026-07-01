const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticateToken, requireRole } = require('../config/auth');
const { v4: uuidv4 } = require('uuid');

router.get('/', authenticateToken, requireRole('Admin'), (req, res, next) => {
  db.query("SELECT * FROM package ORDER BY DateSent DESC;", (error, result) => {
    if (error) {
      return res.status(500).json({ error: error.message });
    }
    res.json(result);
  });
});

router.post('/', authenticateToken, (req, res, next) => {
  try {
    const { weight, length, width, height, packageType, address, expeditedShipping, userId, cartId, recipientFirstName, recipientLastName } = req.body;

    if (!weight || !packageType || !address || !userId || !cartId || !recipientFirstName || !recipientLastName) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const PackageID = uuidv4().substring(0, 20);
    const formattedDate = new Date().toISOString().slice(0, 19).replace('T', ' ');
    const dimensionsStr = `${length} x ${width} x ${height}`;
    const Status = 'Pending';
    const VehicleID = null;

    let cost = 0;
    cost = parseFloat(dimensionsStr) + parseFloat(weight) + parseFloat(expeditedShipping || 0);

    if (packageType === "parcel") {
      cost += 5;
    } else if (packageType === "envelope") {
      cost += 1;
    } else if (packageType === "oversized") {
      cost += 10;
    }

    db.query(
      "INSERT INTO package (PackageID, SenderID, Weight, Dimensions, Type, Status, DateSent, VehicleID, destination, expeditedShipping, recipientFirstName, recipientLastName, cost) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [PackageID, userId, parseFloat(weight), dimensionsStr, packageType, Status, formattedDate, VehicleID, address, expeditedShipping || 0, recipientFirstName, recipientLastName, cost],
      (error) => {
        if (error) {
          console.log(error);
          return res.status(500).json({ error: 'Error occurred while submitting package' });
        }

        const CartItemID = uuidv4().substring(0, 20);
        db.query(
          "INSERT INTO cart_items (CartItemID, CartID, PackageID, Quantity) VALUES (?, ?, ?, ?)",
          [CartItemID, cartId, PackageID, 1],
          (cartError) => {
            if (cartError) {
              console.log(cartError);
              return res.status(500).json({ error: 'Error occurred while adding package to cart' });
            }
            res.status(201).json({ message: 'Package submitted successfully and added to cart' });
          }
        );
      }
    );
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/status', authenticateToken, requireRole('Admin'), (req, res, next) => {
  const { id } = req.params;
  const { Status } = req.body;

  if (!Status) {
    return res.status(400).json({ error: 'Status is required' });
  }

  db.query(
    "SELECT Status FROM package WHERE PackageID = ?",
    [id],
    (error, results) => {
      if (error) {
        return res.status(500).json({ error: 'Internal Server Error' });
      }
      if (results.length === 0) {
        return res.status(404).json({ error: 'Package not found' });
      }
      if (results[0].Status === 'Delivered') {
        return res.status(403).json({ error: 'Cannot change status once delivered' });
      }

      db.query(
        "UPDATE package SET Status = ? WHERE PackageID = ?",
        [Status, id],
        (updateError) => {
          if (updateError) {
            return res.status(500).json({ error: 'Internal Server Error' });
          }
          res.json({ message: 'Package status updated successfully' });
        }
      );
    }
  );
});

router.patch('/:id/vehicle', authenticateToken, requireRole('Admin'), (req, res, next) => {
  const { id } = req.params;
  const { VehicleID } = req.body;

  if (!VehicleID) {
    return res.status(400).json({ error: 'VehicleID is required' });
  }

  db.query(
    "UPDATE package SET VehicleID = ? WHERE PackageID = ?",
    [VehicleID, id],
    (error) => {
      if (error) {
        return res.status(500).json({ error: 'Internal Server Error' });
      }
      res.json({ message: 'Package assigned to vehicle successfully' });
    }
  );
});

module.exports = router;
