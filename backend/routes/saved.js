const router = require('express').Router();
const auth = require('../middleware/auth');
const {
  getSaved, saveArticle, unsaveArticle, checkSaved, getCollections,
} = require('../controllers/savedController');

router.use(auth);
router.get('/', getSaved);
router.get('/collections', getCollections);
router.get('/check/:articleId', checkSaved);
router.post('/', saveArticle);
router.delete('/:articleId', unsaveArticle);

module.exports = router;
