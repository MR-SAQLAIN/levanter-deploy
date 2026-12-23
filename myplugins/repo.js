// LEVANTER MD DEPLOY - MR SAQLAIN
// When someone types repo, bot will send LEVANTER MD DEPLOY link + Support Group

const { bot } = require('../lib');

bot(
  {
    pattern: 'repo',
    desc: 'Get LEVANTER MD DEPLOY Link',
    type: 'saqlain',
  },
  async (message, match) => {
    let repoMsg = `╭───「 *LEVANTER MD DEPLOY* 」───╮\n\n` +
    `*👑 OWNER: MR SAQLAIN*\n` +
    `*🇵🇰 The Best Bot Developer In Pakistan*\n\n` +
    `*MR SAQLAIN* is a Trusted & Professional Developer.\n` +
    `He made deploying so easy for everyone.\n` +
    `No Scam, No Fake - 100% Real & Working.\n` +
    `Thousands of users trust *MR SAQLAIN*.\n` +
    `Best Support - Fast Reply - Trusted Person.\n\n` +
    `╭───「 *LEVANTER MD DEPLOY* 」───╮\n\n` +
    `🔗 *DEPLOY LINK:*\n` +
    `https://mr-saqlain-levanter-deploy.vercel.app/\n\n` +
    `*This Link Has 3 Buttons:*\n\n` +
    `*1. 🚀 DEPLOY BUTTON:*\n` +
    `With this button you can Deploy your LEVANTER MD Bot.\n` +
    `Just paste your Session ID, enter App Name, and your Bot will go Online.\n\n` +
    `*2. ✏️ EDIT BUTTON:*\n` +
    `With this button you can Edit your Bot Settings.\n` +
    `Session ID, Prefix, Sudo, Sticker Pack, Language, Warn Limit, Always Online, Auto Status View, all settings can be changed from here.\n\n` +
    `*3. 🗑️ REMOVE BUTTON:*\n` +
    `With this button you can Permanently Delete your Bot.\n` +
    `If you do not need your Bot anymore, you can Remove it forever with this button.\n\n` +
    `╭───「 *SUPPORT GROUP* 」───╮\n\n` +
    `*👥 Join Our Support Group For Help:*\n` +
    `https://chat.whatsapp.com/JR6SoWodvmcAjtBWZyP86e?s=cl&p=a&iam=2\n\n` +
    `If you have any problem in Deploy, Edit or Remove, join the Support Group and ask there.\n` +
    `MR SAQLAIN Team will help you.\n\n` +
    `╰──────────────────╯\n\n` +
    `*Made With Love By MR SAQLAIN ❤️*\n` +
    `*Contact Owner:* https://wa.me/message/TCBNO5HNJESKB1`;

    await message.send(repoMsg);
  }
);
