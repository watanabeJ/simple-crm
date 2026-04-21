const db = require('../config/database');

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
    
    query += ' ORDER BY r.reminder_time ASC';
    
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
    const { customer_id, follow_up_id, reminder_time, content } = reminderData;
    const [result] = await db.execute(`
      INSERT INTO reminders (customer_id, follow_up_id, reminder_time, content)
      VALUES (?, ?, ?, ?)
    `, [
      customer_id ?? null,
      follow_up_id ?? null,
      reminder_time ?? null,
      content ?? null
    ]);
    return result.insertId;
  },

  update: async (id, reminderData) => {
    const { reminder_time, content, is_completed } = reminderData;
    const [result] = await db.execute(`
      UPDATE reminders 
      SET reminder_time = ?, content = ?, is_completed = ?, 
          completed_at = CASE WHEN ? = 1 THEN NOW() ELSE NULL END
      WHERE id = ?
    `, [
      reminder_time ?? null,
      content ?? null,
      is_completed ?? 0,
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
