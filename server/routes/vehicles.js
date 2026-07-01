const express = require('express');
const router = express.Router();
const { authenticateToken, requireRole } = require('../config/auth');
const db = require('../config/db');
const { v4: uuidv4 } = require('uuid');

router.get('/', authenticateToken, requireRole('Admin'), (req, res, next) => {
  db.query("SELECT * FROM vehicles", (error, result) => {
    if (error) {
      return res.status(500).json({ error: error.message });
    }
    res.json(result);
  });
});

router.get('/select', authenticateToken, requireRole('Admin'), (req, res, next) => {
  db.query(
    "SELECT v.VehicleID, e.Fname, e.Lname, v.Type FROM mydb.employee as e, mydb.vehicles as v WHERE e.EmployeeID = v.EmployeeID",
    (error, result) => {
      if (error) {
        return res.status(500).json({ error: error.message });
      }
      if (result.length === 0) {
        return res.status(404).json({ error: 'No vehicles found' });
      }
      res.json(result);
    }
  );
});

router.get('/employees', authenticateToken, requireRole('Admin'), (req, res, next) => {
  db.query(
    "SELECT v.VehicleID, v.Location, v.Status, v.Type, e.EmployeeID, e.Fname, e.Lname, e.Phone FROM vehicles v JOIN employee e ON v.EmployeeID = e.EmployeeID;",
    (error, result) => {
      if (error) {
        return res.status(500).json({ error: error.message });
      }
      res.json(result);
    }
  );
});

router.post('/', authenticateToken, requireRole('Admin'), (req, res, next) => {
  try {
    const { location, status, type, unit } = req.body;
    if (!type) {
      return res.status(400).json({ error: 'Vehicle type is required' });
    }

    const vehicleID = uuidv4().substring(0, 10);
    const timestamp = new Date().toISOString().slice(0, 19).replace('T', ' ');

    db.query(
      "INSERT INTO vehicles (VehicleID, Timestamp, Location, Status, Type, Unit) VALUES (?, ?, ?, ?, ?, ?)",
      [vehicleID, timestamp, location || null, status || null, type, unit || null],
      (error) => {
        if (error) {
          console.error('Insertion error:', error);
          return res.status(500).json({ error: 'Failed to add vehicle' });
        }
        res.status(201).json({ message: 'Vehicle added successfully' });
      }
    );
  } catch (err) {
    next(err);
  }
});

router.put('/:id', authenticateToken, requireRole('Admin'), (req, res, next) => {
  const { id } = req.params;
  const { location, status, unit } = req.body;
  const timestamp = new Date().toISOString().slice(0, 19).replace('T', ' ');

  let sql = "UPDATE vehicles SET Timestamp = ?";
  const params = [timestamp];

  if (location !== undefined && location !== '') {
    sql += ", Location = ?";
    params.push(location);
  }
  if (status !== undefined && status !== '') {
    sql += ", Status = ?";
    params.push(status);
  }
  if (unit !== undefined && unit !== '') {
    sql += ", Unit = ?";
    params.push(unit);
  }
  sql += " WHERE VehicleID = ?";
  params.push(id);

  db.query(sql, params, (updateError) => {
    if (updateError) {
      console.error('Update error:', updateError);
      return res.status(500).json({ error: 'Failed to update vehicle' });
    }
    res.json({ message: 'Vehicle updated successfully' });
  });
});

router.patch('/:id/driver', authenticateToken, requireRole('Admin'), (req, res, next) => {
  const { id } = req.params;
  const { EmployeeID } = req.body;

  if (!EmployeeID) {
    return res.status(400).json({ error: 'EmployeeID is required' });
  }

  db.query(
    "UPDATE vehicles SET EmployeeID = ? WHERE VehicleID = ?",
    [EmployeeID, id],
    (error) => {
      if (error) {
        return res.status(500).json({ error: 'Internal Server Error' });
      }
      res.json({ message: 'Vehicle driver assigned successfully' });
    }
  );
});

router.delete('/:id', authenticateToken, requireRole('Admin'), (req, res, next) => {
  const { id } = req.params;
  db.query(
    "DELETE FROM vehicles WHERE vehicleID = ?",
    [id],
    (error) => {
      if (error) {
        console.error('Vehicle deletion error:', error);
        return res.status(500).json({ error: 'Failed to remove vehicle' });
      }
      res.json({ message: 'Vehicle deleted successfully' });
    }
  );
});

module.exports = router;
