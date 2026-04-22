const db = require('../config/database');

const VALID_PRIORITIES = ['高', '中', '低'];

let usePriorityField = true;

const Reminder = {
  getAll: async (options = {}) => {
    let query = `
      SELECT r.*, c.name as customer_name, c.phone as customer_phone
      FROM reminders r
      LEFT JOIN customers c ON r.customer_id = c.id
    `;
    const params = [];
    const conditions = [];
    
    if (options.is_completed !== undefined) {
      conditions.push('r.is_completed = ?');
      params.push(options.is_completed);
    }
    
    if (options.today) {
      conditions.push('DATE(r.reminder_time) = CURDATE()');
    }
    
    if (options.reminder_date) {
      conditions.push('DATE(r.reminder_time) = DATE(?)');
      params.push(options.reminder_date);
    }
    
    if (options.reminder_after) {
      conditions.push('DATE(r.reminder_time) >= DATE(?)');
      params.push(options.reminder_after);
    }
    
    if (options.reminder_before) {
      conditions.push('DATE(r.reminder_time) <= DATE(?)');
      params.push(options.reminder_before);
    }
    
    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }
    
    if (usePriorityField) {
      try {
        query += ' ORDER BY CASE r.priority WHEN "高" THEN 1 WHEN "中" THEN 2 ELSE 3 END ASC, r.reminder_time ASC';
        const [rows] = await db.execute(query, params);
        return rows;
      } catch (error) {
        if (error.code === 'ER_BAD_FIELD_ERROR' || error.errno === 1054) {
          console.warn('字段 priority 不存在，切换到兼容模式');
          usePriorityField = false;
        } else {
          throw error;
        }
      }
    }
    
    const fallbackQuery = query.split(' ORDER BY ')[0] + ' ORDER BY r.reminder_time ASC';
    const [rows] = await db.execute(fallbackQuery, params);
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
    
    if (usePriorityField && priority) {
      try {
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
      } catch (error) {
        if (error.code === 'ER_BAD_FIELD_ERROR' || error.errno === 1054) {
          console.warn('字段 priority 不存在，切换到兼容模式');
          usePriorityField = false;
        } else {
          throw error;
        }
      }
    }
    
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
    const { reminder_time, content, is_completed, priority } = reminderData;
    
    if (usePriorityField && priority !== undefined) {
      try {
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
      } catch (error) {
        if (error.code === 'ER_BAD_FIELD_ERROR' || error.errno === 1054) {
          console.warn('字段 priority 不存在，切换到兼容模式');
          usePriorityField = false;
        } else {
          throw error;
        }
      }
    }
    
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
