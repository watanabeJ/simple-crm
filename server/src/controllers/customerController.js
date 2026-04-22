const { Customer, TERMINAL_STATUSES } = require('../models/Customer');

const customerController = {
  getAll: async (req, res) => {
    try {
      const { status_id } = req.query;
      const options = {};
      
      if (status_id) {
        options.status_id = status_id;
      }
      
      const customers = await Customer.getAll(options);
      res.json(customers);
    } catch (error) {
      console.error('获取客户列表失败:', error);
      res.status(500).json({ error: '获取客户列表失败' });
    }
  },

  getById: async (req, res) => {
    try {
      const { id } = req.params;
      const customer = await Customer.getById(id);
      
      if (!customer) {
        return res.status(404).json({ error: '客户不存在' });
      }
      
      res.json(customer);
    } catch (error) {
      console.error('获取客户信息失败:', error);
      res.status(500).json({ error: '获取客户信息失败' });
    }
  },

  create: async (req, res) => {
    try {
      const { name, phone, email, source, status_id, budget, requirement, probability } = req.body;
      
      if (!name) {
        return res.status(400).json({ error: '客户姓名不能为空' });
      }
      
      const customerId = await Customer.create({
        name,
        phone,
        email,
        source,
        status_id,
        budget,
        requirement,
        probability
      });
      
      const customer = await Customer.getById(customerId);
      res.status(201).json(customer);
    } catch (error) {
      console.error('创建客户失败:', error);
      res.status(500).json({ error: '创建客户失败' });
    }
  },

  update: async (req, res) => {
    try {
      const { id } = req.params;
      let { name, phone, email, source, status_id, budget, requirement, probability } = req.body;
      
      const existingCustomer = await Customer.getById(id);
      if (!existingCustomer) {
        return res.status(404).json({ error: '客户不存在' });
      }
      
      if (status_id !== undefined && status_id !== null) {
        const statusName = await Customer.getStatusNameById(status_id);
        if (statusName === '已成交') {
          probability = 100;
        }
      }
      
      const updated = await Customer.update(id, {
        name,
        phone,
        email,
        source,
        status_id,
        budget,
        requirement,
        probability
      });
      
      if (updated) {
        const customer = await Customer.getById(id);
        res.json(customer);
      } else {
        res.status(500).json({ error: '更新客户失败' });
      }
    } catch (error) {
      console.error('更新客户失败:', error);
      res.status(500).json({ error: '更新客户失败' });
    }
  },

  delete: async (req, res) => {
    try {
      const { id } = req.params;
      
      const existingCustomer = await Customer.getById(id);
      if (!existingCustomer) {
        return res.status(404).json({ error: '客户不存在' });
      }
      
      const deleted = await Customer.delete(id);
      
      if (deleted) {
        res.json({ message: '客户已删除' });
      } else {
        res.status(500).json({ error: '删除客户失败' });
      }
    } catch (error) {
      console.error('删除客户失败:', error);
      res.status(500).json({ error: '删除客户失败' });
    }
  },

  getTodayFollowUps: async (req, res) => {
    try {
      const customers = await Customer.getTodayFollowUps();
      res.json(customers);
    } catch (error) {
      console.error('获取今日跟进客户失败:', error);
      res.status(500).json({ error: '获取今日跟进客户失败' });
    }
  }
};

module.exports = customerController;
