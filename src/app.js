const express = require('express');

const authRoutes = require('./routes/auth');
const enquiryRoutes = require('./routes/enquiries');

const app = express();

app.use(express.json());

app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.use('/api/auth', authRoutes);
app.use('/api/enquiries', enquiryRoutes);

app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// bad JSON body etc.
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON body' });
  }
  console.error(err);
  res.status(500).json({ message: 'Something went wrong' });
});

module.exports = app;
