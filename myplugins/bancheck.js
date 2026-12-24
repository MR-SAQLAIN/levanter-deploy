const { bot } = require('../lib/');
const BARON_API_BASE = 'https://baron0.com';
const BARON_API_KEY = 'bk_v1_x1venV8s2_MYdvN7Up0WG1cl5v_Bizqjc-iMCidpysOPgXX2KCQ0-ZYD-f_i4d1FqaoQLNxVSSSjWEn4xIkVQCUVY4XMj4gizxu6pTM8HlUOxStgezko6NvPnNIqv5pYatVRknX_IPd-r4ZX9ob11oloSzI2h4nDSnBkDV4JZOPdS8WPgCe-llyutoZTVUgjmexNkW0GffgYcZ1QCoBgF62qxgcLgTg3CLJ5dSGU7FDGoRk9KNC5qSYU6UVMuUiKgiURO1lbbUqpvp34-z7ddWXDZcb_TZbWxRw5n_V4vHTg8EwwN4pOvI3N6M2k5eBZuvznEZ6hNdPdrWbmh53p1cXbEASA3hCYdN9AJev59mtwg0iBOBsbt9gq0RpPHeWujYAh2LXvmgGB7A1bzYvReQlYYz2EMR7WBTYL0nMJmPelnI2B32ZbkcE_NB5VrBI2KJwWoAZTgrULTSRQca9OvJxqPIyaHsE5a4M9ZQaKVjw-tVVyfYGi7zL8Alg_PBRHrAcysi7KzMQ_SWERRhq7sBbn-6Aou-elAXdOgmgyT36smE58OPzm1CKyRJFRkj5nVRZU4boiMXfHrvvMEQ4';
function normalizeNumber(input) {
  if (!input) return null;
  let num = String(input).replace(/[^0-9+]/g, '');
  if (!num) return null;
  if (num.startsWith('+')) num = num.slice(1);
  if (num.endsWith('@s.whatsapp.net')) {
    num = num.replace('@s.whatsapp.net', '');
  }
  if (num.length < 8 || num.length > 15) return null;
  return num;
}

function getCountry(num) {
  const codes = [
    ['1', 'United States/Canada'], ['20', 'Egypt'], ['27', 'South Africa'],
    ['30', 'Greece'], ['31', 'Netherlands'], ['33', 'France'],
    ['34', 'Spain'], ['36', 'Hungary'], ['39', 'Italy'],
    ['43', 'Austria'], ['44', 'United Kingdom'], ['45', 'Denmark'],
    ['46', 'Sweden'], ['47', 'Norway'], ['48', 'Poland'],
    ['49', 'Germany'], ['51', 'Peru'], ['52', 'Mexico'],
    ['54', 'Argentina'], ['55', 'Brazil'], ['56', 'Chile'],
    ['57', 'Colombia'], ['58', 'Venezuela'], ['60', 'Malaysia'],
    ['61', 'Australia'], ['62', 'Indonesia'], ['63', 'Philippines'],
    ['64', 'New Zealand'], ['65', 'Singapore'], ['66', 'Thailand'],
    ['81', 'Japan'], ['82', 'South Korea'], ['84', 'Vietnam'],
    ['86', 'China'], ['90', 'Turkey'], ['91', 'India'],
    ['92', 'Pakistan'], ['93', 'Afghanistan'], ['94', 'Sri Lanka'],
    ['95', 'Myanmar'], ['98', 'Iran'],
    ['212', 'Morocco'], ['213', 'Algeria'], ['216', 'Tunisia'],
    ['218', 'Libya'], ['220', 'Gambia'], ['221', 'Senegal'],
    ['222', 'Mauritania'], ['223', 'Mali'], ['224', 'Guinea'],
    ['225', 'Ivory Coast'], ['226', 'Burkina Faso'], ['227', 'Niger'],
    ['228', 'Togo'], ['229', 'Benin'], ['230', 'Mauritius'],
    ['231', 'Liberia'], ['232', 'Sierra Leone'], ['233', 'Ghana'],
    ['234', 'Nigeria'], ['235', 'Chad'], ['237', 'Cameroon'],
    ['243', 'DR Congo'], ['254', 'Kenya'], ['255', 'Tanzania'],
    ['256', 'Uganda'], ['257', 'Burundi'], ['258', 'Mozambique'],
    ['260', 'Zambia'], ['263', 'Zimbabwe'], ['267', 'Botswana'],
    ['268', 'Eswatini'], ['269', 'Comoros'],
  ];
  const sorted = codes.slice().sort((a, b) => b[0].length - a[0].length);
  for (const [code, name] of sorted) {
    if (num.startsWith(code)) return name;
  }
  return 'Unknown';
}

