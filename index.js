require('dotenv').config();
const express = require('express');
const twilio = require('twilio');
const { initDB, logTransaction, getWeeklySummary, getAllTimeSaved, getAllTimeSpent, getRecentTransactions, setGoal, getGoal, ensureUser } = require('./db');
const { parseMessage } = require('./nlp');
const {
  helpMessage, weeklySummaryMessage, recentTransactionsMessage,
  goalProgressMessage, spendLoggedMessage, saveLoggedMessage, goalSetMessage
} = require('./responses');

const app = express();
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

const PORT = process.env.PORT || 3000;

// ─── Health check ────────────────────────────────────────
app.get('/', (req, res) => res.json({ status: 'Kolo is running 🟢', version: '1.0.0' }));

// ─── WhatsApp Webhook ─────────────────────────────────────
app.post('/webhook', async (req, res) => {
  const twiml = new twilio.twiml.MessagingResponse();

  try {
    const incomingMsg = (req.body.Body || '').trim();
    const from = req.body.From || ''; // e.g. whatsapp:+2348012345678
    const phone = from.replace('whatsapp:', '');

    if (!incomingMsg || !phone) {
      twiml.message("I no receive any message. Try again!");
      return res.type('text/xml').send(twiml.toString());
    }

    // Ensure user exists in DB
    await ensureUser(phone);

    console.log(`[${phone}] → "${incomingMsg}"`);

    // Parse with Claude
    const parsed = await parseMessage(incomingMsg);
    console.log(`[${phone}] ← parsed:`, JSON.stringify(parsed));

    let replyText = '';

    switch (parsed.type) {

      case 'spend':
        if (parsed.amount > 0) {
          await logTransaction(phone, 'spend', parsed.amount, parsed.category, parsed.desc, incomingMsg);
          replyText = spendLoggedMessage(parsed);
        } else {
          replyText = "I no get the amount. Try again e.g. *\"I spend 2k on food\"*";
        }
        break;

      case 'save':
        if (parsed.amount > 0) {
          await logTransaction(phone, 'save', parsed.amount, 'Savings', parsed.desc, incomingMsg);
          replyText = saveLoggedMessage(parsed);
        } else {
          replyText = "I no get the amount. Try again e.g. *\"Save 5k\"*";
        }
        break;

      case 'goal':
        if (parsed.amount > 0) {
          await setGoal(phone, parsed.desc || 'My Goal', parsed.amount);
          replyText = goalSetMessage(parsed);
        } else {
          replyText = "Tell me the target amount e.g. *\"My goal na 50k for new phone\"*";
        }
        break;

      case 'query':
        switch (parsed.query_type) {
          case 'weekly_summary': {
            const rows = await getWeeklySummary(phone);
            replyText = weeklySummaryMessage(rows, phone);
            break;
          }
          case 'total_saved': {
            const saved = await getAllTimeSaved(phone);
            replyText = `💰 Your total savings na *₦${Number(saved).toLocaleString('en-NG')}*\n\n${saved > 0 ? 'Keep stacking! 🔥' : 'Start small — even ₦500 matters!'}`;
            break;
          }
          case 'total_spent': {
            const spent = await getAllTimeSpent(phone);
            replyText = `💸 You don spend *₦${Number(spent).toLocaleString('en-NG')}* total since you start.`;
            break;
          }
          case 'goal_progress': {
            const [goal, saved] = await Promise.all([getGoal(phone), getAllTimeSaved(phone)]);
            replyText = goalProgressMessage(goal, saved);
            break;
          }
          case 'recent': {
            const txs = await getRecentTransactions(phone, 5);
            replyText = recentTransactionsMessage(txs);
            break;
          }
          default:
            replyText = parsed.response || "I no understand that query. Type *help* to see what I can do.";
        }
        break;

      case 'help':
        replyText = helpMessage();
        break;

      case 'unknown':
      default:
        replyText = parsed.response || "I no understand 😅 Type *help* to see examples of what you can tell me.";
        break;
    }

    twiml.message(replyText);
    console.log(`[${phone}] reply → "${replyText.slice(0, 60)}..."`);

  } catch (err) {
    console.error('Webhook error:', err);
    twiml.message("Something break for my side 😅 Try again in a moment!");
  }

  res.type('text/xml').send(twiml.toString());
});

// ─── Start ────────────────────────────────────────────────
async function start() {
  await initDB();
  app.listen(PORT, () => console.log(`Kolo running on port ${PORT} 🚀`));
}

start().catch(console.error);
