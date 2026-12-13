const express = require('express');
const logger = require('./middleware/logger');
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.use(logger);
app.use(express.json());

app.use('/api/clients', require('./routes/clients'));
app.use('/api/attorneys', require('./routes/attorneys'));
app.use('/api/cases', require('./routes/cases'));

app.use((req, res) => res.status(404).json({ error: 'Route not found' }));
app.use(errorHandler);

module.exports = app;