async function checkWithBaron(number) {
  if (!BARON_API_KEY) throw new Error('Baron API key is not configured. Add BANCHECK_API_KEY to your environment variables.');

  const res = await fetch(`${BARON_API_BASE}/api/v2/check`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${BARON_API_KEY}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ number: `+${number}` }),
    signal: AbortSignal.timeout(20000),
  });

  let body;
  try {
    body = await res.json();
  } catch (_) {
    throw new Error(`Baron API returned HTTP ${res.status} with a non-JSON response`);
  }

  if (!res.ok) {
    const detail = body?.detail || body?.error || `HTTP ${res.status}`;
    throw new Error(`${body?.title || 'Baron API error'}: ${detail}`);
  }
  if (typeof body?.banned !== 'boolean') {
    throw new Error('Baron API returned an invalid ban result');
  }
  return body;
}

async function bancheckHandler(message, match) {
  const client = message.client;

  const react = async (emoji) => {
    try {
      if (message.react) return await message.react(emoji);
      await client.sendMessage(message.key.remoteJid, { react: { text: emoji, key: message.key } });
    } catch {}
  };

  // 1. Reply se number
  let target = null;
  try {
    const who = message.quoted?.participant || message.quoted?.sender || message.quoted?.jid;
    if (who) target = normalizeNumber(who);

    if (!target) {
      const contextInfo = message.message?.extendedTextMessage?.contextInfo || message.message?.imageMessage?.contextInfo;
      const who2 = contextInfo?.participant || contextInfo?.remoteJid;
      if (who2 && String(who2).endsWith('@s.whatsapp.net')) target = normalizeNumber(who2);
    }
  } catch {}

  // 2. match se number
  if (!target) {
    target = normalizeNumber(String(match || '').trim());
  }

  // 3. Pure message se number - YE FIX HAI
  if (!target) {
    const fullText = message.text || message.body || message.message?.conversation || message.message?.extendedTextMessage?.text || '';
    const cleaned = String(fullText).replace(/^\.?(bancheck|checkban|isbanned)\s*/i, '');
    target = normalizeNumber(cleaned.trim());
  }

  if (!target) {
    return await message.send(
      `*╔══ 🛡️ ʙᴀɴ ᴄʜᴇᴄᴋᴇʀ ══╗*\n` +
      `║  ʙᴀʀᴏɴ ᴀᴘɪ ᴠᴇʀɪꜰɪᴄᴀᴛɪᴏɴ  ║\n` +
      `╚════════════════════╝\n\n` +
      `*ᴜsᴀɢᴇ:*\n` +
      `▸ ʀᴇᴘʟʏ ᴛᴏ ᴀ ᴜsᴇʀ + *.bancheck*\n` +
      `▸ .bancheck <ɴᴜᴍʙᴇʀ>\n` +
      `*ᴇxᴀᴍᴘʟᴇ:* .bancheck 923001234567`
    );
  }

  try {
    await react('⏳');

    const baron = await checkWithBaron(target);
    const isBanned = baron.banned === true;
    const country = getCountry(target);

    const statusIcon = isBanned ? '🔴' : '🟢';
    const statusText = isBanned ? 'ʙᴀɴɴᴇᴅ' : 'ᴀᴄᴛɪᴠᴇ (ᴜɴʙᴀɴɴᴇᴅ)';
    const reasonText = baron.reason ? `\n┃ 📝 ʀᴇᴀsᴏɴ: ${baron.reason}` : '';

    const resultText =
      `╭━━━〔 ☠️ ʙᴀɴ ᴄʜᴇᴄᴋᴇʀ ☠️ 〕━━━┈⊷\n` +
      `┃\n` +
      `┃ 📱 ɴᴜᴍʙᴇʀ: +${target}\n` +
      `┃ 🌍 ʀᴇɢɪᴏɴ: ${country}\n` +
      `┃ \n` +
      `┃ 📊 sᴛᴀᴛᴜs: ${statusIcon} *${statusText}*${reasonText}\n` +
      `┃\n` +
      `╰━━━━━━━━━━━━━━━━━━━━┈⊷\n\n` +
      `> 🛡️ ᴠᴇʀɪꜰɪᴇᴅ ʙʏ ᴍʀ sᴀǫʟᴀɪɴ ʜᴀᴄᴋᴇʀ` ;

    await message.send(resultText);
    await react('✅');

  } catch (error) {
    console.error('[BanChecker] API failed:', error.message);
    await react('❌');
    return await message.send(`❌ ʙᴀɴ ᴄʜᴇᴋᴇʀ ꜰᴀɪʟᴇᴅ:\n${error.message}`);
  }
}

bot({ pattern: 'bancheck ?(.*)', fromMe: true, type: 'saqlain' }, bancheckHandler);
bot({ pattern: 'checkban ?(.*)', fromMe: true, type: 'saqlain' }, bancheckHandler);
bot({ pattern: 'isbanned ?(.*)', fromMe: true, type: 'saqlain' }, bancheckHandler);
