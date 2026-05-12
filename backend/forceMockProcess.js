require('dotenv').config();
const connectDB = require('./config/db');
const Article = require('./models/Article');

const POSITIVE = ['growth','success','breakthrough','improve','gain','surge','innovation',
  'advance','launch','boost','record','profit','rises','wins','expands','leads',
  'beats','exceeds','strong','robust','bullish','optimistic','approve','partnership'];
const NEGATIVE = ['crash','decline','fail','crisis','risk','loss','drop','threat',
  'concern','warning','volatility','ban','layoff','falls','slumps','cuts','drops',
  'lawsuit','breach','hack','recall','delays','downgrade','bearish','shortage'];

const INSIGHTS = {
  'Technology': [
    'Enterprise buyer adoption curves indicate continued platform consolidation.',
    'Developer ecosystem metrics remain healthy with active open-source contributions.',
    'Regulatory landscape may influence deployment timelines in key markets.',
    'Key competitors are monitoring this development for strategic counter-moves.',
    'Long-term infrastructure investment decisions may hinge on this trajectory.',
  ],
  'Finance & Markets': [
    'Institutional positioning expected to shift based on this report.',
    'Market sentiment indicators signal near-term momentum in this sector.',
    'Portfolio risk models should be rebalanced to reflect this sector shift.',
    'Central bank policy alignment will be a critical macro determinant.',
    'Retail investor flows typically follow institutional patterns with a 2-week lag.',
  ],
  'AI & Robotics': [
    'Foundation model capabilities align with analyst roadmap projections for 2026.',
    'Enterprise AI procurement cycles are accelerating across Fortune 500 cohorts.',
    'Compute and chip supply constraints remain a critical bottleneck.',
    'Global regulatory scrutiny on AI systems continues to intensify.',
    'Open-source vs. proprietary model tensions are reflected in this development.',
  ],
  'Healthcare Tech': [
    'FDA and EMA regulatory pathways will determine commercial viability.',
    'Clinical evidence standards remain the primary barrier to scale.',
    'Payer reimbursement decisions will follow clinical validation milestones.',
    'Hospital procurement cycles typically lag technology readiness by 12-18 months.',
    'Patient outcome metrics will define this sector\'s near-term trajectory.',
  ],
  'Government': [
    'Policy implementation typically adds 18-24 months beyond announcement.',
    'Bipartisan support will be the swing factor in legislative outcomes.',
    'International treaty obligations may constrain domestic policy latitude.',
    'Lobbying activity from affected industries is expected to intensify.',
    'Enforcement mechanisms will determine whether stated goals translate to action.',
  ],
  'General': [
    'Market participants are closely monitoring this development for strategic implications.',
    'Cross-sector impacts may emerge over the next 2-4 quarters.',
    'Stakeholder sentiment is expected to shift based on this report.',
    'Historical precedent suggests this trend may accelerate in H2 2026.',
    'Analyst coverage is expected to increase following this development.',
  ],
};

const mockProcess = (article) => {
  const text = ((article.title || '') + ' ' + (article.description || '')).toLowerCase();
  const posCount = POSITIVE.filter(w => text.includes(w)).length;
  const negCount = NEGATIVE.filter(w => text.includes(w)).length;

  let sentiment, sentimentScore;
  if (posCount > negCount) {
    sentiment = 'Positive';
    sentimentScore = parseFloat((0.3 + (posCount / (posCount + negCount + 1)) * 0.6).toFixed(2));
  } else if (negCount > posCount) {
    sentiment = 'Negative';
    sentimentScore = parseFloat((-0.3 - (negCount / (posCount + negCount + 1)) * 0.6).toFixed(2));
  } else {
    sentiment = 'Neutral';
    sentimentScore = 0.05;
  }

  const cat = article.category || 'General';
  const summaryText = article.description || article.title || '';
  const summary = summaryText.length > 220 ? summaryText.substring(0, 217) + '...' : summaryText;

  return {
    summary,
    sentiment,
    sentimentScore,
    aiConfidence: Math.min(95, 65 + posCount * 4 + negCount * 3),
    insights: INSIGHTS[cat] || INSIGHTS['General'],
  };
};

const run = async () => {
  await connectDB();
  const articles = await Article.find({ aiProcessed: false });
  console.log(`[ForceMock] Processing ${articles.length} unprocessed articles...`);

  let count = 0;
  for (const article of articles) {
    const data = mockProcess(article);
    await Article.findByIdAndUpdate(article._id, { $set: { ...data, aiProcessed: true } });
    count++;
    if (count % 10 === 0) console.log(`[ForceMock]  → ${count}/${articles.length}`);
  }

  const total = await Article.countDocuments();
  const done = await Article.countDocuments({ aiProcessed: true });
  console.log(`[ForceMock] ✓ Complete — ${count} processed. DB total: ${done}/${total} articles have AI data.`);
  process.exit(0);
};

run().catch(e => { console.error('[ForceMock] Error:', e.message); process.exit(1); });
