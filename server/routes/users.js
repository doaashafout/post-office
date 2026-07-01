const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticateToken, requireRole } = require('../config/auth');

router.get('/', authenticateToken, requireRole('Admin'), (req, res, next) => {
  db.query("SELECT * FROM customer_user", (error, result) => {
    if (error) {
      return res.status(500).json({ error: error.message });
    }
    res.json(result);
  });
});

router.get('/admin', authenticateToken, requireRole('Admin'), (req, res, next) => {
  db.query("SELECT * FROM admin", (error, result) => {
    if (error) {
      return res.status(500).json({ error: error.message });
    }
    res.json(result);
  });
});

router.get('/:id', authenticateToken, (req, res, next) => {
  const { id } = req.params;
  if (req.user.id !== id && req.user.role !== 'Admin') {
    return res.status(403).json({ error: 'Not allowed to view this profile' });
  }
  db.query(
    "SELECT Email, firstname, lastname, address, phonenumber FROM customer_user WHERE UserID = ?",
    [id],
    (error, result) => {
      if (error) {
        return res.status(500).json({ error: error.message });
      }
      if (result.length === 0) {
        return res.status(404).json({ error: 'User not found' });
      }
      res.json(result[0]);
    }
  );
});

router.put('/:id/profile', authenticateToken, (req, res, next) => {
  const { id } = req.params;
  if (req.user.id !== id && req.user.role !== 'Admin') {
    return res.status(403).json({ error: 'Not allowed to edit this profile' });
  }
  const { Email, firstname, lastname, address, phonenumber } = req.body;

  let sql = "UPDATE customer_user SET";
  const params = [];

  if (Email !== undefined && Email !== '') {
    sql += " Email = ?,";
    params.push(Email);
  }
  if (firstname !== undefined && firstname !== '') {
    sql += " firstname = ?,";
    params.push(firstname);
  }
  if (lastname !== undefined && lastname !== '') {
    sql += " lastname = ?,";
    params.push(lastname);
  }
  if (address !== undefined && address !== '') {
    sql += " address = ?,";
    params.push(address);
  }
  if (phonenumber !== undefined && phonenumber !== '') {
    sql += " phonenumber = ?,";
    params.push(phonenumber);
  }
  if (params.length === 0) {
    return res.status(400).json({ error: 'No fields to update' });
  }
  sql = sql.slice(0, -1) + " WHERE UserID = ?";
  params.push(id);

  db.query(sql, params, (updateError) => {
    if (updateError) {
      return res.status(500).json({ error: 'Failed to update profile' });
    }
    res.json({ message: 'Profile updated successfully' });
  });
});

router.patch('/:id/role', authenticateToken, requireRole('Admin'), (req, res, next) => {
  const { id } = req.params;
  const { newRole } = req.body;

  if (!newRole) {
    return res.status(400).json({ error: 'newRole is required' });
  }

  db.query(
    "UPDATE customer_user SET role = ? WHERE UserID = ?",
    [newRole, id],
    (updateError, result) => {
      if (updateError) {
        return res.status(500).json({ error: 'Failed to update user role' });
      }
      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'User not found' });
      }
      res.json({ message: 'User role updated successfully' });
    }
  );
});

router.delete('/:id', authenticateToken, requireRole('Admin'), (req, res, next) => {
  const { id } = req.params;
  db.query(
    "DELETE FROM customer_user WHERE UserID = ?",
    [id],
    (error, result) => {
      if (error) {
        return res.status(500).json({ error: error.message });
      }
      if (result.affectedRows === 0) {
        return res.status(404).json({ error: 'User not found' });
      }
      res.json({ message: 'User deleted successfully' });
    }
  );
});

module.exports = router;
