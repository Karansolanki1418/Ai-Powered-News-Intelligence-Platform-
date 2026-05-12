const Alert = require('../models/Alert');

// GET /api/alerts — list user alerts
exports.getAlerts = async (req, res, next) => {
  try {
    const alerts = await Alert.find({ user: req.user._id }).sort({ createdAt: -1 }).lean();
    res.json({ alerts });
  } catch (error) {
    next(error);
  }
};

// POST /api/alerts — create alert
exports.createAlert = async (req, res, next) => {
  try {
    const { name, type = 'keyword', value, emailNotify = true } = req.body;
    if (!name || !value) return res.status(400).json({ message: 'Name and value are required' });

    const alert = await Alert.create({
      user: req.user._id,
      name,
      type,
      value,
      emailNotify,
    });
    res.status(201).json({ alert });
  } catch (error) {
    next(error);
  }
};

// PUT /api/alerts/:id — update alert (toggle active, change name/value)
exports.updateAlert = async (req, res, next) => {
  try {
    const alert = await Alert.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!alert) return res.status(404).json({ message: 'Alert not found' });
    res.json({ alert });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/alerts/:id — delete alert
exports.deleteAlert = async (req, res, next) => {
  try {
    const result = await Alert.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!result) return res.status(404).json({ message: 'Alert not found' });
    res.json({ message: 'Alert deleted' });
  } catch (error) {
    next(error);
  }
};

// GET /api/alerts/stats — basic stats
exports.getAlertStats = async (req, res, next) => {
  try {
    const total = await Alert.countDocuments({ user: req.user._id });
    const active = await Alert.countDocuments({ user: req.user._id, isActive: true });
    res.json({ total, active });
  } catch (error) {
    next(error);
  }
};
