const db = require('../config/database');

const VALID_PRIORITIES = ['高', '中', '低'];

const Reminder = {
  getAll: async (options = {}) => {
    let query = `
      SELECT r.*, c.name as customer_name, c.phone as customer_phone
      FROM reminders r
      LEFT JOIN customers c ON r.customer_id = c.id
    `;
    const params = [];
    
    if (options.is_completed !== undefined) {
      query += ' WHERE r.is_completed = ?';
      params.push(options.is_completed);
    }
    
    if (options.today) {
      if (params.length > 0) {
        query += ' AND';
      } else {
        query += ' WHERE';
      }
      query += ' DATE(r.reminder_time) = CURDATE()';
    }
    
    query += ' ORDER BY CASE r.priority WHEN "高" THEN 1 WHEN "中" THEN 2 ELSE 3 END ASC, r.reminder_time ASC';
    
    const [rows] = await db.execute(query, params);
    return rows;
  },

  getById: async (id) => {
    const [rows] = await db.execute(`
      SELECT r.*, c.name as customer_name, c.phone as customer_phone
      FROM reminders r
      LEFT JOIN customers c ON r.customer_id = c.id
      WHERE r.id = ?
    `, [id]);
    return rows[0];
  },

  create: async (reminderData) => {
    const { customer_id, follow_up_id, reminder_time, content, priority } = reminderData;
    const validPriority = VALID_PRIORITIES.includes(priority) ? priority : '中';
    const [result] = await db.execute(`
      INSERT INTO reminders (customer_id, follow_up_id, reminder_time, content, priority)
      VALUES (?, ?, ?, ?, ?)
    `, [
      customer_id ?? null,
      follow_up_id ?? null,
      reminder_time ?? null,
      content ?? null,
      validPriority
    ]);
    return result.insertId;
  },

  update: async (id, reminderData) => {
    const { reminder_time, content, is_completed, priority } = reminderData;
    const [result] = await db.execute(`
      UPDATE reminders 
      SET reminder_time = ?, content = ?, is_completed = ?, 
          priority = ?,
          completed_at = CASE WHEN ? = 1 THEN NOW() ELSE NULL END
      WHERE id = ?
    `, [
      reminder_time ?? null,
      content ?? null,
      is_completed ?? 0,
      priority ?? '中',
      is_completed ?? 0,
      id
    ]);
    return result.affectedRows > 0;
  },

  complete: async (id) => {
    const [result] = await db.execute(`
      UPDATE reminders 
      SET is_completed = 1, completed_at = NOW()
      WHERE id = ?
    `, [id]);
    return result.affectedRows > 0;
  },

  delete: async (id) => {
    const [result] = await db.execute('DELETE FROM reminders WHERE id = ?', [id]);
    return result.affectedRows > 0;
  }
};

module.exports = Reminder;
