const router = require('express').Router();
const auth = require('../middleware/auth');
const {
  getAlerts, createAlert, updateAlert, deleteAlert, getAlertStats,
} = require('../controllers/alertController');

router.use(auth);
router.get('/', getAlerts);
router.get('/stats', getAlertStats);
router.post('/', createAlert);
router.put('/:id', updateAlert);
router.delete('/:id', deleteAlert);

module.exports = router;
