const express = require('express');
const router = express.Router();
const statusController = require('../controllers/statusController');

router.get('/', statusController.getAll);
router.get('/:id', statusController.getById);

module.exports = router;
