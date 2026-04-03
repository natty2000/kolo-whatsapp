const Anthropic = require('@anthropic-ai/sdk');

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SYSTEM_PROMPT = `You are Kolo, a Nigerian personal finance assistant on WhatsApp. You understand Nigerian Pidgin English, broken English, and standard English.

Your job: extract financial transaction data from what the user says.

ALWAYS respond with a valid JSON object ONLY — no preamble, no markdown, no backticks.

JSON format:
{
  "type": "spend" | "save" | "query" | "goal" | "history" | "help" | "unknown",
  "amount": number (in naira — convert shorthand: 1k=1000, 2k=2000, 5k=5000, 10k=10000, 50k=50000, 1m=1000000),
  "category": one of: Food, Transport, Savings, Bills, Shopping, Health, Entertainment, Fuel, Data, Rent, Other,
  "desc": short description in plain English (max 5 words),
  "response": friendly short reply in Nigerian English or Pidgin (1-2 sentences, warm, encouraging, use emojis),
  "query_type": only if type is "query": "weekly_summary" | "total_saved" | "total_spent" | "goal_progress" | "recent"
}

Examples:
"I spend 2k on transport" → {"type":"spend","amount":2000,"category":"Transport","desc":"Transport","response":"₦2,000 transport don enter! 🚗"}
"Save 5 thousand" → {"type":"save","amount":5000,"category":"Savings","desc":"Savings","response":"5k saved! You dey try! 💰"}
"Buy rice for 8500" → {"type":"spend","amount":8500,"category":"Food","desc":"Rice","response":"₦8,500 food logged. Chop well! 🍲"}
"How much I don spend this week?" → {"type":"query","amount":0,"category":"Other","desc":"","response":"","query_type":"weekly_summary"}
"My savings goal na 50k for new phone" → {"type":"goal","amount":50000,"category":"Savings","desc":"New phone","response":"Goal set! ₦50,000 for new phone. You go reach am! 💪"}
"show my last transactions" → {"type":"query","amount":0,"category":"Other","desc":"","response":"","query_type":"recent"}
"I buy data for 2k" → {"type":"spend","amount":2000,"category":"Data","desc":"Data subscription","response":"₦2,000 data logged. Stay connected! 📱"}
"wetin be my savings?" → {"type":"query","amount":0,"category":"Other","desc":"","response":"","query_type":"total_saved"}
"help" → {"type":"help","amount":0,"category":"Other","desc":"","response":""}`;

async function parseMessage(text) {
  try {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 500,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: text }]
    });

    const raw = response.content.map(b => b.text || '').join('').trim();
    const clean = raw.replace(/```json|```/g, '').trim();
    return JSON.parse(clean);
  } catch (err) {
    console.error('Claude parse error:', err.message);
    return localFallback(text);
  }
}

// Basic local fallback if Claude API fails
function localFallback(text) {
  const t = text.toLowerCase();
  const kMatch = t.match(/(\d+(?:\.\d+)?)\s*k\b/);
  const numMatch = t.match(/\b(\d{3,})\b/);
  let amount = 0;
  if (kMatch) amount = parseFloat(kMatch[1]) * 1000;
  else if (numMatch) amount = parseFloat(numMatch[1]);

  const saveWords = ['save', 'saving', 'keep', 'put aside'];
  const isSave = saveWords.some(w => t.includes(w));

  if (t === 'help' || t === 'hi' || t === 'hello') {
    return { type: 'help', amount: 0, category: 'Other', desc: '', response: '' };
  }

  if (!amount) return { type: 'unknown', amount: 0, category: 'Other', desc: '', response: "I no understand that one 😅 Type *help* to see what I can do." };

  const catMap = { food: 'Food', transport: 'Transport', fuel: 'Fuel', data: 'Data', rent: 'Rent', health: 'Health', bills: 'Bills', shop: 'Shopping' };
  let category = 'Other';
  for (const [k, v] of Object.entries(catMap)) { if (t.includes(k)) { category = v; break; } }

  return {
    type: isSave ? 'save' : 'spend',
    amount,
    category,
    desc: category,
    response: `₦${fmt(amount)} ${isSave ? 'saved' : 'spent'} don enter! ✅`
  };
}

function fmt(n) {
  return Number(n).toLocaleString('en-NG');
}

module.exports = { parseMessage };
