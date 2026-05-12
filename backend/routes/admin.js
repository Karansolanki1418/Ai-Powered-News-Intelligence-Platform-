const router = require('express').Router();
const auth = require('../middleware/auth');
const adminGuard = require('../middleware/adminGuard');
const {
  getUsers, updateUser, deleteUser, getOverview, getContent, deleteContent,
} = require('../controllers/adminController');

router.use(auth, adminGuard);
router.get('/overview', getOverview);
router.get('/users', getUsers);
router.put('/users/:id', updateUser);
router.delete('/users/:id', deleteUser);
router.get('/content', getContent);
router.delete('/content/:id', deleteContent);

module.exports = router;
