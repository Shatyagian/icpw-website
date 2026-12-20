import './env.js'

const ACTION_LABELS = {
  register: '📝 REGISTER AKUN BARU',
  register_failed: '⚠️ REGISTER GAGAL',
  login: '🔐 LOGIN BERHASIL',
  login_failed: '🚨 LOGIN GAGAL',
  logout: '👋 LOGOUT',
  password_changed: '🔑 PASSWORD DIGANTI',
  user_created: '👤 ADMIN DIBUAT',
  user_deleted: '🗑️ ADMIN DIHAPUS',
  password_reset_requested: '🔂 PERMINTAAN RESET PASSWORD',
  password_reset: '🔑 PASSWORD DIRESET',
  email_verified: '✅ EMAIL TERVERIFIKASI',
  verification_email_sent: '📧 EMAIL VERIFIKASI DIKIRIM',
  verification_email_resent: '📧 EMAIL VERIFIKASI DIKIRIM ULANG',
  login_blocked_unverified: '⛔ LOGIN DIBLOKIR (BELUM VERIFIKASI)',
}

function formatTime(iso) {
  try {
    return new Date(iso).toLocaleString('id-ID', {
      timeZone: 'Asia/Jakarta',
      day: 'numeric', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    })
  } catch (_) { return iso }
}

/**
 * Send a copy of a login-history event to the owner's Telegram chat.
 * Requires TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID in server env.
 * Never includes passwords/tokens. Failures are swallowed (returns {ok:false}).
 */
export async function notifyTelegram(entry) {
  const token = process.env.TELEGRAM_BOT_TOKEN
  const chatId = process.env.TELEGRAM_CHAT_ID
  if (!token || !chatId) return { skipped: true }
  const label = ACTION_LABELS[entry.action] || `AKSI: ${entry.action}`
  const text = [
    `ICPW — ${label}`,
    `Pengguna: ${entry.username || '-'}${entry.name ? ` (${entry.name})` : ''}`,
    `Waktu: ${formatTime(entry.createdAt)} WIB`,
    `IP: ${entry.ip || '-'}`,
    `Perangkat: ${String(entry.userAgent || '-').slice(0, 120)}`,
  ].join('\n')
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) console.error('[ICPW] Telegram notify HTTP', res.status)
    return { ok: res.ok }
  } catch (e) {
    console.error('[ICPW] Telegram notify gagal:', e.message)
    return { ok: false }
  }
}
