const router = require('express').Router();
const {
  register, login, getProfile, updateProfile, changePassword, updatePreferences, uploadAvatar
} = require('../controllers/authController');
const auth = require('../middleware/auth');
const upload = require('../middleware/upload');
const { validateRegister, validateLogin, validateUpdateProfile } = require('../validations/authValidation');
const { authLimiter } = require('../middleware/rateLimiter');

router.post('/register', authLimiter, validateRegister, register);
router.post('/login', authLimiter, validateLogin, login);
router.get('/profile', auth, getProfile);
router.put('/profile', auth, validateUpdateProfile, updateProfile);
router.put('/password', auth, changePassword);
router.put('/preferences', auth, updatePreferences);
router.post('/avatar', auth, upload.single('avatar'), uploadAvatar);

module.exports = router;
