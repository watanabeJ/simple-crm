const Status = require('../models/Status');

const statusController = {
  getAll: async (req, res) => {
    try {
      const statuses = await Status.getAll();
      res.json(statuses);
    } catch (error) {
      console.error('获取客户状态失败:', error);
      res.status(500).json({ error: '获取客户状态失败' });
    }
  },

  getById: async (req, res) => {
    try {
      const { id } = req.params;
      const status = await Status.getById(id);
      
      if (!status) {
        return res.status(404).json({ error: '客户状态不存在' });
      }
      
      res.json(status);
    } catch (error) {
      console.error('获取客户状态失败:', error);
      res.status(500).json({ error: '获取客户状态失败' });
    }
  }
};

module.exports = statusController;
