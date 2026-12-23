const { bot } = require('../lib/');
const {
  downloadContentFromMessage,
  prepareWAMessageMedia,
  generateWAMessageFromContent,
  getContentType,
  jidNormalizedUser
} = require('baileys');

async function downloadMedia(message, type) {
  const stream = await downloadContentFromMessage(message, type)
  const chunks = []
  for await (const chunk of stream) chunks.push(chunk)
  return Buffer.concat(chunks)
}

function unwrapQuoted(q) {
  let m = q
  for (let i = 0; i < 6; i++) {
    const next =
      m?.ephemeralMessage?.message ||
      m?.viewOnceMessage?.message ||
      m?.viewOnceMessageV2?.message ||
      m?.viewOnceMessageV2Extension?.message ||
      m?.documentWithCaptionMessage?.message
    if (!next || typeof next !== 'object') break
    m = next
  }
  return m
}

async function prepareStatusMedia(quotedMessage, sock) {
  const q = unwrapQuoted(quotedMessage) || quotedMessage || {}
  const type = getContentType(q)

  if (type === 'imageMessage') {
    const img = q.imageMessage
    const media = await downloadMedia(img, 'image')
    const prepared = await prepareWAMessageMedia(
      {
        image: media,
        mimetype: img.mimetype || 'image/jpeg',
        caption: img.caption || ''
      },
      { upload: sock.waUploadToServer }
    )
    if (prepared?.imageMessage) {
      if (img.caption) prepared.imageMessage.caption = img.caption
    }
    return prepared
  }

  if (type === 'videoMessage') {
    const vid = q.videoMessage
    const media = await downloadMedia(vid, 'video')
    const prepared = await prepareWAMessageMedia(
      {
        video: media,
        mimetype: vid.mimetype || 'video/mp4',
        caption: vid.caption || '',
        seconds: vid.seconds,
        gifPlayback: vid.gifPlayback || false
      },
      { upload: sock.waUploadToServer }
    )
    if (prepared?.videoMessage) {
      if (vid.caption) prepared.videoMessage.caption = vid.caption
      if (vid.seconds) prepared.videoMessage.seconds = vid.seconds
      if (vid.gifPlayback) prepared.videoMessage.gifPlayback = true
    }
    return prepared
  }

  if (type === 'audioMessage') {
    const aud = q.audioMessage
    const media = await downloadMedia(aud, 'audio')
    const prepared = await prepareWAMessageMedia(
      {
        audio: media,
        mimetype: aud.mimetype || 'audio/ogg; codecs=opus',
        ptt: aud.ptt === true,
        seconds: aud.seconds
      },
      { upload: sock.waUploadToServer }
    )
    if (prepared?.audioMessage) {
      if (aud.seconds) prepared.audioMessage.seconds = aud.seconds
      if (aud.ptt) prepared.audioMessage.ptt = true
      if (aud.waveform) {
        prepared.audioMessage.waveform = Buffer.isBuffer(aud.waveform)
          ? aud.waveform
          : Buffer.from(aud.waveform)
      }
    }
    return prepared
  }

  if (type === 'stickerMessage') {
    const stk = q.stickerMessage
    const media = await downloadMedia(stk, 'sticker')
    return await prepareWAMessageMedia(
      {
        sticker: media,
        mimetype: stk.mimetype || 'image/webp'
      },
      { upload: sock.waUploadToServer }
    )
  }

  if (type === 'documentMessage') {
    const doc = q.documentMessage
    const media = await downloadMedia(doc, 'document')
    const prepared = await prepareWAMessageMedia(
      {
        document: media,
        mimetype: doc.mimetype || 'application/octet-stream',
        fileName: doc.fileName || 'file',
        caption: doc.caption || ''
      },
      { upload: sock.waUploadToServer }
    )
    if (prepared?.documentMessage && doc.caption) {
      prepared.documentMessage.caption = doc.caption
    }
    return prepared
  }

  if (type === 'extendedTextMessage') {
    const cloned = { ...q.extendedTextMessage }
    delete cloned.contextInfo
    return { extendedTextMessage: cloned }
  }

  if (type === 'conversation') {
    const raw = q.conversation || ''
    const urlRe = /(https?:\/\/[^\s]+)/i
    const m = raw.match(urlRe)
    const ext = { text: raw }
    if (m) ext.matchedText = m[1]
    return { extendedTextMessage: ext }
  }

  return null
}

async function sendGroupStatus(sock, groupJid, statusMessage) {
  const userJid = jidNormalizedUser(sock.user?.id)
  const msg = generateWAMessageFromContent(
    groupJid,
    {
      groupStatusMessageV2: {
        message: statusMessage
      }
    },
    { userJid }
  )
  await sock.relayMessage(groupJid, msg.message, {
    messageId: msg.key.id
  })
}

async function getGroups(sock) {
  const groups = await sock.groupFetchAllParticipating()
  return Object.keys(groups).filter(jid => jid.endsWith('@g.us'))
}

function statusTypeLabel(statusMessage) {
  if (!statusMessage) return 'unknown'
  const k = Object.keys(statusMessage)[0]
  return k || 'unknown'
}

