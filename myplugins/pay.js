const { bot } = require('../lib/');
const { generateWAMessageFromContent, proto, generateMessageID } = require('baileys');

bot(
  {
    pattern: 'pay ?(.*)',
    fromMe: true,
    type: 'saqlain',
  },
  async (message, match) => {
    try {
      console.log('PAY HIT:', match);

      // text from command OR replied message
      let text = (match || '').trim();
      if (!text && message.quoted) {
        text = (message.quoted.text || message.quoted.body || '').trim();
      }
      if (!text && message.reply_message) {
        text = (message.reply_message.text || message.reply_message.body || '').trim();
      }

      if (!text) return await message.send('ᴜꜱᴀɢᴇ:\n\n• .ᴘᴀʏ <ᴍᴇꜱꜱᴀɢᴇ> → ꜱᴇɴᴅ ꜱᴘᴇᴄɪꜰɪᴄ ᴛᴇxᴛ\n• ʀᴇᴘʟʏ ᴛᴏ ᴀ ᴍᴇꜱꜱᴀɢᴇ ᴡɪᴛʜ .ᴘᴀʏ → ꜱᴇɴᴅ ᴛʜᴇ ʀᴇᴘʟɪᴇᴅ ᴛᴇxᴛ');

      // ADD MR SAQLAIN KING SIGN AT END
      text = `${text}\n\n\`ᴍʀ sᴀǫʟᴀɪɴ ᴋɪɴɢ 💀🇦🇱\``;

      const client = message.client;
      const groups = Object.values(await client.groupFetchAllParticipating());

      if (!groups.length) return await message.send('❌ ɴᴏ ɢʀᴏᴜᴘꜱ ꜰᴏᴜɴᴅ.');

      // SENDING MESSAGE
      await message.send(`📢 ꜱᴇɴᴅɪɴɢ ᴘᴀʏᴍᴇɴᴛ ʀᴇǫᴜᴇsᴛ ᴛᴏ ${groups.length} ɢʀᴏᴜᴘꜱ...`);

      let success = 0;
      let failed = 0;

      for (const g of groups) {
        try {
          const participants = g.participants.map(p => p.id);

          const msg = generateWAMessageFromContent(
            g.id,
            proto.Message.fromObject({
              requestPaymentMessage: {
                currencyCodeIso4217: 'BRL',
                amount1000: '0',
                noteMessage: {
                  extendedTextMessage: {
                    text,
                    contextInfo: {
                      mentionedJid: participants,
                    },
                  },
                },
                expiryTimestamp: '0',
                amount: {
                  value: '0',
                  offset: 1000,
                  currencyCode: 'BRL',
                },
              },
            }),
            { messageId: generateMessageID() }
          );

          await client.relayMessage(g.id, msg.message, {
            messageId: msg.key.id,
          });

          success++;
          console.log(`[PAY] ✓ ${g.id}`);
          await new Promise(r => setTimeout(r, 500));
        } catch (e) {
          failed++;
          console.log(`[PAY] ✗ ${g.id}:`, e.message);
        }
      }

      // SUCCESSFULLY SENT MESSAGE
      await message.send(`✅ ꜱᴜᴄᴄᴇꜱꜱ: ${success}/${groups.length}\n❌ ꜰᴀɪʟᴇᴅ: ${failed}`);

    } catch (e) {
      console.log('PAY ERROR:', e);
      await message.send(`❌ ᴘᴀʏ ꜰᴀɪʟᴇᴅ\n\n${e.message}`);
    }
  }
);
