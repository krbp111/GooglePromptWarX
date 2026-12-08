// VEYORAK AI Marketing & Business Intelligence Engine
// Uses optional GEMINI_API_KEY (free tier) with a rich deterministic multilingual fallback.

const LANGUAGE_NAMES = {
  en: 'English',
  hi: 'Hindi',
  kn: 'Kannada',
  mr: 'Marathi',
  ta: 'Tamil',
  te: 'Telugu',
  bn: 'Bengali',
  gu: 'Gujarati',
  ml: 'Malayalam',
};

const LOCALIZED_PHRASES = {
  en: {
    offerBanner: (d, p) => `Flat ${d}% OFF on ${p}!`,
    cta: 'Visit Today or Book via VEYORAK AI',
    waIntro: (b, p, d) => `Hello! *${b}* brings you an exclusive offer on *${p}* — enjoy *${d}% OFF*!`,
    festivalTag: 'Festive Special',
  },
  hi: {
    offerBanner: (d, p) => `${p} पर ${d}% की शानदार छूट!`,
    cta: 'आज ही पधारें या VEYORAK AI से बुक करें',
    waIntro: (b, p, d) => `नमस्ते! *${b}* लाया है *${p}* पर खास ऑफर — पाएं *${d}% की छूट*!`,
    festivalTag: 'त्योहार स्पेशल',
  },
  kn: {
    offerBanner: (d, p) => `${p} ಮೇಲೆ ${d}% ವಿಶೇಷ ರಿಯಾಯಿತಿ!`,
    cta: 'ಇಂದೇ ಭೇಟಿ ನೀಡಿ ಅಥವಾ VEYORAK AI ಮೂಲಕ ಬುಕ್ ಮಾಡಿ',
    waIntro: (b, p, d) => `ನಮಸ್ಕಾರ! *${b}* ನಿಮಗಾಗಿ *${p}* ಮೇಲೆ *${d}% ರಿಯಾಯಿತಿ* ತಂದಿದೆ!`,
    festivalTag: 'ಹಬ್ಬದ ವಿಶೇಷ',
  },
  mr: {
    offerBanner: (d, p) => `${p} वर ${d}% खास सूट!`,
    cta: 'आजच भेट द्या किंवा VEYORAK AI वर बुक करा',
    waIntro: (b, p, d) => `नमस्कार! *${b}* तर्फे *${p}* वर *${d}% सूट* मिळवा!`,
    festivalTag: 'सण विशेष',
  },
  ta: {
    offerBanner: (d, p) => `${p} மீது ${d}% சிறப்பு தள்ளுபடி!`,
    cta: 'இன்றே வருகை தாருங்கள் அல்லது VEYORAK AI-ல் முன்பதிவு செய்யுங்கள்',
    waIntro: (b, p, d) => `வணக்கம்! *${b}* வழங்கும் *${p}* சிறப்பு சலுகை — *${d}% தள்ளுபடி*!`,
    festivalTag: 'திருவிழா சிறப்பு',
  },
  te: {
    offerBanner: (d, p) => `${p} పై ${d}% ప్రత్యేక తగ్గింపు!`,
    cta: 'ఈరోజే సందర్శించండి లేదా VEYORAK AI లో బుక్ చేయండి',
    waIntro: (b, p, d) => `నమస్కారం! *${b}* నుండి *${p}* పై *${d}% తగ్గింపు* పొందండి!`,
    festivalTag: 'పండుగ ప్రత్యేకత',
  },
  bn: {
    offerBanner: (d, p) => `${p}-এ ${d}% বিশেষ ছাড়!`,
    cta: 'আজই আসুন অথবা VEYORAK AI-তে বুক করুন',
    waIntro: (b, p, d) => `নমস্কার! *${b}* নিয়ে এসেছে *${p}*-এ *${d}% ছাড়*!`,
    festivalTag: 'উৎসব স্পেশাল',
  },
  gu: {
    offerBanner: (d, p) => `${p} પર ${d}% ખાસ ડિસ્કાઉન્ટ!`,
    cta: 'આજે જ મુલાકાત લો અથવા VEYORAK AI પર બુક કરો',
    waIntro: (b, p, d) => `નમસ્તે! *${b}* લાવ્યું છે *${p}* પર *${d}% ડિસ્કાઉન્ટ*!`,
    festivalTag: 'તહેવાર સ્પેશિયલ',
  },
  ml: {
    offerBanner: (d, p) => `${p}-ന് ${d}% പ്രത്യേക കിഴിവ്!`,
    cta: 'ഇന്നുതന്നെ സന്ദർശിക്കൂ അല്ലെങ്കിൽ VEYORAK AI വഴി ബുക്ക് ചെയ്യൂ',
    waIntro: (b, p, d) => `നമസ്കാരം! *${b}* നിങ്ങൾക്കായി *${p}*-ൽ *${d}% കിഴിവ്* നൽകുന്നു!`,
    festivalTag: 'ഉത്സവ സ്പെഷ്യൽ',
  },
};

