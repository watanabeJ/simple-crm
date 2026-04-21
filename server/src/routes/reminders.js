const express = require('express');
const router = express.Router();
const reminderController = require('../controllers/reminderController');

router.get('/', reminderController.getAll);
router.get('/:id', reminderController.getById);
router.post('/', reminderController.create);
router.put('/:id', reminderController.update);
router.put('/:id/complete', reminderController.complete);
router.delete('/:id', reminderController.delete);

module.exports = router;
