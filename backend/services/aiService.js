const Article = require('../models/Article');
const config = require('../config/env');

let openai = null;

// Initialize OpenAI if key is available
if (config.openaiApiKey) {
  try {
    const OpenAI = require('openai');
    openai = new OpenAI({ apiKey: config.openaiApiKey });
    console.log('[AIService] OpenAI SDK initialized ✓');
  } catch (initErr) {
    console.error('[AIService] Failed to initialize OpenAI SDK:', initErr.message);
  }
} else {
  console.warn('[AIService] No OPENAI_API_KEY — using mock AI data');
}

/**
 * Test OpenAI connectivity
 */
const testAI = async () => {
  if (!openai) return false;
  try {
    const res = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: 'Say OK' }],
      max_tokens: 5,
    });
    const text = res.choices?.[0]?.message?.content?.trim();
    console.log(`[AIService] ✓ OpenAI working — response: "${text}"`);
    return true;
  } catch (err) {
    console.error(`[AIService] OpenAI test failed: ${err.message}`);
    return false;
  }
};

/**
 * Process a single article with OpenAI (with retry)
 */
const processArticle = async (article, retries = 2) => {
  if (!openai) return generateMockAIData(article);

  const contentSnippet = (article.content || article.description || article.title || '')
    .substring(0, 1500);

  const prompt = `You are a financial and tech news analyst. Analyze this news article and return ONLY a valid JSON object with no markdown, no code fences, and no extra text.

Required JSON format:
{"summary":"1-2 sentence summary","sentiment":"Positive","sentimentScore":0.75,"confidence":88,"insights":["insight 1","insight 2","insight 3"]}

Sentiment must be exactly one of: "Positive", "Negative", "Neutral"
sentimentScore: float from -1.0 (very negative) to 1.0 (very positive)
confidence: integer 0-100
insights: 3-5 actionable intelligence points for finance/tech professionals

Article Title: ${article.title}
Article Content: ${contentSnippet}`;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 500,
        temperature: 0.3,
        response_format: { type: 'json_object' },
      });

      const raw = res.choices?.[0]?.message?.content?.trim();
      if (!raw) throw new Error('Empty response from OpenAI');

      const parsed = JSON.parse(raw);

      const validSentiments = ['Positive', 'Negative', 'Neutral'];
      return {
        summary: typeof parsed.summary === 'string' ? parsed.summary : '',
        sentiment: validSentiments.includes(parsed.sentiment) ? parsed.sentiment : 'Neutral',
        sentimentScore: Math.max(-1, Math.min(1, Number(parsed.sentimentScore) || 0)),
        aiConfidence: Math.max(0, Math.min(100, parseInt(parsed.confidence) || 75)),
        insights: Array.isArray(parsed.insights) ? parsed.insights.slice(0, 5) : [],
      };
    } catch (error) {
      const isRetryable = error.status === 429 || error.status >= 500 || error.code === 'ECONNRESET';
      if (attempt < retries && isRetryable) {
        const delay = Math.pow(2, attempt + 1) * 1000;
        console.warn(`[AIService] Retry ${attempt + 1}/${retries} for "${article.title?.substring(0, 40)}" in ${delay}ms`);
        await new Promise(r => setTimeout(r, delay));
        continue;
      }
      console.error(`[AIService] OpenAI error for "${article.title?.substring(0, 50)}": ${error.message}`);
      return generateMockAIData(article);
    }
  }
  return generateMockAIData(article);
};

/**
 * High-quality deterministic mock AI data (fallback)
 */
const generateMockAIData = (article) => {
  const text = ((article.title || '') + ' ' + (article.description || '')).toLowerCase();
  const category = article.category || 'Technology';

  const positiveWords = ['growth', 'success', 'breakthrough', 'improve', 'gain', 'surge', 'innovation',
    'advance', 'launch', 'boost', 'record', 'profit', 'rises', 'wins', 'expands', 'leads', 'soars',
    'beats', 'exceeds', 'strong', 'robust', 'bullish', 'optimistic', 'approve', 'partnership'];
  const negativeWords = ['crash', 'decline', 'fail', 'crisis', 'risk', 'loss', 'drop', 'threat',
    'concern', 'warning', 'volatility', 'ban', 'layoff', 'falls', 'slumps', 'cuts', 'drops',
    'lawsuit', 'breach', 'hack', 'recall', 'delays', 'downgrade', 'bearish', 'shortage'];

  const posCount = positiveWords.filter(w => text.includes(w)).length;
  const negCount = negativeWords.filter(w => text.includes(w)).length;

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

  const insightTemplates = {
    'Technology': [
      `${sentiment === 'Positive' ? 'Accelerating' : 'Steady'} adoption curves signal continued focus from enterprise buyers.`,
      `Developer ecosystem activity remains ${sentiment === 'Positive' ? 'strong' : 'cautious'}.`,
      `Regulatory landscape may influence ${category} deployment timelines.`,
      `Key competitors are likely monitoring this development for strategic pivots.`,
      `Long-term infrastructure investment decisions may hinge on this report.`,
    ],
    'Finance & Markets': [
      `Institutional investors are expected to ${sentiment === 'Positive' ? 'increase' : 'reduce'} exposure.`,
      `Market sentiment indicators suggest ${sentiment.toLowerCase()} momentum in the near term.`,
      `Portfolio managers should consider rebalancing based on this sector shift.`,
      `Central bank policy alignment will be a key macro indicator.`,
      `Retail investor behavior may follow institutional patterns with a lag.`,
    ],
  };

  const templates = insightTemplates[category] || insightTemplates['Technology'];
  const summaryText = article.description || article.title || '';
  const summary = summaryText.length > 220 ? summaryText.substring(0, 217) + '...' : summaryText;

  return {
    summary, sentiment, sentimentScore,
    aiConfidence: Math.min(95, 65 + posCount * 4 + negCount * 3),
    insights: templates,
  };
};

/**
 * Process a batch of unprocessed articles
 */
const processUnprocessedArticles = async (limit = 20) => {
  const unprocessed = await Article.find({ aiProcessed: false }).limit(limit).lean();

  if (unprocessed.length === 0) {
    const noAI = await Article.find({ aiProcessed: { $ne: true } }).limit(limit).lean();
    if (noAI.length === 0) {
      console.log('[AIService] No articles to process');
      return 0;
    }
    return processArticleBatch(noAI);
  }

  return processArticleBatch(unprocessed);
};

const processArticleBatch = async (articles) => {
  let processed = 0;
  const useOpenAI = !!openai;
  const DELAY_MS = useOpenAI ? 500 : 50; // OpenAI has generous rate limits
  console.log(`[AIService] Processing ${articles.length} articles via ${useOpenAI ? 'OpenAI' : 'mock AI'}...`);

  for (const article of articles) {
    try {
      const aiData = await processArticle(article);
      await Article.findByIdAndUpdate(article._id, {
        $set: { ...aiData, aiProcessed: true },
      });
      processed++;
    } catch (error) {
      console.error(`[AIService] Batch error for article ${article._id}: ${error.message}`);
    }
    await new Promise(r => setTimeout(r, DELAY_MS));
  }

  console.log(`[AIService] ✓ Processed ${processed}/${articles.length} articles`);
  return processed;
};

module.exports = { processArticle, processUnprocessedArticles, testAI };
