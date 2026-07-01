const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { v4: uuidv4 } = require('uuid');
const { authenticateToken, requireRole } = require('../config/auth');

router.get('/', authenticateToken, requireRole('Admin'), (req, res, next) => {
  const { role } = req.query;

  if (role) {
    db.query(
      "SELECT Fname, Lname, EmployeeID FROM employee WHERE Role = ?",
      [role],
      (error, result) => {
        if (error) {
          return res.status(500).json({ error: error.message });
        }
        if (result.length === 0) {
          return res.status(404).json({ error: 'No employees found with that role' });
        }
        res.json(result);
      }
    );
  } else {
    db.query("SELECT * FROM employee", (error, result) => {
      if (error) {
        return res.status(500).json({ error: error.message });
      }
      res.json(result);
    });
  }
});

router.get('/drivers', authenticateToken, requireRole('Admin'), (req, res, next) => {
  db.query(
    "SELECT Fname, Lname, EmployeeID FROM employee WHERE Role = 'Driver'",
    (error, result) => {
      if (error) {
        return res.status(500).json({ error: error.message });
      }
      if (result.length === 0) {
        return res.status(404).json({ error: 'No drivers found' });
      }
      res.json(result);
    }
  );
});

router.post('/', authenticateToken, requireRole('Admin'), (req, res, next) => {
  try {
    const { fname, minit, lname, ssn, dob, phone, email, address, sex, salary, role } = req.body;

    if (!fname || !lname || !ssn || !email || !salary || !role) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const employeeid = uuidv4().substring(0, 10);
    const formattedDate = new Date().toISOString().slice(0, 19).replace('T', ' ');

    db.query(
      "INSERT employee (EmployeeID, Fname, Minit, Lname, Ssn, Dob, Phone, Email, Address, Sex, Salary, role, HireDate, Schedule, DepartmentID) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [employeeid, fname, minit || null, lname, ssn, dob || null, phone || null, email, address || null, sex || null, salary, role, formattedDate, null, null],
      (error) => {
        if (error) {
          console.error('Insertion error:', error);
          return res.status(500).json({ error: 'Failed to add employee' });
        }
        res.status(201).json({ message: 'Employee added successfully' });
      }
    );
  } catch (err) {
    next(err);
  }
});

router.get('/departments', authenticateToken, requireRole('Admin'), (req, res, next) => {
  db.query(
    "SELECT e.EmployeeID, e.Fname, e.Lname, e.Phone, e.Email, e.DepartmentID, d.Address as DepartmentAddress, d.OperatingHours FROM employee e JOIN deparments d ON e.DepartmentID = d.DeparmentsID;",
    (error, result) => {
      if (error) {
        return res.status(500).json({ error: error.message });
      }
      res.json(result);
    }
  );
});

module.exports = router;
