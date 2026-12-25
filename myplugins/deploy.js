const { bot } = require('../lib');

const API = 'https://mr-saqlain-levanter-deploy.vercel.app/api/deploy';
const sessions = new Map();
const TIMEOUT = 180000;

// START DEPLOYMENT
bot(
  {
    pattern: 'deploy',
    desc: 'Deploy Levanter MD Bot',
    type: 'saqlain'
  },
  async (message) => {
    const sender = String(message.sender || message.jid || message.from || '');

    sessions.set(sender, {
      step: 'session',
      data: {},
      time: Date.now(),
      busy: false
    });

    return message.send(
      '╭━━━〔 *LEVANTER DEPLOY* 〕━━━╮\n\n' +
      '🆔 *STEP 1/3 — SESSION ID*\n\n' +
'Please send your WhatsApp Session ID.\n\n' +
'🌐 *To get your Session ID, visit this website:*\n\n' +
'https://mr-saqlain-levanter-deploy.vercel.app/\n\n' +
'❌ *To Cancel Your Deployment, Type:*\n' +
'`.canceldeploy`\n\n' +
'╰━━━━━━━━━━━━━━━━━━━━╯'
    );
  }
);

// CANCEL DEPLOYMENT
bot(
  {
    pattern: 'canceldeploy',
    desc: 'Cancel Deployment Process',
    type: 'saqlain'
  },
  async (message) => {
    const sender = String(message.sender || message.jid || message.from || '');

    if (!sessions.has(sender)) {
      return message.send(
        '❌ *NO ACTIVE DEPLOYMENT!*\n\n' +
        'There is no deployment process to cancel.'
      );
    }

    sessions.delete(sender);

    return message.send(
      '╭━━━〔 *DEPLOYMENT CANCELLED* 〕━━━╮\n\n' +
      '✅ Your deployment process has been cancelled successfully.\n\n' +
      '🔄 To start again, type .deploy\n\n' +
      '╰━━━━━━━━━━━━━━━━━━━━╯'
    );
  }
);

