const db = require('../config/database');

const STATUS_MAPPING = {
  '继续跟进': '跟进中',
  '已预约看房': '已预约看房',
  '已成交': '已成交',
  '无意向': '已流失',
  '需要再考虑': '意向客户'
};

const TERMINAL_STATUSES = ['已成交', '已流失'];

let useNewFields = true;
let useIsActiveField = true;

const Customer = {
  getAll: async (options = {}) => {
    let query = `
      SELECT c.*, cs.name as status_name, cs.color as status_color 
      FROM customers c 
      LEFT JOIN customer_statuses cs ON c.status_id = cs.id
    `;
    const params = [];
    const conditions = [];
    
    if (options.status_id) {
      conditions.push('c.status_id = ?');
      params.push(options.status_id);
    }
    
    if (options.exclude_terminal === 'true') {
      conditions.push('(cs.name IS NULL OR cs.name NOT IN ("已成交", "已流失"))');
    }
    
    if (options.min_probability !== undefined && options.min_probability !== '') {
      conditions.push('c.probability >= ?');
      params.push(parseInt(options.min_probability));
    }
    
    if (options.max_probability !== undefined && options.max_probability !== '') {
      conditions.push('c.probability <= ?');
      params.push(parseInt(options.max_probability));
    }
    
    if (options.updated_after) {
      conditions.push('DATE(c.updated_at) >= DATE(?)');
      params.push(options.updated_after);
    }
    
    if (options.updated_before) {
      conditions.push('DATE(c.updated_at) <= DATE(?)');
      params.push(options.updated_before);
    }
    
    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }
    
    const sortField = options.sort_by || 'updated_at';
    const sortOrder = options.sort_order === 'asc' ? 'ASC' : 'DESC';
    
    const validSortFields = ['updated_at', 'created_at', 'probability', 'name'];
    const finalSortField = validSortFields.includes(sortField) ? sortField : 'updated_at';
    
    query += ` ORDER BY c.${finalSortField} ${sortOrder}`;
    
    const [rows] = await db.execute(query, params);
    return rows;
  },

  getById: async (id) => {
    const [rows] = await db.execute(`
      SELECT c.*, cs.name as status_name, cs.color as status_color 
      FROM customers c 
      LEFT JOIN customer_statuses cs ON c.status_id = cs.id
      WHERE c.id = ?
    `, [id]);
    return rows[0];
  },

  create: async (customerData) => {
    const { name, phone, email, source, status_id, budget, requirement, probability } = customerData;
    const [result] = await db.execute(`
      INSERT INTO customers (name, phone, email, source, status_id, budget, requirement, probability)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      name ?? null,
      phone ?? null,
      email ?? null,
      source ?? null,
      status_id ?? null,
      budget ?? null,
      requirement ?? null,
      probability ?? 50
    ]);
    return result.insertId;
  },

  update: async (id, customerData) => {
    const { name, phone, email, source, status_id, budget, requirement, probability, last_follow_up_time, next_follow_up_time } = customerData;
    
    if (useNewFields && (last_follow_up_time !== undefined || next_follow_up_time !== undefined)) {
      try {
        const [result] = await db.execute(`
          UPDATE customers 
          SET name = ?, phone = ?, email = ?, source = ?, status_id = ?, budget = ?, requirement = ?, probability = ?,
              last_follow_up_time = ?, next_follow_up_time = ?
          WHERE id = ?
        `, [
          name ?? null,
          phone ?? null,
          email ?? null,
          source ?? null,
          status_id ?? null,
          budget ?? null,
          requirement ?? null,
          probability ?? 50,
          last_follow_up_time ?? null,
          next_follow_up_time ?? null,
          id
        ]);
        return result.affectedRows > 0;
      } catch (error) {
        if (error.code === 'ER_BAD_FIELD_ERROR' || error.errno === 1054) {
          console.warn('字段 last_follow_up_time 或 next_follow_up_time 不存在，切换到兼容模式');
          useNewFields = false;
        } else {
          throw error;
        }
      }
    }
    
    const [result] = await db.execute(`
      UPDATE customers 
      SET name = ?, phone = ?, email = ?, source = ?, status_id = ?, budget = ?, requirement = ?, probability = ?
      WHERE id = ?
    `, [
      name ?? null,
      phone ?? null,
      email ?? null,
      source ?? null,
      status_id ?? null,
      budget ?? null,
      requirement ?? null,
      probability ?? 50,
      id
    ]);
    return result.affectedRows > 0;
  },

  updateFollowUpInfo: async (id, updateData) => {
    const { last_follow_up_time, next_follow_up_time, status_id, probability } = updateData;
    
    const fields = [];
    const values = [];
    
    if (probability !== undefined) {
      fields.push('probability = ?');
      values.push(probability);
    }
    
    if (status_id !== undefined) {
      fields.push('status_id = ?');
      values.push(status_id);
    }
    
    if (useNewFields) {
      if (last_follow_up_time !== undefined) {
        fields.push('last_follow_up_time = ?');
        values.push(last_follow_up_time);
      }
      
      if (next_follow_up_time !== undefined) {
        fields.push('next_follow_up_time = ?');
        values.push(next_follow_up_time);
      }
    }
    
    if (fields.length === 0) {
      return false;
    }
    
    values.push(id);
    
    if (useNewFields && (fields.includes('last_follow_up_time = ?') || fields.includes('next_follow_up_time = ?'))) {
      try {
        const [result] = await db.execute(`
          UPDATE customers SET ${fields.join(', ')} WHERE id = ?
        `, values);
        return result.affectedRows > 0;
      } catch (error) {
        if (error.code === 'ER_BAD_FIELD_ERROR' || error.errno === 1054) {
          console.warn('字段 last_follow_up_time 或 next_follow_up_time 不存在，切换到兼容模式');
          useNewFields = false;
          
          const newFields = fields.filter(f => 
            f !== 'last_follow_up_time = ?' && f !== 'next_follow_up_time = ?'
          );
          
          if (newFields.length === 0) {
            return false;
          }
          
          const newValues = values.slice(0, newFields.length);
          newValues.push(id);
          
          const [fallbackResult] = await db.execute(`
            UPDATE customers SET ${newFields.join(', ')} WHERE id = ?
          `, newValues);
          return fallbackResult.affectedRows > 0;
        } else {
          throw error;
        }
      }
    }
    
    const [result] = await db.execute(`
      UPDATE customers SET ${fields.join(', ')} WHERE id = ?
    `, values);
    
    return result.affectedRows > 0;
  },

  delete: async (id) => {
    const [result] = await db.execute('DELETE FROM customers WHERE id = ?', [id]);
    return result.affectedRows > 0;
  },

  getTodayFollowUps: async () => {
    if (useNewFields) {
      try {
        const [rows] = await db.execute(`
          SELECT DISTINCT c.*, cs.name as status_name, cs.color as status_color
          FROM customers c
          LEFT JOIN customer_statuses cs ON c.status_id = cs.id
          WHERE (cs.name IS NULL OR cs.name NOT IN ('已成交', '已流失'))
          AND (
            c.last_follow_up_time IS NULL 
            OR DATE(c.last_follow_up_time) < CURDATE()
            OR EXISTS (
              SELECT 1 FROM reminders r
              WHERE r.customer_id = c.id 
              AND r.is_completed = 0
              AND DATE(r.reminder_time) <= CURDATE()
            )
          )
          ORDER BY 
            CASE 
              WHEN c.last_follow_up_time IS NULL THEN 0 
              ELSE 1 
            END ASC,
            c.last_follow_up_time ASC,
            c.created_at ASC
        `);
        return rows;
      } catch (error) {
        if (error.code === 'ER_BAD_FIELD_ERROR' || error.errno === 1054) {
          console.warn('字段 last_follow_up_time 不存在，切换到兼容模式');
          useNewFields = false;
        } else {
          throw error;
        }
      }
    }
    
    const [rows] = await db.execute(`
      SELECT DISTINCT c.*, cs.name as status_name, cs.color as status_color
      FROM customers c
      LEFT JOIN customer_statuses cs ON c.status_id = cs.id
      WHERE (cs.name IS NULL OR cs.name NOT IN ('已成交', '已流失'))
      AND NOT EXISTS (
        SELECT 1 FROM follow_ups f 
        WHERE f.customer_id = c.id 
        AND DATE(f.created_at) = CURDATE()
      )
      ORDER BY c.created_at ASC
    `);
    return rows;
  },

  getStatusIdByName: async (statusName) => {
    const [rows] = await db.execute(`
      SELECT id FROM customer_statuses WHERE name = ? LIMIT 1
    `, [statusName]);
    return rows[0]?.id || null;
  },

  getStatusNameById: async (statusId) => {
    if (!statusId) return null;
    const [rows] = await db.execute(`
      SELECT name FROM customer_statuses WHERE id = ? LIMIT 1
    `, [statusId]);
    return rows[0]?.name || null;
  },

  getStats: async () => {
    const [totalRows] = await db.execute(`
      SELECT COUNT(*) as count FROM customers
    `);
    
    const [closedRows] = await db.execute(`
      SELECT COUNT(*) as count FROM customers c
      LEFT JOIN customer_statuses cs ON c.status_id = cs.id
      WHERE cs.name = '已成交'
    `);
    
    let todayFollowUpsCount = 0;
    
    if (useNewFields) {
      try {
        const [todayFollowUpRows] = await db.execute(`
          SELECT COUNT(DISTINCT c.id) as count
          FROM customers c
          LEFT JOIN customer_statuses cs ON c.status_id = cs.id
          WHERE (cs.name IS NULL OR cs.name NOT IN ('已成交', '已流失'))
          AND (
            c.last_follow_up_time IS NULL 
            OR DATE(c.last_follow_up_time) < CURDATE()
            OR EXISTS (
              SELECT 1 FROM reminders r
              WHERE r.customer_id = c.id 
              AND r.is_completed = 0
              AND DATE(r.reminder_time) <= CURDATE()
            )
          )
        `);
        todayFollowUpsCount = todayFollowUpRows[0].count || 0;
      } catch (error) {
        if (error.code === 'ER_BAD_FIELD_ERROR' || error.errno === 1054) {
          console.warn('字段 last_follow_up_time 不存在，切换到兼容模式');
          useNewFields = false;
          
          const [fallbackRows] = await db.execute(`
            SELECT COUNT(DISTINCT c.id) as count
            FROM customers c
            LEFT JOIN customer_statuses cs ON c.status_id = cs.id
            WHERE (cs.name IS NULL OR cs.name NOT IN ('已成交', '已流失'))
            AND NOT EXISTS (
              SELECT 1 FROM follow_ups f 
              WHERE f.customer_id = c.id 
              AND DATE(f.created_at) = CURDATE()
            )
          `);
          todayFollowUpsCount = fallbackRows[0].count || 0;
        } else {
          throw error;
        }
      }
    } else {
      const [fallbackRows] = await db.execute(`
        SELECT COUNT(DISTINCT c.id) as count
        FROM customers c
        LEFT JOIN customer_statuses cs ON c.status_id = cs.id
        WHERE (cs.name IS NULL OR cs.name NOT IN ('已成交', '已流失'))
        AND NOT EXISTS (
          SELECT 1 FROM follow_ups f 
          WHERE f.customer_id = c.id 
          AND DATE(f.created_at) = CURDATE()
        )
      `);
      todayFollowUpsCount = fallbackRows[0].count || 0;
    }
    
    const [pendingRemindersRows] = await db.execute(`
      SELECT COUNT(*) as count FROM reminders 
      WHERE is_completed = 0
      AND DATE(reminder_time) <= CURDATE()
    `);
    
    return {
      totalCustomers: totalRows[0].count || 0,
      closedDeals: closedRows[0].count || 0,
      todayFollowUps: todayFollowUpsCount,
      pendingReminders: pendingRemindersRows[0].count || 0
    };
  },

  getStatusDistribution: async () => {
    if (useIsActiveField) {
      try {
        const [rows] = await db.execute(`
          SELECT cs.id as status_id, cs.name as status_name, cs.color, COUNT(c.id) as count
          FROM customer_statuses cs
          LEFT JOIN customers c ON cs.id = c.status_id
          WHERE cs.is_active = 1
          GROUP BY cs.id, cs.name, cs.color, cs.sort_order
          ORDER BY cs.sort_order
        `);
        return rows;
      } catch (error) {
        if (error.code === 'ER_BAD_FIELD_ERROR' || error.errno === 1054) {
          console.warn('字段 is_active 不存在，切换到兼容模式');
          useIsActiveField = false;
        } else {
          throw error;
        }
      }
    }
    
    const [rows] = await db.execute(`
      SELECT cs.id as status_id, cs.name as status_name, cs.color, COUNT(c.id) as count
      FROM customer_statuses cs
      LEFT JOIN customers c ON cs.id = c.status_id
      GROUP BY cs.id, cs.name, cs.color
      ORDER BY cs.sort_order
    `);
    return rows;
  }
};

module.exports = {
  Customer,
  STATUS_MAPPING,
  TERMINAL_STATUSES
};
