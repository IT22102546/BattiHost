import mysql from 'mysql2/promise';

const wordpressPool = mysql.createPool({
  host: process.env.WORDPRESS_DB_HOST || '127.0.0.1',
  user: process.env.WORDPRESS_DB_USER || 'u313945348_WZML6',
  password: process.env.WORDPRESS_DB_PASSWORD || 'UT7wOoNpte',
  database: process.env.WORDPRESS_DB_NAME || 'u313945348_5AL6t',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

export default wordpressPool;