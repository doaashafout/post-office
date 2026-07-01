const mysql = require('mysql2');
const util = require('util');

const db = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: parseInt(process.env.DB_PORT, 10) || 3306,
});

db.queryAsync = util.promisify(db.query).bind(db);

db.getConnection((err) => {
  if (err) {
    console.error('Not connected to database:', err.message);
  } else {
    console.log('Connected to database');
  }
});

module.exports = db;