const CATEGORY_STRATEGY_MAP = {
  barber_shop: {
    bestTimes: 'Friday evenings & Saturday mornings (high grooming demand)',
    channels: ['WhatsApp Local Broadcast', 'Instagram Reels before/after', 'VEYORAK Nearby Push'],
    palette: { bg: '#111111', accent: '#D4AF37', text: '#F8FAFC' },
    defaultAudience: ['Working Professionals', 'Local Residents', 'Students'],
  },
  restaurant: {
    bestTimes: 'Lunch rush (12–2 PM) & Weekend dinners (7–10 PM)',
    channels: ['WhatsApp Combo Menus', 'Instagram Food Stories', 'Mall Food Court QR'],
    palette: { bg: '#431407', accent: '#EA580C', text: '#FFFBEB' },
    defaultAudience: ['Students', 'Working Professionals', 'Families'],
  },
  clothing_store: {
    bestTimes: 'Weekend shopping hours & Festive pre-weeks',
    channels: ['Instagram Lookbook Carousel', 'WhatsApp VIP Preview', 'Mall Atrium Banners'],
    palette: { bg: '#FAF7F2', accent: '#18181B', text: '#18181B' },
    defaultAudience: ['Families', 'Students', 'Returning Customers'],
  },
  automobile: {
    bestTimes: 'Saturday morning service slots & Pre-monsoon checkups',
    channels: ['WhatsApp Service Reminders', 'Local Search Map Boost', 'Referral Coupons'],
    palette: { bg: '#0F172A', accent: '#2563EB', text: '#F1F5F9' },
    defaultAudience: ['Working Professionals', 'Local Residents', 'Returning Customers'],
  },
  grocery: {
    bestTimes: 'Morning essentials (7–10 AM) & Monthly bulk weekend',
    channels: ['WhatsApp Daily Fresh List', 'VEYORAK Neighborhood Deals', 'Combo Bundle Tags'],
    palette: { bg: '#052E16', accent: '#22C55E', text: '#F0FDF4' },
    defaultAudience: ['Families', 'Senior Citizens', 'Local Residents'],
  },
  electronics: {
    bestTimes: 'Payday week, Festival sales & Student semester start',
    channels: ['YouTube/Reels Spec Demo', 'EMI/Warranty Comparison Post', 'Mall Tech Showcase'],
    palette: { bg: '#090D16', accent: '#38BDF8', text: '#E2E8F0' },
    defaultAudience: ['Students', 'Working Professionals', 'New Customers'],
  },
};

