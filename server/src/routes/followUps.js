const express = require('express');
const router = express.Router();
const followUpController = require('../controllers/followUpController');

router.get('/', followUpController.getAll);
router.get('/customer/:customer_id', followUpController.getByCustomerId);
router.get('/:id', followUpController.getById);
router.post('/', followUpController.create);
router.put('/:id', followUpController.update);
router.delete('/:id', followUpController.delete);

module.exports = router;