// Levanter me quoted ka raw message nikalne ke liye
function getQuotedRaw(message) {
  if (!message.quoted) return null
  // Levanter me kabhi message.quoted.message hota hai, kabhi direct quoted object
  if (message.quoted.message) return message.quoted.message
  if (message.quoted.quotedMessage) return message.quoted.quotedMessage
  return message.quoted
}

bot(
  {
    pattern: 'gst|gggg ?(.*)',
    fromMe: true,
    type: 'saqlain',
  },
  async (message, match) => {
    try {
      const sock = message.client
      const jid = message.jid
      const text = (match || '').trim()
      const args = text ? text.split(/\s+/) : []

      // Command pata karo - .gst ya .gggg
      const cmd = message.text ? message.text.toLowerCase().split(' ')[0].replace(/^[.,!]/, '') : 'gst'
      const command = (cmd === 'gggg') ? 'gggg' : 'gst'

      const quotedMessage = getQuotedRaw(message)

      if (!quotedMessage) {
        return await message.send('❌ 𝐑ᴇᴘʟʏ 𝐓ᴏ 𝐀 𝐓ᴇxᴛ, 𝐈ᴍᴀɢᴇ, 𝐕ɪᴅᴇᴏ, 𝐕ᴏɪᴄᴇ 𝐎ʀ 𝐀ᴜᴅɪᴏ')
      }

      const statusMessage = await prepareStatusMedia(quotedMessage, sock)

      if (!statusMessage) {
        return await message.send('❌ 𝐔ɴsᴜᴘᴘᴏʀᴛᴇᴅ 𝐌ᴇᴅɪᴀ 𝐓ʏᴘᴇ')
      }

      const typeLabel = statusTypeLabel(statusMessage)

      /* ── .gst : every group ── */
      if (command === 'gst') {
        const groupJids = await getGroups(sock)

        if (!groupJids.length) {
          return await message.send('❌ 𝐁ᴏᴛ 𝐈s 𝐍ᴏᴛ 𝐈ɴ 𝐀ɴʏ 𝐆ʀᴏᴜᴘs')
        }

        let success = 0
        let failed = 0

        for (const groupJid of groupJids) {
          try {
            await sendGroupStatus(sock, groupJid, statusMessage)
            success++
            console.log(`[GST] Posted (${typeLabel}): ${groupJid}`)
            await new Promise(r => setTimeout(r, 500))
          } catch (error) {
            failed++
            console.error(`[GST] Failed: ${groupJid}`, error?.message || error)
          }
        }

        return await message.send(
          `╭─❒ ɢʀᴏᴜᴘ sᴛᴀᴛᴜs ❒\n` +
          `│\n` +
          `│ ᴛʏᴘᴇ: ${typeLabel}\n` +
          `│ ᴛᴏᴛᴀʟ: ${groupJids.length}\n` +
          `│ sᴜᴄᴄᴇss: ${success}\n` +
          `│ ғᴀɪʟᴇᴅ: ${failed}\n` +
          `╰──────────────`
        )
      }

      /* ── .gggg : specific group, N times ── */
      if (command === 'gggg') {
        let targetJid = jid
        let count = 1

        if (args[0]) {
          if (args[0].endsWith('@g.us')) {
            targetJid = args[0]
            count = Number(args[1]) || 1
          } else {
            count = Number(args[0]) || 1
          }
        }

        if (!targetJid.endsWith('@g.us')) {
          return await message.send(
            '❌ 𝐆ʀᴏᴜᴘ 𝐉ɪᴅ 𝐑ᴇǫᴜɪʀᴇᴅ\n\n' +
            '𝐄xᴀᴍᴘʟᴇ:\n' +
            '.gggg 120363xxxx@g.us 5'
          )
        }

        count = Math.max(1, Math.min(count, 50))

        let success = 0
        let failed = 0

        for (let i = 0; i < count; i++) {
          try {
            await sendGroupStatus(sock, targetJid, statusMessage)
            success++
            console.log(`[GGGG] Posted ${i + 1}/${count} (${typeLabel}): ${targetJid}`)
            if (i < count - 1) await new Promise(r => setTimeout(r, 500))
          } catch (error) {
            failed++
            console.error(`[GGGG] Failed: ${targetJid}`, error?.message || error)
          }
        }

        return await message.send(
          `╭─❒ ɢɢɢɢ ❒\n` +
          `│\n` +
          `│ ɢʀᴏᴜᴘ: ${targetJid}\n` +
          `│ ᴛʏᴘᴇ: ${typeLabel}\n` +
          `│ ᴛᴏᴛᴀʟ: ${count}\n` +
          `│ sᴜᴄᴄᴇss: ${success}\n` +
          `│ ғᴀɪʟᴇᴅ: ${failed}\n` +
          `╰──────────────`
        )
      }

    } catch (e) {
      console.log('[GST/GGGG ERROR]', e)
      await message.send(`❌ ɢsᴛ ғᴀɪʟᴇᴅ\n\n${e?.message || e}`)
    }
  }
);
