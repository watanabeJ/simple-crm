const { FollowUp, VALID_RESULTS } = require('../models/FollowUp');
const { Customer, STATUS_MAPPING, TERMINAL_STATUSES } = require('../models/Customer');

const VALID_TYPES = ['电话', '微信', '面谈', '短信'];

const followUpController = {
  getAll: async (req, res) => {
    try {
      const { 
        customer_name, 
        created_after, 
        created_before,
        next_follow_up_after,
        next_follow_up_before,
        type,
        sort_by,
        sort_order
      } = req.query;
      
      const options = {};
      
      if (customer_name) {
        options.customer_name = customer_name;
      }
      
      if (created_after) {
        options.created_after = created_after;
      }
      
      if (created_before) {
        options.created_before = created_before;
      }
      
      if (next_follow_up_after) {
        options.next_follow_up_after = next_follow_up_after;
      }
      
      if (next_follow_up_before) {
        options.next_follow_up_before = next_follow_up_before;
      }
      
      if (type) {
        options.type = type;
      }
      
      if (sort_by) {
        options.sort_by = sort_by;
      }
      
      if (sort_order) {
        options.sort_order = sort_order;
      }
      
      console.log('[跟进记录查询] 参数:', JSON.stringify(options, null, 2));
      
      const followUps = await FollowUp.getAll(options);
      
      console.log('[跟进记录查询] 返回记录数:', followUps.length);
      
      res.json(followUps);
    } catch (error) {
      console.error('获取跟进记录列表失败:', error);
      res.status(500).json({ error: '获取跟进记录列表失败' });
    }
  },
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
      const { customer_id, type, content, next_follow_up, probability_after, follow_result } = req.body;
      
      if (!customer_id || !type || !content) {
        return res.status(400).json({ error: '客户ID、沟通类型和内容不能为空' });
      }
      
      if (!VALID_TYPES.includes(type)) {
        return res.status(400).json({ error: `沟通类型无效，有效值为：${VALID_TYPES.join('、')}` });
      }
      
      if (follow_result && !VALID_RESULTS.includes(follow_result)) {
        return res.status(400).json({ error: `跟进结果无效，有效值为：${VALID_RESULTS.join('、')}` });
      }
      
      const existingCustomer = await Customer.getById(customer_id);
      if (!existingCustomer) {
        return res.status(404).json({ error: '客户不存在' });
      }
      
      if (TERMINAL_STATUSES.includes(existingCustomer.status_name)) {
        return res.status(400).json({ 
          error: `该客户当前状态为"${existingCustomer.status_name}"，无法添加跟进记录` 
        });
      }
      
      const followUpId = await FollowUp.create({
        customer_id,
        type,
        content,
        next_follow_up,
        probability_after,
        follow_result
      });
      
      const customerUpdateData = {
        last_follow_up_time: new Date()
      };
      
      if (next_follow_up) {
        customerUpdateData.next_follow_up_time = next_follow_up;
      }
      
      if (probability_after !== undefined && probability_after !== null) {
        customerUpdateData.probability = probability_after;
      }
      
      if (follow_result && STATUS_MAPPING[follow_result]) {
        const targetStatusName = STATUS_MAPPING[follow_result];
        const targetStatusId = await Customer.getStatusIdByName(targetStatusName);
        if (targetStatusId) {
          customerUpdateData.status_id = targetStatusId;
        }
        
        if (targetStatusName === '已成交') {
          customerUpdateData.probability = 100;
        }
      }
      
      await Customer.updateFollowUpInfo(customer_id, customerUpdateData);
      
      const followUp = await FollowUp.getById(followUpId);
      const updatedCustomer = await Customer.getById(customer_id);
      
      res.status(201).json({
        followUp,
        customer: updatedCustomer,
        message: follow_result 
          ? `跟进记录已创建，客户状态已更新为"${STATUS_MAPPING[follow_result] || '未知'}"`
          : '跟进记录已创建'
      });
    } catch (error) {
      console.error('创建跟进记录失败:', error);
      res.status(500).json({ error: '创建跟进记录失败' });
    }
  },

  update: async (req, res) => {
    try {
      const { id } = req.params;
      const { type, content, next_follow_up, probability_after, follow_result } = req.body;
      
      const existingFollowUp = await FollowUp.getById(id);
      if (!existingFollowUp) {
        return res.status(404).json({ error: '跟进记录不存在' });
      }
      
      if (follow_result && !VALID_RESULTS.includes(follow_result)) {
        return res.status(400).json({ error: `跟进结果无效，有效值为：${VALID_RESULTS.join('、')}` });
      }
      
      const updated = await FollowUp.update(id, {
        type,
        content,
        next_follow_up,
        probability_after,
        follow_result
      });
      
      if (updated) {
        const customerUpdateData = {};
        
        if (next_follow_up !== undefined) {
          customerUpdateData.next_follow_up_time = next_follow_up;
        }
        
        if (probability_after !== undefined && probability_after !== null) {
          customerUpdateData.probability = probability_after;
        }
        
        if (follow_result && STATUS_MAPPING[follow_result]) {
          const targetStatusName = STATUS_MAPPING[follow_result];
          const targetStatusId = await Customer.getStatusIdByName(targetStatusName);
          if (targetStatusId) {
            customerUpdateData.status_id = targetStatusId;
          }
          
          if (targetStatusName === '已成交') {
            customerUpdateData.probability = 100;
          }
        }
        
        if (Object.keys(customerUpdateData).length > 0) {
          await Customer.updateFollowUpInfo(existingFollowUp.customer_id, customerUpdateData);
        }
        
        const followUp = await FollowUp.getById(id);
        const updatedCustomer = await Customer.getById(existingFollowUp.customer_id);
        
        res.json({
          followUp,
          customer: updatedCustomer
        });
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
