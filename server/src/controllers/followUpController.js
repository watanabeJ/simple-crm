const FollowUp = require('../models/FollowUp');
const Customer = require('../models/Customer');
const Reminder = require('../models/Reminder');

const VALID_TYPES = ['电话', '微信', '面谈', '短信'];

const followUpController = {
  getByCustomerId: async (req, res) => {
    try {
      const { customer_id } = req.params;
      const followUps = await FollowUp.getAllByCustomerId(customer_id);
      res.json(followUps);
    } catch (error) {
      console.error('获取跟进记录失败:', error);
      res.status(500).json({ error: '获取跟进记录失败' });
    }
  },

  getById: async (req, res) => {
    try {
      const { id } = req.params;
      const followUp = await FollowUp.getById(id);
      
      if (!followUp) {
        return res.status(404).json({ error: '跟进记录不存在' });
      }
      
      res.json(followUp);
    } catch (error) {
      console.error('获取跟进记录失败:', error);
      res.status(500).json({ error: '获取跟进记录失败' });
    }
  },

  create: async (req, res) => {
    try {
      const { customer_id, type, content, next_follow_up, probability_after } = req.body;
      
      if (!customer_id || !type || !content) {
        return res.status(400).json({ error: '客户ID、沟通类型和内容不能为空' });
      }
      
      if (!VALID_TYPES.includes(type)) {
        return res.status(400).json({ error: `沟通类型无效，有效值为：${VALID_TYPES.join('、')}` });
      }
      
      const existingCustomer = await Customer.getById(customer_id);
      if (!existingCustomer) {
        return res.status(404).json({ error: '客户不存在' });
      }
      
      const followUpId = await FollowUp.create({
        customer_id,
        type,
        content,
        next_follow_up,
        probability_after
      });
      
      if (probability_after !== undefined && probability_after !== null) {
        await Customer.update(customer_id, {
          ...existingCustomer,
          probability: probability_after
        });
      }
      
      if (next_follow_up) {
        await Reminder.create({
          customer_id,
          follow_up_id: followUpId,
          reminder_time: next_follow_up,
          content: `跟进提醒：${content.substring(0, 50)}...`
        });
      }
      
      const followUp = await FollowUp.getById(followUpId);
      res.status(201).json(followUp);
    } catch (error) {
      console.error('创建跟进记录失败:', error);
      res.status(500).json({ error: '创建跟进记录失败' });
    }
  },

  update: async (req, res) => {
    try {
      const { id } = req.params;
      const { type, content, next_follow_up, probability_after } = req.body;
      
      const existingFollowUp = await FollowUp.getById(id);
      if (!existingFollowUp) {
        return res.status(404).json({ error: '跟进记录不存在' });
      }
      
      const updated = await FollowUp.update(id, {
        type,
        content,
        next_follow_up,
        probability_after
      });
      
      if (updated) {
        if (probability_after !== undefined && probability_after !== null) {
          const customer = await Customer.getById(existingFollowUp.customer_id);
          if (customer) {
            await Customer.update(existingFollowUp.customer_id, {
              ...customer,
              probability: probability_after
            });
          }
        }
        
        const followUp = await FollowUp.getById(id);
        res.json(followUp);
      } else {
        res.status(500).json({ error: '更新跟进记录失败' });
      }
    } catch (error) {
      console.error('更新跟进记录失败:', error);
      res.status(500).json({ error: '更新跟进记录失败' });
    }
  },

  delete: async (req, res) => {
    try {
      const { id } = req.params;
      
      const existingFollowUp = await FollowUp.getById(id);
      if (!existingFollowUp) {
        return res.status(404).json({ error: '跟进记录不存在' });
      }
      
      const deleted = await FollowUp.delete(id);
      
      if (deleted) {
        res.json({ message: '跟进记录已删除' });
      } else {
        res.status(500).json({ error: '删除跟进记录失败' });
      }
    } catch (error) {
      console.error('删除跟进记录失败:', error);
      res.status(500).json({ error: '删除跟进记录失败' });
    }
  }
};

module.exports = followUpController;
