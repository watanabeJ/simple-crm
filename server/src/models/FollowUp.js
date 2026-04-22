const db = require('../config/database');

const VALID_RESULTS = ['继续跟进', '已预约看房', '已成交', '无意向', '需要再考虑'];

let useNewFields = true;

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
    const { customer_id, type, content, next_follow_up, probability_after, follow_result } = followUpData;
    
    if (useNewFields && follow_result) {
      try {
        const [result] = await db.execute(`
          INSERT INTO follow_ups (customer_id, type, content, next_follow_up, probability_after, follow_result)
          VALUES (?, ?, ?, ?, ?, ?)
        `, [
          customer_id || null,
          type || null,
          content || null,
          next_follow_up || null,
          probability_after ?? null,
          follow_result ?? null
        ]);
        return result.insertId;
      } catch (error) {
        if (error.code === 'ER_BAD_FIELD_ERROR' || error.errno === 1054) {
          console.warn('字段 follow_result 不存在，切换到兼容模式');
          useNewFields = false;
        } else {
          throw error;
        }
      }
    }
    
    const [result] = await db.execute(`
      INSERT INTO follow_ups (customer_id, type, content, next_follow_up, probability_after)
      VALUES (?, ?, ?, ?, ?)
    `, [
      customer_id || null,
      type || null,
      content || null,
      next_follow_up || null,
      probability_after ?? null
    ]);
    return result.insertId;
  },

  update: async (id, followUpData) => {
    const { type, content, next_follow_up, probability_after, follow_result } = followUpData;
    
    if (useNewFields && follow_result !== undefined) {
      try {
        const [result] = await db.execute(`
          UPDATE follow_ups 
          SET type = ?, content = ?, next_follow_up = ?, probability_after = ?, follow_result = ?
          WHERE id = ?
        `, [
          type || null,
          content || null,
          next_follow_up || null,
          probability_after ?? null,
          follow_result ?? null,
          id
        ]);
        return result.affectedRows > 0;
      } catch (error) {
        if (error.code === 'ER_BAD_FIELD_ERROR' || error.errno === 1054) {
          console.warn('字段 follow_result 不存在，切换到兼容模式');
          useNewFields = false;
        } else {
          throw error;
        }
      }
    }
    
    const [result] = await db.execute(`
      UPDATE follow_ups 
      SET type = ?, content = ?, next_follow_up = ?, probability_after = ?
      WHERE id = ?
    `, [
      type || null,
      content || null,
      next_follow_up || null,
      probability_after ?? null,
      id
    ]);
    return result.affectedRows > 0;
  },

  delete: async (id) => {
    const [result] = await db.execute('DELETE FROM follow_ups WHERE id = ?', [id]);
    return result.affectedRows > 0;
  },

  hasTodayFollowUp: async (customerId) => {
    const [rows] = await db.execute(`
      SELECT COUNT(*) as count FROM follow_ups 
      WHERE customer_id = ? AND DATE(created_at) = CURDATE()
    `, [customerId]);
    return rows[0].count > 0;
  },

  getLatestByCustomerId: async (customerId) => {
    const [rows] = await db.execute(`
      SELECT * FROM follow_ups 
      WHERE customer_id = ? 
      ORDER BY created_at DESC 
      LIMIT 1
    `, [customerId]);
    return rows[0];
  }
};

module.exports = {
  FollowUp,
  VALID_RESULTS
};
