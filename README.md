# Kolo WhatsApp Bot 🇳🇬💰

A Pidgin-aware savings tracker for everyday Nigerians via WhatsApp.

---

## What it does

Users WhatsApp the bot naturally:
- "I spend 3k on transport" → logs ₦3,000
- "Save 5k" → logs savings
- "Buy rice for 8500" → logs ₦8,500 under Food
- "How much I don spend this week?" → weekly summary
- "My goal na 50k for new phone" → sets savings goal
- "Show my last transactions" → recent history

---

## Project Structure

```
kolo-whatsapp/
├── index.js        ← Express server + Twilio webhook
├── db.js           ← PostgreSQL queries
├── nlp.js          ← Claude NLP parser
├── responses.js    ← WhatsApp message formatters
├── package.json
├── render.yaml     ← Render deployment config
└── .env.example
```

---

## Deploy to Render (Step by Step)

### 1. Push to GitHub
```bash
git init
git add .
git commit -m "Initial Kolo bot"
git remote add origin https://github.com/YOUR_USERNAME/kolo-whatsapp.git
git push -u origin main
```

### 2. Create Render account
Go to https://render.com and sign up free.

### 3. New Web Service
- Click **New → Web Service**
- Connect your GitHub repo
- Render auto-detects `render.yaml` — it creates both the web service AND the PostgreSQL database

### 4. Set environment variables
In Render dashboard → Environment:
```
ANTHROPIC_API_KEY=sk-ant-...
TWILIO_ACCOUNT_SID=AC...
TWILIO_AUTH_TOKEN=...
```
`DATABASE_URL` is set automatically from `render.yaml`.

### 5. Deploy
Click **Deploy**. Render builds and starts the server.
Your webhook URL will be: `https://kolo-whatsapp-bot.onrender.com/webhook`

---

## Configure Twilio

1. Go to https://console.twilio.com
2. Messaging → Try it out → Send a WhatsApp message
3. Or go to your WhatsApp Sender → Configuration
4. Set **Webhook URL** (when a message comes in):
   ```
   https://kolo-whatsapp-bot.onrender.com/webhook
   ```
   Method: **HTTP POST**
5. Save.

### Test it
Send a WhatsApp message to your Twilio sandbox number:
```
I spend 2k on food
```
You should get back: *₦2,000 food logged. Chop well! 🍲*

---

## Local Development

```bash
npm install
cp .env.example .env
# Fill in your keys in .env

# You need a local PostgreSQL or use Render's DB URL directly
npm run dev
```

To test locally with Twilio, use **ngrok**:
```bash
ngrok http 3000
# Copy the https URL and set it as your Twilio webhook
```

---

## Supported Commands

| What you say | What happens |
|---|---|
| "I spend 2k on transport" | Logs ₦2,000 spend |
| "Save 5k" | Logs ₦5,000 savings |
| "Buy food for 3500" | Logs ₦3,500 under Food |
| "How much I don spend this week?" | Weekly breakdown |
| "Wetin be my savings?" | Total saved all time |
| "Show my last transactions" | Last 5 entries |
| "My goal na 50k for new phone" | Sets savings goal |
| "How far my goal?" | Goal progress |
| "help" | Shows all commands |

---

## Next Steps (Phase 3)

- [ ] Monthly reports (auto-sent every 1st of month)
- [ ] Multi-currency (USD savings alongside NGN)
- [ ] Voice note support (Twilio receives audio → Whisper transcribes → same NLP)
- [ ] Referral system ("Invite your friend to Kolo")
- [ ] USSD fallback for users without smartphones
