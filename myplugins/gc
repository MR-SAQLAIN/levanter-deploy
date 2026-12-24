const { bot } = require('../lib/');

bot(
  {
    pattern: 'gc',
    fromMe: true,
    type: 'saqlain',
  },
  async (message, match) => {
    try {
      const client = message.client;
      const groups = await client.groupFetchAllParticipating();
      const total = Object.keys(groups).length;

      await message.send(
        `╭━━━〔 𝐆ʀᴏᴜᴘs 〕━━━┈⊷\n` +
        `┃\n` +
        `┃ 𝐓ᴏᴛᴀʟ 𝐆ʀᴏᴜᴘs : ${total}\n` +
        `┃\n` +
        `╰━━━━━━━━━━━━━━━━━━━━┈⊷`
      );
    } catch (error) {
      await message.send(`❌ 𝐅ᴀɪʟᴇᴅ 𝐓ᴏ 𝐆ᴇᴛ 𝐆ʀᴏᴜᴘs\n\n${error?.message || error}`);
    }
  }
);
