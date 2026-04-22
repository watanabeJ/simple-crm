const Reminder = require('../models/Reminder');

const reminderController = {
  getAll: async (req, res) => {
    try {
      const { is_completed, today } = req.query;
      const options = {};
      
      if (is_completed !== undefined) {
        options.is_completed = is_completed === 'true' ? 1 : 0;
      }
      
      if (today === 'true') {
        options.today = true;
      }
      
      const reminders = await Reminder.getAll(options);
      res.json(reminders);
    } catch (error) {
      console.error('获取提醒列表失败:', error);
      res.status(500).json({ error: '获取提醒列表失败' });
    }
  },

  getById: async (req, res) => {
    try {
      const { id } = req.params;
      const reminder = await Reminder.getById(id);
      
      if (!reminder) {
        return res.status(404).json({ error: '提醒不存在' });
      }
      
      res.json(reminder);
    } catch (error) {
      console.error('获取提醒失败:', error);
      res.status(500).json({ error: '获取提醒失败' });
    }
  },

  create: async (req, res) => {
    try {
      const { customer_id, follow_up_id, reminder_time, content } = req.body;
      
      if (!customer_id || !reminder_time) {
        return res.status(400).json({ error: '客户ID和提醒时间不能为空' });
      }
      
      const reminderId = await Reminder.create({
        customer_id,
        follow_up_id,
        reminder_time,
        content
      });
      
      const reminder = await Reminder.getById(reminderId);
      res.status(201).json(reminder);
    } catch (error) {
      console.error('创建提醒失败:', error);
      res.status(500).json({ error: '创建提醒失败' });
    }
  },

  update: async (req, res) => {
    try {
      const { id } = req.params;
      const { reminder_time, content, is_completed } = req.body;
      
      const existingReminder = await Reminder.getById(id);
      if (!existingReminder) {
        return res.status(404).json({ error: '提醒不存在' });
      }
      
      const updated = await Reminder.update(id, {
        reminder_time,
        content,
        is_completed
      });
      
      if (updated) {
        const reminder = await Reminder.getById(id);
        res.json(reminder);
      } else {
        res.status(500).json({ error: '更新提醒失败' });
      }
    } catch (error) {
      console.error('更新提醒失败:', error);
      res.status(500).json({ error: '更新提醒失败' });
    }
  },

  complete: async (req, res) => {
    try {
      const { id } = req.params;
      
      const existingReminder = await Reminder.getById(id);
      if (!existingReminder) {
        return res.status(404).json({ error: '提醒不存在' });
      }
      
      const completed = await Reminder.complete(id);
      
      if (completed) {
        const reminder = await Reminder.getById(id);
        res.json(reminder);
      } else {
        res.status(500).json({ error: '完成提醒失败' });
      }
    } catch (error) {
      console.error('完成提醒失败:', error);
      res.status(500).json({ error: '完成提醒失败' });
    }
  },

  delete: async (req, res) => {
    try {
      const { id } = req.params;
      
      const existingReminder = await Reminder.getById(id);
      if (!existingReminder) {
        return res.status(404).json({ error: '提醒不存在' });
      }
      
      const deleted = await Reminder.delete(id);
      
      if (deleted) {
        res.json({ message: '提醒已删除' });
      } else {
        res.status(500).json({ error: '删除提醒失败' });
      }
    } catch (error) {
      console.error('删除提醒失败:', error);
      res.status(500).json({ error: '删除提醒失败' });
    }
  }
};

module.exports = reminderController;
