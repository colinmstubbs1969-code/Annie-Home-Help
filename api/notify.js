// Vercel serverless function: sends Web Push notifications when a swap/cover
// row changes. Invoked by Supabase database triggers (pg_net) on INSERT/UPDATE.
import webpush from 'web-push'

const SUPABASE_URL = process.env.SUPABASE_URL
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY
const SECRET = process.env.ANNIE_WEBHOOK_SECRET

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function fmt(iso) {
  if (!iso) return ''
  const [y, m, d] = iso.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  return `${DOW[dt.getUTCDay()]} ${d} ${MONTHS[m - 1]}`
}

async function sb(path) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
  })
  if (!res.ok) throw new Error(`Supabase ${path}: ${res.status}`)
  return res.json()
}

async function deleteSub(endpoint) {
  await fetch(
    `${SUPABASE_URL}/rest/v1/push_subscriptions?endpoint=eq.${encodeURIComponent(endpoint)}`,
    {
      method: 'DELETE',
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
    },
  )
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' })
  if (!SECRET || req.headers['x-annie-secret'] !== SECRET) {
    return res.status(401).json({ error: 'unauthorized' })
  }
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !process.env.VAPID_PRIVATE_KEY) {
    return res.status(500).json({ error: 'not configured' })
  }

  let payload = req.body
  if (typeof payload === 'string') {
    try {
      payload = JSON.parse(payload)
    } catch {
      return res.status(400).json({ error: 'bad json' })
    }
  }
  const { table, type, record, old_record } = payload || {}
  if (!table || !record) return res.status(400).json({ error: 'missing fields' })

  // Work out who to notify and what to say.
  const people = await sb('people?select=id,name')
  const name = (id) => people.find((p) => p.id === id)?.name || id

  let recipients = []
  let title = 'Annie Home Help'
  let body = ''

  if (table === 'swap_requests') {
    if (type === 'INSERT') {
      recipients = [record.to_person_id]
      title = 'Swap request'
      body = `${name(record.from_person_id)} wants your ${fmt(record.to_date)} (giving you their ${fmt(record.from_date)}).`
    } else if (type === 'UPDATE' && record.status !== old_record?.status && record.status !== 'pending') {
      recipients = [record.from_person_id]
      title = record.status === 'accepted' ? 'Swap accepted' : 'Swap declined'
      body = `${name(record.to_person_id)} ${record.status} your swap for ${fmt(record.to_date)}.`
    }
  } else if (table === 'cover_requests') {
    if (type === 'INSERT') {
      recipients = people.map((p) => p.id).filter((id) => id !== record.requester_id)
      title = 'Cover needed'
      body = `${name(record.requester_id)} needs cover on ${fmt(record.date)}.`
    } else if (type === 'UPDATE' && record.status === 'covered' && old_record?.status !== 'covered') {
      recipients = [record.requester_id]
      title = 'Cover sorted'
      body = `${name(record.covered_by)} is covering your ${fmt(record.date)}.`
    }
  }

  if (recipients.length === 0) return res.status(200).json({ sent: 0, skipped: true })

  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || 'mailto:annie@example.com',
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY,
  )

  const list = recipients.map((r) => `"${r}"`).join(',')
  const subs = await sb(
    `push_subscriptions?person_id=in.(${list})&select=endpoint,subscription`,
  )

  const message = JSON.stringify({ title, body, url: '/' })
  let sent = 0
  await Promise.all(
    subs.map(async (row) => {
      try {
        await webpush.sendNotification(row.subscription, message)
        sent++
      } catch (err) {
        if (err && (err.statusCode === 404 || err.statusCode === 410)) {
          await deleteSub(row.endpoint)
        }
      }
    }),
  )

  return res.status(200).json({ sent })
}
