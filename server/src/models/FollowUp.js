const db = require('../config/database');

const FollowUp = {
  getAllByCustomerId: async (customerId) => {
    const [rows] = await db.execute(`
      SELECT * FROM follow_ups 
      WHERE customer_id = ? 
      ORDER BY created_at DESC
    `, [customerId]);
    return rows;
  },

  getById: async (id) => {
    const [rows] = await db.execute('SELECT * FROM follow_ups WHERE id = ?', [id]);
    return rows[0];
  },

  create: async (followUpData) => {
    const { customer_id, type, content, next_follow_up, probability_after } = followUpData;
    const [result] = await db.execute(`
      INSERT INTO follow_ups (customer_id, type, content, next_follow_up, probability_after)
      VALUES (?, ?, ?, ?, ?)
    `, [
      customer_id ?? null,
      type ?? null,
      content ?? null,
      next_follow_up ?? null,
      probability_after ?? null
    ]);
    return result.insertId;
  },

  update: async (id, followUpData) => {
    const { type, content, next_follow_up, probability_after } = followUpData;
    const [result] = await db.execute(`
      UPDATE follow_ups 
      SET type = ?, content = ?, next_follow_up = ?, probability_after = ?
      WHERE id = ?
    `, [
      type ?? null,
      content ?? null,
      next_follow_up ?? null,
      probability_after ?? null,
      id
    ]);
    return result.affectedRows > 0;
  },

  delete: async (id) => {
    const [result] = await db.execute('DELETE FROM follow_ups WHERE id = ?', [id]);
    return result.affectedRows > 0;
  }
};

module.exports = FollowUp;
