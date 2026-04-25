const db = require('../config/database');

const VALID_RESULTS = ['继续跟进', '已预约看房', '已成交', '无意向', '需要再考虑'];

let useNewFields = true;

const FollowUp = {
  getAll: async (options = {}) => {
    let query = `
      SELECT f.*, c.name as customer_name, c.phone as customer_phone, 
             cs.name as status_name, cs.color as status_color
      FROM follow_ups f
      LEFT JOIN customers c ON f.customer_id = c.id
      LEFT JOIN customer_statuses cs ON c.status_id = cs.id
    `;
    const params = [];
    const conditions = [];
    
    if (options.customer_name && options.customer_name.trim()) {
      conditions.push('c.name LIKE ?');
      params.push(`%${options.customer_name.trim()}%`);
    }
    
    if (options.created_after) {
      conditions.push('DATE(f.created_at) >= DATE(?)');
      params.push(options.created_after);
    }
    
    if (options.created_before) {
      conditions.push('DATE(f.created_at) <= DATE(?)');
      params.push(options.created_before);
    }
    
    if (options.next_follow_up_after) {
      conditions.push('DATE(f.next_follow_up) >= DATE(?)');
      params.push(options.next_follow_up_after);
    }
    
    if (options.next_follow_up_before) {
      conditions.push('DATE(f.next_follow_up) <= DATE(?)');
      params.push(options.next_follow_up_before);
    }
    
    if (options.type) {
      conditions.push('f.type = ?');
      params.push(options.type);
    }
    
    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }
    
    const sortField = options.sort_by || 'created_at';
    const sortOrder = options.sort_order === 'asc' ? 'ASC' : 'DESC';
    
    const validSortFields = ['created_at', 'updated_at', 'next_follow_up', 'type'];
    const finalSortField = validSortFields.includes(sortField) ? sortField : 'created_at';
    
    query += ` ORDER BY f.${finalSortField} ${sortOrder}`;
    
    const [rows] = await db.execute(query, params);
    return rows;
  },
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
