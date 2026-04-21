const db = require('../config/database');

const Customer = {
  getAll: async (options = {}) => {
    let query = `
      SELECT c.*, cs.name as status_name, cs.color as status_color 
      FROM customers c 
      LEFT JOIN customer_statuses cs ON c.status_id = cs.id
    `;
    const params = [];
    
    if (options.status_id) {
      query += ' WHERE c.status_id = ?';
      params.push(options.status_id);
    }
    
    query += ' ORDER BY c.updated_at DESC';
    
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
    const { name, phone, email, source, status_id, budget, requirement, probability } = customerData;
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

  delete: async (id) => {
    const [result] = await db.execute('DELETE FROM customers WHERE id = ?', [id]);
    return result.affectedRows > 0;
  },

  getTodayFollowUps: async () => {
    const [rows] = await db.execute(`
      SELECT DISTINCT c.*, cs.name as status_name, cs.color as status_color,
             (SELECT f.next_follow_up FROM follow_ups f 
              WHERE f.customer_id = c.id 
              ORDER BY f.next_follow_up ASC LIMIT 1) as next_follow_up,
             (SELECT f.id FROM follow_ups f 
              WHERE f.customer_id = c.id 
              ORDER BY f.next_follow_up ASC LIMIT 1) as follow_up_id
      FROM customers c
      LEFT JOIN customer_statuses cs ON c.status_id = cs.id
      WHERE EXISTS (
        SELECT 1 FROM follow_ups f 
        WHERE f.customer_id = c.id 
        AND (DATE(f.next_follow_up) = CURDATE() OR DATE(f.next_follow_up) < CURDATE())
      )
      ORDER BY (SELECT f.next_follow_up FROM follow_ups f 
                WHERE f.customer_id = c.id 
                ORDER BY f.next_follow_up ASC LIMIT 1) ASC
    `);
    return rows;
  }
};

module.exports = Customer;
