/**
 * Seed script — populates the database with sample articles for development.
 * Run: node utils/seed.js
 */
require('dotenv').config();
const mongoose = require('mongoose');
const Article = require('../models/Article');
const User = require('../models/User');
const config = require('../config/env');
const { processUnprocessedArticles } = require('../services/aiService');

const sampleArticles = [
  {
    title: 'AI Adoption Soars in Healthcare Sector with New Diagnostic Protocols',
    description: 'Major healthcare institutions are rapidly adopting AI-driven diagnostic tools that promise to revolutionize patient care and reduce diagnostic errors by up to 40%.',
    content: 'Major healthcare institutions are rapidly adopting AI-driven diagnostic tools that promise to revolutionize patient care. New protocols leverage deep learning models trained on millions of medical images to assist radiologists and pathologists. Early results show a 40% reduction in diagnostic errors and significant improvements in early detection of cancerous growths. The FDA has approved three new AI diagnostic platforms this quarter alone.',
    source: 'TechCrunch',
    author: 'Sarah Chen',
    url: 'https://example.com/ai-healthcare-adoption',
    imageUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAjOYp3mFJWq2CEAXHbUwDlVjiy8p3upOaR1Qj58rufyX3NcOhJTvUI1_f3yB5VtfvsdoyuHeasG1cF8D-6tMpvA642EOFpI-NszYrSNC9rrf_MrSKXzDmYdLGCEzNm4ga0qI_BPws20v2m2COfhS_6dTs6ubhCul3n2ywaR-uvDVDPeDqyyYnCyPJpICkVYHC6fB_TRTUA4SIlyWQfsb-Deow68A0ktqRyeKg33nei3lcWfCkgTn5Hp99_ltLY-yzI8l0dxdGomUWz',
    category: 'Technology',
    publishedAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
  },
  {
    title: 'Market Volatility Increases as New Regulatory Frameworks are Debated',
    description: 'Regulatory shifts are creating uncertainty across traditional and digital asset markets, leading to increased hedging activities.',
    content: 'Global financial markets experienced heightened volatility this week as legislators in multiple jurisdictions debated new regulatory frameworks for digital assets and AI-driven trading systems. The VIX index surged 15% while major cryptocurrency exchanges reported record trading volumes. Analysts predict the uncertainty could persist through Q4 as regulatory clarity remains elusive.',
    source: 'Bloomberg',
    author: 'Michael Torres',
    url: 'https://example.com/market-volatility-regulation',
    imageUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuByyePyx2N5k_ftkuPxzs76pgg3IK5u2X5fy8WBiYHQ4jQHcXHWJI44FP8Lh2S0zRTt715nzchliCzOa18RdpJN6ZwLDnkwaQIlA0qJp5gheRjeD3dudUy3tE8VsiIQNt0f5mbca7MqGY6cUKSVOy0OfFNMPdJ1lnSOEngr5qr3TUOvmCwfgX4tkFoS0eONCUAPGOdp_GXABM7pEsRQNz-Aea1_inPyXJXRI5XIFRD34bz2-otMKky5Nxnfu6Wds-pDUqJkHsUxVrBH',
    category: 'Finance & Markets',
    publishedAt: new Date(Date.now() - 4 * 60 * 60 * 1000),
  },
  {
    title: 'Breakthrough in Large Language Model Efficiency Announced',
    description: 'New transformer architectures reduce training costs by 40% while maintaining benchmark performance across complex reasoning tasks.',
    content: 'Researchers have unveiled a novel transformer architecture that dramatically reduces the computational cost of training large language models. The new approach, dubbed "SparseFlow", achieves comparable performance to GPT-4 class models while requiring only 60% of the training compute. The technique uses dynamic sparse attention patterns that adapt during training. An open-source implementation is expected in Q3, potentially democratizing access to frontier AI capabilities.',
    source: 'Wired',
    author: 'James Liu',
    url: 'https://example.com/llm-efficiency-breakthrough',
    imageUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDsl72-T6iq5olVQDpPzr0ERUy1fOpuXNGfC1Uy5c6hLouK-FsHiPFtQJ3faW58PqH76MgbIJmeUs0pTg8mg9HmU_FbVhW25l6RH6ztnB4k_zV0fHmpLfrTD6xHGQNKY_zopHkaGun8X_150j2lkO9KxBBFYT5jYZQODfdIps3yZdMH4N2IFEFEfqRwPmYEMWlh3cbInfv-2dUxRw_BulGc0M7sYATSvrP2acgQ-UXtyTnGZ8PedqjpYzAGGppOun_8qmjLgFZjMKPU',
    category: 'AI & Robotics',
    publishedAt: new Date(Date.now() - 6 * 60 * 60 * 1000),
  },
  {
    title: 'Renewable Energy Manufacturing Capacity Hits Record High',
    description: 'Global solar panel and wind turbine production surges as governments accelerate clean energy mandates.',
    content: 'The global renewable energy manufacturing sector reached unprecedented production levels in Q3, with solar panel output increasing 35% year-over-year and wind turbine production up 22%. China, the EU, and the United States are leading the expansion, driven by aggressive government subsidies and corporate sustainability commitments. Industry analysts project that renewable energy will account for 45% of global electricity generation by 2030.',
    source: 'Reuters',
    author: 'Anna Kowalski',
    url: 'https://example.com/renewable-energy-record',
    imageUrl: '',
    category: 'Technology',
    publishedAt: new Date(Date.now() - 8 * 60 * 60 * 1000),
  },
  {
    title: 'Cybersecurity Threats Escalate with AI-Powered Attack Vectors',
    description: 'Security firms report a 300% increase in sophisticated AI-generated phishing campaigns targeting enterprise systems.',
    content: 'Cybersecurity firms are warning of a dramatic increase in AI-powered attack vectors, with sophisticated phishing campaigns leveraging generative AI to craft highly convincing social engineering attacks. The attacks have become increasingly difficult to detect, with AI-generated emails and voice deepfakes successfully bypassing traditional security measures. Organizations are urged to implement multi-factor authentication and AI-powered defense systems.',
    source: 'Ars Technica',
    author: 'David Park',
    url: 'https://example.com/cybersecurity-ai-threats',
    imageUrl: '',
    category: 'Technology',
    publishedAt: new Date(Date.now() - 10 * 60 * 60 * 1000),
  },
  {
    title: 'Federal Reserve Signals Potential Rate Cuts Amid Economic Cooling',
    description: 'Fed officials indicate readiness to begin easing monetary policy as inflation approaches target levels.',
    content: 'Federal Reserve officials signaled a shift in monetary policy stance, suggesting that interest rate cuts could begin as early as next quarter. The move comes as inflation has cooled to 2.3%, approaching the Fed\'s 2% target. Markets rallied on the news, with the S&P 500 gaining 2.1% and bond yields falling sharply. Economists predict two to three rate cuts over the next six months.',
    source: 'Financial Times',
    author: 'Robert Williams',
    url: 'https://example.com/fed-rate-cuts-signal',
    imageUrl: '',
    category: 'Finance & Markets',
    publishedAt: new Date(Date.now() - 12 * 60 * 60 * 1000),
  },
  {
    title: 'Gene Therapy Breakthrough Offers Hope for Rare Genetic Disorders',
    description: 'A new CRISPR-based treatment successfully corrects genetic mutations in clinical trials, marking a milestone in precision medicine.',
    content: 'A groundbreaking gene therapy using advanced CRISPR-Cas9 technology has shown remarkable success in Phase 2 clinical trials for treating rare genetic disorders. The therapy successfully corrected disease-causing mutations in 87% of patients with minimal side effects. The treatment targets a specific class of metabolic disorders affecting approximately 1 in 50,000 births. Regulatory approval could come as early as next year.',
    source: 'Nature Medicine',
    author: 'Dr. Emily Watson',
    url: 'https://example.com/gene-therapy-breakthrough',
    imageUrl: '',
    category: 'Healthcare Tech',
    publishedAt: new Date(Date.now() - 14 * 60 * 60 * 1000),
  },
  {
    title: 'Tech Layoffs Stabilizing as Industry Pivots to AI Workforce',
    description: 'After 18 months of significant job cuts, the technology sector shows signs of employment stabilization with growing demand for AI specialists.',
    content: 'The technology industry\'s employment landscape is showing signs of stabilization after 18 months of significant layoffs. While traditional software engineering roles have contracted, demand for AI and machine learning specialists has surged 200%. Companies are restructuring their workforces to prioritize AI capabilities, with major tech firms announcing new AI-focused hiring initiatives.',
    source: 'The Verge',
    author: 'Lisa Chang',
    url: 'https://example.com/tech-layoffs-stabilizing',
    imageUrl: '',
    category: 'Technology',
    publishedAt: new Date(Date.now() - 16 * 60 * 60 * 1000),
  },
  {
    title: 'Autonomous Vehicle Testing Expands to 15 New US Cities',
    description: 'Self-driving car companies receive regulatory approval to begin testing in additional urban environments.',
    content: 'The Department of Transportation has approved autonomous vehicle testing in 15 new US cities, marking a significant expansion of self-driving car deployment. Companies including Waymo, Cruise, and emerging startups will begin operations in cities across the Midwest and Southeast. The expansion comes after successful safety records in existing test markets, with autonomous vehicles demonstrating 70% fewer accidents than human-driven vehicles.',
    source: 'Engadget',
    author: 'Alex Rivera',
    url: 'https://example.com/autonomous-vehicles-expansion',
    imageUrl: '',
    category: 'AI & Robotics',
    publishedAt: new Date(Date.now() - 18 * 60 * 60 * 1000),
  },
  {
    title: 'Quantum Computing Achieves New Milestone with Error Correction',
    description: 'Researchers demonstrate fault-tolerant quantum computing, bringing practical quantum applications closer to reality.',
    content: 'A team of researchers has achieved a significant milestone in quantum computing by demonstrating effective quantum error correction at scale. The breakthrough, published in Science, shows that logical qubits can maintain coherence for extended periods, making practical quantum computation feasible for the first time. The achievement could accelerate the development of quantum applications in drug discovery, materials science, and cryptography.',
    source: 'MIT Technology Review',
    author: 'Dr. James Chen',
    url: 'https://example.com/quantum-error-correction',
    imageUrl: '',
    category: 'AI & Robotics',
    publishedAt: new Date(Date.now() - 20 * 60 * 60 * 1000),
  },
  {
    title: 'Data Privacy Regulations Tighten Across European Union',
    description: 'New EU directives impose stricter requirements on AI data processing and cross-border data transfers.',
    content: 'The European Union has adopted sweeping new data privacy regulations that significantly tighten requirements for AI systems and cross-border data transfers. The new directives require companies to obtain explicit consent for AI training data, implement algorithmic transparency measures, and appoint dedicated AI ethics officers. Non-compliance penalties have been increased to 6% of global annual revenue.',
    source: 'The Guardian',
    author: 'Sophie Mueller',
    url: 'https://example.com/eu-data-privacy-tighten',
    imageUrl: '',
    category: 'Government',
    publishedAt: new Date(Date.now() - 22 * 60 * 60 * 1000),
  },
  {
    title: 'Sustainable Agriculture Tech Attracts Record Venture Capital',
    description: 'AgTech startups focused on precision farming and vertical agriculture secure $4.2 billion in funding.',
    content: 'Venture capital investment in sustainable agriculture technology has reached record levels, with $4.2 billion deployed across precision farming, vertical agriculture, and AI-driven crop management startups in the first half of the year. The surge in funding reflects growing concern over food security and climate change impacts on traditional farming. Leading investments include AI-powered crop monitoring systems and automated vertical farming facilities.',
    source: 'TechCrunch',
    author: 'Maria Santos',
    url: 'https://example.com/agtech-venture-capital',
    imageUrl: '',
    category: 'Technology',
    publishedAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
  },
];

const seedDB = async () => {
  try {
    await mongoose.connect(config.mongoUri);
    console.log('[Seed] Connected to MongoDB');

    // Create default user
    const existingUser = await User.findOne({ email: 'alex@luminousai.io' });
    if (!existingUser) {
      await User.create({
        name: 'Alex Rivers',
        email: 'alex@luminousai.io',
        password: 'password123',
        title: 'Lead Data Scientist',
        organization: 'Luminous Insights Corp',
        bio: 'Specializing in NLP and predictive analytics for enterprise-scale news intelligence.',
      });
      console.log('[Seed] Default user created: alex@luminousai.io / password123');
    }

    // Seed articles
    let seeded = 0;
    for (const article of sampleArticles) {
      const exists = await Article.findOne({ url: article.url });
      if (!exists) {
        await Article.create(article);
        seeded++;
      }
    }
    console.log(`[Seed] ${seeded} articles seeded`);

    // Process with AI
    console.log('[Seed] Running AI processing on seeded articles...');
    await processUnprocessedArticles(50);

    console.log('[Seed] Done!');
    process.exit(0);
  } catch (error) {
    console.error('[Seed] Error:', error.message);
    process.exit(1);
  }
};

seedDB();
