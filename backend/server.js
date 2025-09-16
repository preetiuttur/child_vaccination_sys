require('dotenv').config();
const express = require('express');
const cors = require('cors');
const app = express();

const authRoutes = require('./routes/auth');
const childRoutes = require('./routes/children');
const vaccineRoutes = require('./routes/vaccines');
const scheduleRoutes = require('./routes/schedules');

app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));


app.use('/api/auth', authRoutes);
app.use('/api/children', childRoutes);
app.use('/api/vaccines', vaccineRoutes);
app.use('/api/schedules', scheduleRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
