const db = require('../config/database');

const Status = {
  getAll: async () => {
    const [rows] = await db.execute('SELECT * FROM customer_statuses ORDER BY sort_order');
    return rows;
  },

  getById: async (id) => {
    const [rows] = await db.execute('SELECT * FROM customer_statuses WHERE id = ?', [id]);
    return rows[0];
  }
};

module.exports = Status;
