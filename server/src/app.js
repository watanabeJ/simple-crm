const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const customerRoutes = require('./routes/customers');
const followUpRoutes = require('./routes/followUps');
const reminderRoutes = require('./routes/reminders');
const statusRoutes = require('./routes/statuses');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

app.use('/api/customers', customerRoutes);
app.use('/api/follow-ups', followUpRoutes);
app.use('/api/reminders', reminderRoutes);
app.use('/api/statuses', statusRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'CRM API 服务正常运行' });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: '服务器内部错误' });
});

app.listen(PORT, () => {
  console.log(`CRM API 服务器运行在端口 ${PORT}`);
});

module.exports = app;
