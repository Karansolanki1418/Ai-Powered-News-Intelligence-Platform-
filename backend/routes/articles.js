const router = require('express').Router();
const {
  getArticles,
  getArticleById,
  getLatestArticles,
  getCategories,
  getSources,
} = require('../controllers/articleController');

router.get('/', getArticles);
router.get('/latest', getLatestArticles);
router.get('/categories', getCategories);
router.get('/sources', getSources);
router.get('/:id', getArticleById);

module.exports = router;
