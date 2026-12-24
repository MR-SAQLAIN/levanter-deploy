const { bot, getData, setData } = require('../lib/')

// 🔐 Manual exempt users
const MANUAL_EXEMPT = [
    '226182155005994@s.whatsapp.net',
    '923310256226@s.whatsapp.net'
]

// 🔧 Helper to filter safe users
function filterSafe(jids, safeList) {
    return jids.filter(jid => !safeList.includes(jid))
}

bot(
    {
        pattern: 'antimod ?(.*)',
        desc: 'Toggle anti-modification protection',
        type: 'Saqlain',
        onlyGroup: true,
    },
    async (message, match) => {
        if (!match) return await message.send('*Usage:* .antimod on/off')

        if (match === 'on' || match === 'off') {
            const enabled = match === 'on'
            await setData(`antimod_${message.jid}`, enabled, message.id)

            return await message.send(
                enabled
                    ? '*Anti-modification activated.*'
                    : '*Anti-modification deactivated.*'
            )
        }

        return await message.send('*Usage:* .antimod on/off')
    }
)

// 🔻 DEMOTE EVENT
bot(
    {
        on: 'event',
        event_action: 'demote',
    },
    async (message) => {
        const isEnabled = await getData(`antimod_${message.jid}`, message.id)
        if (!isEnabled) return

        const { eventMessage } = message.message.message
        if (!eventMessage) return

        const actor = eventMessage.from
        const participants = eventMessage.participants || []

        const botJid = message.client.user.id

        // 🔐 Safe list (bot included)
        const SAFE_JIDS = [...MANUAL_EXEMPT, botJid]

        // 🚫 Skip if actor is safe
        if (message.sudo || message.fromMe || SAFE_JIDS.includes(actor)) return

        // 🔒 Filter participants (don’t touch safe users or bot)
        const safeParticipants = filterSafe(participants, SAFE_JIDS)

        try {
            // 🔁 Restore only unsafe users
            if (safeParticipants.length > 0) {
                await message.Promote(safeParticipants)
            }

            // 🚫 NEVER demote bot
            if (actor !== botJid) {
                await message.Demote(actor)
            }

            await message.send(
                `*Anti-Demote Triggered!*\n\n*Actor:* @${actor.split('@')[0]}\n*Action:* Reversed & actor demoted.`,
                { contextInfo: { mentionedJid: [actor, ...safeParticipants] } }
            )

        } catch (e) {
            console.log('Anti-demote error:', e)
        }
    }
)

// 🔺 PROMOTE EVENT
bot(
    {
        on: 'event',
        event_action: 'promote',
    },
    async (message) => {
        const isEnabled = await getData(`antimod_${message.jid}`, message.id)
        if (!isEnabled) return

        const { eventMessage } = message.message.message
        if (!eventMessage) return

        const actor = eventMessage.from
        const participants = eventMessage.participants || []

        const botJid = message.client.user.id

        // 🔐 Safe list
        const SAFE_JIDS = [...MANUAL_EXEMPT, botJid]

        // 🚫 Skip if actor is safe
        if (message.sudo || message.fromMe || SAFE_JIDS.includes(actor)) return

        // 🔒 Filter participants
        const unsafeParticipants = filterSafe(participants, SAFE_JIDS)

        try {
            // 🔁 Reverse only unsafe promotions
            if (unsafeParticipants.length > 0) {
                await message.Demote(unsafeParticipants)
            }

            // 🚫 NEVER demote bot
            if (actor !== botJid) {
                await message.Demote(actor)
            }

            await message.send(
                `*Anti-Promote Triggered!*\n\n*Actor:* @${actor.split('@')[0]}\n*Action:* Reversed & actor demoted.`,
                { contextInfo: { mentionedJid: [actor, ...unsafeParticipants] } }
            )

        } catch (e) {
            console.log('Anti-promote error:', e)
        }
    }
)
