const { bot, isUrl, getData, setData } = require('../lib/');

// 🔹 Defaults
const DEFAULTS = {
  enabled: false,
  limit: 6,
  cooldown: 2 * 60 * 1000,
  allowed: [],
  mode: "warn",
  message: ""
};

// Runtime trackers
const linkCount = {};
const lastTime = {};
const warned = {};
const processedMsgs = new Set();

// 🔹 Get settings
async function getSettings(jid) {
  let data = await getData(`antilink_${jid}`);

  if (!data) {
    data = { ...DEFAULTS };
    await setData(`antilink_${jid}`, data);
  }

  return { ...DEFAULTS, ...data };
}

// 🔹 Save settings
async function saveSettings(jid, newData) {
  const old = await getSettings(jid);
  const updated = { ...old, ...newData };
  await setData(`antilink_${jid}`, updated);
  return updated;
}

// 🎛️ COMMAND PANEL
bot(
  {
    pattern: 'slink ?(.*)',
    fromMe: true,
    onlyGroup: true,
    desc: 'Anti-link control panel',
    type: 'Saqlain'
  },
  async (message, match) => {
    const args = match.trim().split(' ');
    const cmd = args[0]?.toLowerCase();

    const data = await getSettings(message.jid);

    if (!cmd) {
      return await message.send(
        `*Anti-Link Settings*\n\n` +
        `Status: ${data.enabled ? 'ON' : 'OFF'}\n` +
        `Mode: ${data.mode}\n` +
        `Message: ${data.message || 'Not set'}\n` +
        `Limit: ${data.limit}\n` +
        `Cooldown: ${data.cooldown / 1000}s\n` +
        `Allowed:\n${data.allowed.join('\n') || 'No allowed links'}`
      );
    }

    // ✅ SET WARN MESSAGE
    if (cmd === 'set') {
      const txt = match.trim().slice(3).trim();
      if (!txt) return await message.send('_Usage: .slink set (message)_');
      await saveSettings(message.jid, { message: txt });
      return await message.send('_Warn message saved_');
    }

    if (cmd === 'on') {
      await saveSettings(message.jid, { enabled: true });
      return await message.send('_Anti-link enabled_');
    }

    if (cmd === 'off') {
      await saveSettings(message.jid, { enabled: false });
      return await message.send('_Anti-link disabled_');
    }

    // ✅ MODE CONTROL
    if (cmd === 'null') {
      await saveSettings(message.jid, { mode: 'null' });
      return await message.send('_Mode set to NULL (delete only)_');
    }

    if (cmd === 'warn') {
      await saveSettings(message.jid, { mode: 'warn' });
      return await message.send('_Mode set to WARN (warn + delete)_');
    }

    if (cmd === 'cooldown') {
      const num = parseInt(args[1]);

      if (!isNaN(num) && num > 0) {
        await saveSettings(message.jid, { cooldown: num * 1000 });
        return await message.send(`_Cooldown set to ${num}s_`);
      }
    }

    // ✅ ALLOW LINK
    if (cmd === 'allow') {
      const link = args.slice(1).join(' ');

      if (link) {
        const current = data.allowed || [];

        if (!current.includes(link.trim())) {
          current.push(link.trim());
        }

        await saveSettings(message.jid, { allowed: current });

        return await message.send('_Link added to allowed list_');
      }
    }

    // ✅ REMOVE ALLOWED LINK
    if (cmd === 'remove') {
      const link = args.slice(1).join(' ');

      if (link) {
        const current = data.allowed || [];

        const filtered = current.filter(
          l => l.trim() !== link.trim()
        );

        await saveSettings(message.jid, { allowed: filtered });

        return await message.send('_Link removed from allowed list_');
      }
    }

    const num = parseInt(cmd);

    if (!isNaN(num) && num > 0) {
      await saveSettings(message.jid, { limit: num });
      return await message.send(`_Limit set to ${num}_`);
    }

    return await message.send('_Invalid command_');
  }
);

// 🔍 MAIN LISTENER
bot(
  {
    on: 'text',
    fromMe: false,
    onlyGroup: true,
  },
  async (message) => {
    try {
      const msgId = message.message?.key?.id;

      if (msgId) {
        if (processedMsgs.has(msgId)) return;

        processedMsgs.add(msgId);
        setTimeout(() => processedMsgs.delete(msgId), 60000);
      }

      const sender =
        message.message?.key?.participant || message.participant;

      if (!sender) return;

      const text = message.text || '';

      if (!text) return;

      const settings = await getSettings(message.jid);

      if (!settings.enabled) return;

      const { limit, cooldown, allowed, mode } = settings;

      // ✅ FIXED LINK DETECTION
      const hasLink = /(?:https?:\/\/)?(?:www\.)?(?:chat\.whatsapp\.com|wa\.me|whatsapp\.com\/channel)(?:\/[^\s]*)?/i.test(text);

      if (!hasLink) return;

      if (allowed && allowed.some(link => text.includes(link))) return;

      // ✅ FIXED DELETE MESSAGE
      const key = message.message?.key;

      if (!key?.id) return;

      await message.client.sendMessage(message.jid, {
        delete: key
      });

      const meta = await message.client.groupMetadata(message.jid);

      const admins = meta.participants
        .filter(p => p.admin !== null)
        .map(p => p.id);

      if (admins.includes(sender)) return;

      const keyCount = `${message.jid}_${sender}`;
      const now = Date.now();

      if (!lastTime[keyCount] || now - lastTime[keyCount] > cooldown) {
        linkCount[keyCount] = 0;
        delete warned[keyCount];
      }

      lastTime[keyCount] = now;
      linkCount[keyCount] = (linkCount[keyCount] || 0) + 1;

      // 🚫 Kick first if limit reached
      if (linkCount[keyCount] >= limit) {
        await message.Kick(sender, message.jid);

        delete linkCount[keyCount];
        delete lastTime[keyCount];
        delete warned[keyCount];
        return;
      }

      // ⚠️ Warn only once (custom message from .slink set)
      if (
        mode === 'warn' &&
        linkCount[keyCount] < limit &&
        !warned[keyCount] &&
        settings.message
      ) {
        warned[keyCount] = true;

        await message.client.sendMessage(message.jid, {
          text: `@${sender.split('@')[0]} ${settings.message.replace(/@user/gi, '').trim()}`,
          mentions: [sender],
        });
      }

    } catch (err) {
      console.log(err);
    }
  }
);
