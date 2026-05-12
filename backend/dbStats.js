require('dotenv').config();
const connectDB = require('./config/db');
const Article = require('./models/Article');

connectDB().then(async () => {
  const total = await Article.countDocuments();
  const aiDone = await Article.countDocuments({ aiProcessed: true });
  const unproc = await Article.countDocuments({ aiProcessed: false });

  const cats = await Article.aggregate([
    { $group: { _id: '$category', count: { $sum: 1 } } },
    { $sort: { count: -1 } }
  ]);

  const sentiments = await Article.aggregate([
    { $match: { aiProcessed: true } },
    { $group: { _id: '$sentiment', count: { $sum: 1 } } }
  ]);

  const newest = await Article.find({ aiProcessed: true })
    .sort({ publishedAt: -1 })
    .limit(5)
    .select('title category sentiment publishedAt source');

  console.log('\n====== DB STATUS ======');
  console.log('Total articles :', total);
  console.log('AI processed   :', aiDone);
  console.log('Unprocessed    :', unproc);
  console.log('\n--- Categories ---');
  cats.forEach(c => console.log(' ', c._id, ':', c.count));
  console.log('\n--- Sentiments ---');
  sentiments.forEach(s => console.log(' ', s._id, ':', s.count));
  console.log('\n--- 5 Latest Articles ---');
  newest.forEach(a => console.log(
    ' [' + a.category + ']', a.title.slice(0, 55), '|', a.sentiment, '|', a.source
  ));
  console.log('=======================\n');
  process.exit(0);
}).catch(e => { console.error(e.message); process.exit(1); });