export async function generateMarketingCampaign(input) {
  const {
    businessName = 'Your Business',
    category = 'restaurant',
    productName = 'Signature Offer',
    price = 499,
    targetAudience = 'Local Residents & Working Professionals',
    objective = 'Drive Footfall & Online Orders',
    discount = 20,
    duration = '7 Days',
    language = 'en',
  } = input;

  const lang = LOCALIZED_PHRASES[language] ? language : 'en';
  const phrase = LOCALIZED_PHRASES[lang];
  const catMeta = CATEGORY_STRATEGY_MAP[category] || CATEGORY_STRATEGY_MAP.restaurant;
  const discountedPrice = Math.max(1, Math.round(Number(price || 0) * (1 - Number(discount || 0) / 100)));

  // Try optional free-tier Gemini API if GEMINI_API_KEY is configured
  const apiKey = process.env.GEMINI_API_KEY;
  let aiSource = 'VEYORAK Multilingual Marketing Engine (Zero-Budget Built-in AI)';
  let llmEnhanced = null;

  if (apiKey && apiKey.trim().length > 10) {
    try {
      const prompt = `Create a concise JSON marketing campaign for small business "${businessName}" (category: ${category}), product "${productName}" priced at ₹${price} with ${discount}% off (₹${discountedPrice}), targeting "${targetAudience}", objective "${objective}", duration "${duration}", written in ${LANGUAGE_NAMES[lang] || 'English'}. Return JSON keys: strategy, headline, caption, whatsappMessage, festivalOffer, hashtags (array of 5 strings), audienceTip.`;
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: 'application/json' },
          }),
        }
      );
      if (resp.ok) {
        const data = await resp.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          llmEnhanced = JSON.parse(text);
          aiSource = 'Gemini Free Tier + VEYORAK Brand Engine';
        }
      }
    } catch {
      // Graceful fallback to built-in engine
    }
  }

  const headline = llmEnhanced?.headline || phrase.offerBanner(discount, productName);
  const strategy =
    llmEnhanced?.strategy ||
    `Focus on ${targetAudience} for ${duration} to ${objective.toLowerCase()}. Best publishing window: ${catMeta.bestTimes}. Recommended channels: ${catMeta.channels.join(', ')}.`;
  const caption =
    llmEnhanced?.caption ||
    `${headline} Experience quality from ${businessName} at just ₹${discountedPrice} (was ₹${price}). ${phrase.cta}. Valid for ${duration}!`;
  const whatsappMessage =
    llmEnhanced?.whatsappMessage ||
    `${phrase.waIntro(businessName, productName, discount)}\n\nSpecial Price: ₹${discountedPrice} (MRP ₹${price})\nTarget: ${targetAudience}\nValid: ${duration}\n\n${phrase.cta}`;
  const festivalOffer =
    llmEnhanced?.festivalOffer ||
    `${phrase.festivalTag}: Buy ${productName} & unlock ${discount}% instant savings + loyalty reward on VEYORAK AI.`;
  const hashtags = Array.isArray(llmEnhanced?.hashtags)
    ? llmEnhanced.hashtags
    : [
        '#VeyorakAI',
        `#${businessName.replace(/[^a-zA-Z0-9]/g, '')}`,
        `#${category.replace('_', '')}`,
        '#LocalBusinessGrowth',
        '#SmartDeals',
      ];
  const audienceRecommendations = llmEnhanced?.audienceTip
    ? [llmEnhanced.audienceTip, ...catMeta.defaultAudience]
    : catMeta.defaultAudience;

  return {
    aiSource,
    language: lang,
    languageName: LANGUAGE_NAMES[lang] || 'English',
    headline,
    strategy,
    caption,
    whatsappMessage,
    festivalOffer,
    hashtags,
    audienceRecommendations,
    posterConfig: {
      businessName,
      category,
      productName,
      originalPrice: Number(price || 0),
      discountedPrice,
      discountPercent: Number(discount || 0),
      headline,
      cta: phrase.cta,
      duration,
      palette: catMeta.palette,
      badge: `${discount}% OFF`,
    },
  };
}

export function generateGrowthRecommendations({ business, products, campaigns, orders, reviews }) {
  const recs = [];
  const avgRating =
    reviews.length > 0
      ? reviews.reduce((acc, r) => acc + Number(r.rating || 0), 0) / reviews.length
      : 0;

  if (campaigns.length < 2) {
    recs.push({
      priority: 'High',
      area: 'AI Marketing Studio',
      insight: 'Fewer than 2 active campaigns detected for this business.',
      action: 'Launch a localized WhatsApp & Instagram poster campaign targeting nearby residents and working professionals.',
      expectedImpact: '+22% to +35% local discovery views',
    });
  }

  const lowStock = products.filter((p) => p.type === 'product' && Number(p.stock) <= 8);
  if (lowStock.length > 0) {
    recs.push({
      priority: 'Medium',
      area: 'Inventory Health',
      insight: `${lowStock.length} item(s) have low stock (<= 8 units), including "${lowStock[0].name}".`,
      action: 'Restock fast-moving SKUs before weekend rush or bundle slow items with a 10% combo offer.',
      expectedImpact: 'Prevents missed checkout conversions',
    });
  }

  if (orders.length > 0) {
    const paidOrders = orders.filter((o) => o.payment_status === 'PAID');
    recs.push({
      priority: 'Opportunity',
      area: 'Customer Retention',
      insight: `${paidOrders.length} verified paid order(s) recorded in VEYORAK checkout.`,
      action: 'Send a returning-customer 10% thank-you promo code to convert one-time buyers into repeat patrons.',
      expectedImpact: '+18% repeat order rate',
    });
  } else {
    recs.push({
      priority: 'High',
      area: 'Checkout Conversion',
      insight: 'No completed checkout orders recorded yet for this storefront.',
      action: 'Create a starter promo code (e.g. WELCOME10) and highlight PhonePe/UPI checkout on your top 3 products.',
      expectedImpact: 'Accelerates first digital order',
    });
  }

  if (avgRating >= 4.2 && reviews.length > 0) {
    recs.push({
      priority: 'Growth',
      area: 'Social Proof',
      insight: `Strong customer rating of ${avgRating.toFixed(1)}/5 across ${reviews.length} review(s).`,
      action: 'Feature your top customer testimonial in your next AI Marketing Studio poster to boost trust with new visitors.',
      expectedImpact: '+15% click-through rate on local map',
    });
  }

  return recs;
}