// HANDLE USER RESPONSES
bot(
  {
    on: 'text',
    fromMe: false,
    dontAddCommandList: true
  },
  async (message) => {
    const sender = String(message.sender || message.jid || message.from || '');
    const current = sessions.get(sender);

    if (!current) return;

    const input = String(message.text || message.body || '').trim();

    // Ignore empty messages and commands
    if (!input || input.startsWith('.')) return;

    // SESSION TIMEOUT
    if (Date.now() - current.time > TIMEOUT) {
      sessions.delete(sender);

      return message.send(
        '⌛ *DEPLOY SESSION EXPIRED!*\n\n' +
        'Type .pair to start again.'
      );
    }

    if (current.busy) return;

    current.time = Date.now();

    // STEP 1: SESSION ID
    if (current.step === 'session') {
      if (input.length < 10) {
        return message.send(
          '❌ *INVALID SESSION ID!*\n\n' +
          'Please send a valid Session ID.'
        );
      }

      current.data.session_id = input;
      current.step = 'sudo';

      return message.send(
        '╭━━━〔 *LEVANTER DEPLOY* 〕━━━╮\n\n' +
        '📱 *STEP 2/3 — SUDO NUMBER*\n\n' +
        'Please send your WhatsApp SUDO Number.\n\n' +
        'Multiple numbers are supported. Separate numbers with commas.\n' +
        'Example: 923001234567,923331234567\n\n' +
        '╰━━━━━━━━━━━━━━━━━━━━╯'
      );
    }

    // STEP 2: SUDO NUMBER
    if (current.step === 'sudo') {
      const numbers = input
        .split(',')
        .map(n => n.trim().replace(/[^0-9]/g, ''))
        .filter(Boolean);

      if (!numbers.length) {
        return message.send(
          '❌ *INVALID SUDO NUMBER!*\n\n' +
          'Please try again.'
        );
      }

      current.data.sudo = numbers.join(',');
      current.step = 'app';

      return message.send(
        '╭━━━〔 *LEVANTER DEPLOY* 〕━━━╮\n\n' +
        '📛 *STEP 3/3 — APP NAME*\n\n' +
        'Enter your Heroku App Name.\n\n' +
        'Example: mr-saqlain-bot\n\n' +
        '╰━━━━━━━━━━━━━━━━━━━━╯'
      );
    }

    if (current.step !== 'app') return;

    // STEP 3: APP NAME
    current.data.app_name = input;
    current.busy = true;

    await message.send(
      '╭━━━〔 *CHECKING APP NAME* 〕━━━╮\n\n' +
      '🔎 Checking App Name and processing deployment...\n\n' +
      'Please wait!\n\n' +
      '╰━━━━━━━━━━━━━━━━━━━━╯'
    );

    try {
      const response = await fetch(API, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          session_id: current.data.session_id,
          sudo: current.data.sudo,
          app_name: current.data.app_name
        })
      });

      let result;

      try {
        result = await response.json();
      } catch {
        throw new Error(
          `Invalid server response (HTTP ${response.status}).`
        );
      }

      const err = String(result.error || '');
      const lower = err.toLowerCase();
      const setupId = String(result.setup_id || '').toLowerCase();

      // CHECK APP NAME TAKEN
      const nameTaken =
        lower.includes('already taken') ||
        lower.includes('already exists') ||
        lower.includes('name is taken') ||
        (lower.includes('app name') && lower.includes('taken')) ||
        lower.includes('please try another name');

      if (nameTaken) {
        current.step = 'app';
        current.busy = false;

        return message.send(
          '❌ *This App Name Already Taken!*\n\n' +
          'Please Send another app name now'
        );
      }

      // INVALID SETUP PARAMETERS
      if (setupId === 'invalid_params') {
        current.step = 'app';
        current.busy = false;

        return message.send(
          '❌ *HEROKU REJECTED THE DEPLOYMENT!*\n\n' +
          (err || 'Please check your App Name and try again.') +
          '\n\nYour Session ID and SUDO are saved.\n' +
          'Please Send another app name now.'
        );
      }

      // DEPLOYMENT SUCCESS
      if (
        response.ok &&
        result.success &&
        result.setup_id
      ) {
        sessions.delete(sender);

        return message.send(
          '╭━━━〔 *DEPLOY SUCCESS* 〕━━━╮\n\n' +
          '✅ Your Bot Deployment Has Started!\n\n' +
          `📛 *APP NAME:* ${result.app || current.data.app_name}\n\n` +
          `🆔 *SETUP ID:* ${result.setup_id}\n\n` +
          '🚀 Heroku is setting up your bot.\n\n' +
          '👑 *MADE BY MR SAQLAIN*\n' +
          '╰━━━━━━━━━━━━━━━━━━━━╯'
        );
      }

      // OTHER DEPLOYMENT ERRORS
      current.step = 'app';
      current.busy = false;

      return message.send(
        '╭━━━〔 *DEPLOYMENT FAILED* 〕━━━╮\n\n' +
        '❌ ' + (err || `Deployment failed (HTTP ${response.status}).`) +
        '\n\nYour Session ID and SUDO are saved.\n' +
        'Send another App Name to retry.\n\n' +
        '╰━━━━━━━━━━━━━━━━━━━━╯'
      );

    } catch (error) {
      current.step = 'app';
      current.busy = false;

      return message.send(
        '╭━━━〔 *SERVER CONNECTION ERROR* 〕━━━╮\n\n' +
        '❌ ' + error.message +
        '\n\nYour Session ID and SUDO are saved.\n' +
        'Send an App Name again to retry.\n\n' +
        '╰━━━━━━━━━━━━━━━━━━━━╯'
      );
    }
  }
);

// MADE WITH LOVE BY MR SAQLAIN ❤️
