const express = require('express');
const router = express.Router();
const { authenticateToken, requireRole } = require('../config/auth');
const db = require('../config/db');

router.get('/user-totals', authenticateToken, requireRole('Admin'), (req, res, next) => {
  db.query(
    "SELECT c.UserID, c.firstname, c.lastname, c.Email, SUM(t.TotalAmount) AS TotalSpent FROM customer_user AS c JOIN transaction AS t ON c.CartID = t.CartID GROUP BY c.UserID, c.firstname, c.lastname, c.Email;",
    (error, result) => {
      if (error) {
        return res.status(500).json({ error: error.message });
      }
      res.json(result);
    }
  );
});

router.get('/package-info', authenticateToken, requireRole('Admin'), (req, res, next) => {
  db.query(
    "SELECT c.UserID, c.firstname, c.lastname, c.Email, COUNT(p.PackageID) AS TotalPackages, SUM(CASE WHEN p.status = 'Pending' THEN 1 ELSE 0 END) AS PendingPackages, SUM(CASE WHEN p.status = 'Accepted' THEN 1 ELSE 0 END) AS AcceptedPackages, SUM(CASE WHEN p.status = 'Delivered' THEN 1 ELSE 0 END) AS DeliveredPackages FROM customer_user AS c JOIN package AS p ON c.UserID = p.SenderID GROUP BY c.UserID, c.firstname, c.lastname, c.Email;",
    (error, result) => {
      if (error) {
        return res.status(500).json({ error: error.message });
      }
      res.json(result);
    }
  );
});

router.get('/employee-packages', authenticateToken, requireRole('Admin'), (req, res, next) => {
  db.query(
    "SELECT e.EmployeeID, e.Fname, e.Minit, e.Lname, e.Email, e.Phone, v.Type, COUNT(p.PackageID) AS TotalPackages FROM employee AS e JOIN vehicles AS v ON e.EmployeeID = v.EmployeeID JOIN package AS p ON v.VehicleID = p.VehicleID GROUP BY e.EmployeeID, v.VehicleID",
    (error, result) => {
      if (error) {
        return res.status(500).json({ error: error.message });
      }
      res.json(result);
    }
  );
});

router.get('/sales', authenticateToken, requireRole('Admin'), (req, res, next) => {
  const { startDate, endDate } = req.query;

  if (!startDate || !endDate) {
    return res.status(400).json({ error: 'startDate and endDate are required' });
  }

  const summaryQuery = "SELECT TransactionType, COUNT(*) AS NumberOfTransactions, SUM(TotalAmount) AS TotalRevenue, AVG(TotalAmount) AS AverageTransactionValue FROM transaction WHERE TransactionDate BETWEEN ? AND ? GROUP BY TransactionType;";
  const detailQuery = "SELECT t.TransactionID, t.TransactionDate, t.TotalAmount, t.TransactionType, cu.UserID, cu.firstname, cu.lastname, cu.Email FROM transaction t JOIN customer_user cu ON t.CartID = cu.CartID WHERE t.TransactionDate BETWEEN ? AND ? ORDER BY t.TransactionDate ASC;";

  db.query(summaryQuery, [startDate, endDate], (error, summaryResult) => {
    if (error) {
      return res.status(500).json({ error: error.toString() });
    }
    db.query(detailQuery, [startDate, endDate], (error, detailResult) => {
      if (error) {
        return res.status(500).json({ error: error.toString() });
      }
      res.json({ salesSummary: summaryResult, transactionDetails: detailResult });
    });
  });
});

router.get('/packages', authenticateToken, requireRole('Admin'), (req, res, next) => {
  const { startDate, endDate } = req.query;

  if (!startDate || !endDate) {
    return res.status(400).json({ error: 'startDate and endDate are required' });
  }

  const summaryQuery = "SELECT p.Status, COUNT(*) AS `Number of Packages`, COUNT(*) / (SELECT COUNT(*) FROM `package` WHERE DateSent BETWEEN ? AND ?) * 100 AS `Percentage of Total Packages` FROM `package` p WHERE p.DateSent BETWEEN ? AND ? GROUP BY p.Status ORDER BY `Number of Packages` DESC;";

  db.query(summaryQuery, [startDate, endDate, startDate, endDate], (error, summaryResult) => {
    if (error) {
      return res.status(500).json({ error: error.toString() });
    }
    res.json({ packagesSummary: summaryResult });
  });
});

router.get('/monthly-signups', authenticateToken, requireRole('Admin'), (req, res, next) => {
  const { year, month } = req.query;

  if (!year || !month) {
    return res.status(400).json({ error: 'year and month are required' });
  }

  const countQuery = "SELECT COUNT(*) AS TotalSignUps FROM customer_user WHERE DATE_FORMAT(dateSignedUp, '%Y-%m') = ?;";
  const usersQuery = "SELECT firstname, lastname, CustomerUser, Email, dateSignedUp FROM customer_user WHERE DATE_FORMAT(dateSignedUp, '%Y-%m') = ? ORDER BY dateSignedUp;";

  db.query(countQuery, [`${year}-${month}`], (error, countResults) => {
    if (error) {
      return res.status(500).json({ error: error.toString() });
    }
    db.query(usersQuery, [`${year}-${month}`], (error, usersResults) => {
      if (error) {
        return res.status(500).json({ error: error.toString() });
      }
      res.json({ totalSignUps: countResults[0].TotalSignUps, users: usersResults });
    });
  });
});

router.get('/packages-by-status', authenticateToken, requireRole('Admin'), (req, res, next) => {
  const { startDate, endDate, status } = req.query;

  if (!startDate || !endDate || !status) {
    return res.status(400).json({ error: 'startDate, endDate, and status are required' });
  }

  const statusQuery = `SELECT Status, DateSent, Type, Destination, firstname, lastname, recipientFirstname, recipientLastname FROM package JOIN customer_user ON package.SenderID = customer_user.UserID WHERE Status = ? AND DateSent BETWEEN ? AND ?;`;

  db.query(statusQuery, [status, startDate, endDate], (error, packageResults) => {
    if (error) {
      return res.status(500).json({ error: error.toString() });
    }
    res.json({ packages: packageResults });
  });
});

module.exports = router;
