const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { generateToken } = require('../config/auth');
const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcrypt');

router.post('/register', async (req, res, next) => {
  try {
    const { firstname, lastname, username, password, phoneNumber, email, address } = req.body;

    if (!username || !password || !email || !firstname || !lastname) {
      return res.status(400).json({ error: 'Missing required fields: username, password, email, firstname, lastname' });
    }

    const userid = uuidv4().substring(0, 10);
    const cartid = uuidv4().substring(0, 20);
    const formattedDate = new Date().toISOString().slice(0, 19).replace('T', ' ');
    const hashedPassword = await bcrypt.hash(password, 10);

    db.query(
      "INSERT INTO customer_user (UserID, CustomerUser, CustomerPass, Email, firstname, lastname, address, phonenumber, dateSignedUp, role, CartID) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [userid, username, hashedPassword, email, firstname, lastname, address || null, phoneNumber || null, formattedDate, 'User', cartid],
      (error) => {
        if (error) {
          console.error('Registration error:', error);
          return res.status(500).json({ error: 'Registration failed' });
        }
        res.status(201).json({ message: 'User registered successfully' });
      }
    );
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    db.query(
      "SELECT * FROM customer_user WHERE CustomerUser = ?",
      [username],
      async (error, results) => {
        if (error) {
          return res.status(500).json({ error: 'Internal Server Error' });
        }
        if (results.length === 0) {
          return res.status(401).json({ message: 'Wrong username or password' });
        }

        const user = results[0];
        // bcrypt hashes always start with $2; falls back to plain compare for legacy rows not yet migrated
        const isHashed = typeof user.CustomerPass === 'string' && user.CustomerPass.startsWith('$2');
        const passwordMatches = isHashed
          ? await bcrypt.compare(password, user.CustomerPass)
          : password === user.CustomerPass;

        if (!passwordMatches) {
          return res.status(401).json({ message: 'Wrong username or password' });
        }

        const token = generateToken({
          id: user.UserID,
          username: user.CustomerUser,
          email: user.Email,
          cart: user.CartID,
          role: user.role,
        });

        res.json({
          id: user.UserID,
          username: user.CustomerUser,
          email: user.Email,
          role: user.role,
          cart: user.CartID,
          token,
        });
      }
    );
  } catch (err) {
    next(err);
  }
});

module.exports = router;
