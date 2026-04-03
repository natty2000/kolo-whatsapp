function fmt(n) {
  return Number(n).toLocaleString('en-NG');
}

function helpMessage() {
  return `👋 *Welcome to Kolo!*
Your personal money tracker on WhatsApp.

*Log spending:*
• "I spend 2k on transport"
• "Buy food for 3500"
• "Pay rent 80k"

*Log savings:*
• "Save 5k"
• "I save 10 thousand"

*Check your money:*
• "How much I don spend this week?"
• "Wetin be my savings?"
• "Show my last transactions"
• "How far my goal?"

*Set a savings goal:*
• "My goal na 50k for new phone"
• "I wan save 200k for rent"

*Export:*
• "Export my data"

Type anything naturally — I understand Pidgin! 🇳🇬`;
}

function weeklySummaryMessage(rows, phone) {
  if (!rows.length) return "You never log anything this week yet. Start by telling me wetin you spend or save! 💪";

  const spent = rows.filter(r => r.type === 'spend');
  const saved = rows.filter(r => r.type === 'save');

  const totalSpent = spent.reduce((a, r) => a + parseFloat(r.total), 0);
  const totalSaved = saved.reduce((a, r) => a + parseFloat(r.total), 0);

  let msg = `📊 *Your Week So Far*\n\n`;
  msg += `💸 *Total Spent:* ₦${fmt(totalSpent)}\n`;
  msg += `💰 *Total Saved:* ₦${fmt(totalSaved)}\n\n`;

  if (spent.length) {
    msg += `*Spending Breakdown:*\n`;
    spent.forEach(r => { msg += `• ${r.category}: ₦${fmt(r.total)}\n`; });
  }

  if (totalSpent > totalSaved) {
    msg += `\n😅 You don spend pass save this week. Take am easy!`;
  } else if (totalSaved > 0) {
    msg += `\n🎉 You dey save more than you spend. You dey do well!`;
  }

  return msg;
}

function recentTransactionsMessage(rows) {
  if (!rows.length) return "No transactions yet. Tell me wetin you spend or save to start! 🪙";

  let msg = `📋 *Your Last ${rows.length} Transactions*\n\n`;
  rows.forEach(r => {
    const date = new Date(r.created_at).toLocaleDateString('en-NG', { weekday: 'short', month: 'short', day: 'numeric' });
    const sign = r.type === 'spend' ? '➖' : '➕';
    msg += `${sign} ₦${fmt(r.amount)} — ${r.category} (${date})\n`;
  });
  return msg;
}

function goalProgressMessage(goal, totalSaved) {
  if (!goal) return "You never set a savings goal yet. Tell me e.g. *\"My goal na 50k for new phone\"*";
  const pct = Math.min(100, Math.round((totalSaved / goal.target) * 100));
  const remaining = Math.max(0, goal.target - totalSaved);
  const bar = progressBar(pct);

  let msg = `🎯 *Savings Goal: ${goal.name || 'My Goal'}*\n\n`;
  msg += `Target: ₦${fmt(goal.target)}\n`;
  msg += `Saved: ₦${fmt(totalSaved)}\n`;
  msg += `Remaining: ₦${fmt(remaining)}\n\n`;
  msg += `${bar} ${pct}%\n\n`;
  msg += pct >= 100 ? `🎉 You don reach your goal! Well done!` :
         pct >= 75 ? `Almost there! Keep going 💪` :
         pct >= 50 ? `Halfway there! You dey try 🔥` :
         `Small small, you go reach am 🙏`;

  return msg;
}

function progressBar(pct) {
  const filled = Math.round(pct / 10);
  return '█'.repeat(filled) + '░'.repeat(10 - filled);
}

function spendLoggedMessage(parsed) {
  return parsed.response || `✅ ₦${fmt(parsed.amount)} spent on ${parsed.category} don enter!`;
}

function saveLoggedMessage(parsed) {
  return parsed.response || `💰 ₦${fmt(parsed.amount)} saved! You dey try!`;
}

function goalSetMessage(parsed) {
  return parsed.response || `🎯 Goal set! ₦${fmt(parsed.amount)} — let's go!`;
}

module.exports = {
  helpMessage, weeklySummaryMessage, recentTransactionsMessage,
  goalProgressMessage, spendLoggedMessage, saveLoggedMessage, goalSetMessage
};
