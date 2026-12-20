import './env.js'

/**
 * Pengiriman email via Brevo (Sendinblue) REST API.
 * Butuh env: BREVO_API_KEY, BREVO_SENDER_EMAIL, BREVO_SENDER_NAME (opsional).
 * Semua fungsi gagal dengan throw agar caller bisa memutuskan (tidak pernah menelan error).
 */
const BREVO_API = 'https://api.brevo.com/v3/'

export const emailConfigured = () =>
  Boolean(process.env.BREVO_API_KEY && process.env.BREVO_SENDER_EMAIL)

async function sendEmail({ to, toName, subject, html, text }) {
  if (!emailConfigured()) {
    throw new Error('Email belum dikonfigurasi: isi BREVO_API_KEY dan BREVO_SENDER_EMAIL di .env / environment variables.')
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(to || ''))) {
    throw new Error('Alamat email penerima tidak valid.')
  }
  const res = await fetch(`${BREVO_API}smtp/email`, {
    method: 'POST',
    headers: {
      'api-key': process.env.BREVO_API_KEY,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      sender: {
        name: process.env.BREVO_SENDER_NAME || 'ICPW',
        email: process.env.BREVO_SENDER_EMAIL,
      },
      to: [{ email: String(to).trim(), name: String(toName || '').trim() || undefined }],
      subject,
      htmlContent: html,
      textContent: text,
    }),
    signal: AbortSignal.timeout(10000),
  })
  if (!res.ok) {
    let detail = ''
    try {
      const body = await res.json()
      detail = body?.message || body?.code || JSON.stringify(body)
    } catch (_) { /* body bukan JSON */ }
    throw new Error(`Brevo HTTP ${res.status}${detail ? `: ${detail}` : ''}`)
  }
  return true
}

function baseHtml(inner) {
  return `<!DOCTYPE html><html lang="id"><body style="margin:0;padding:0;background:#f4f2ee;font-family:Segoe UI,Roboto,Arial,sans-serif;color:#1D1719;">
  <div style="max-width:520px;margin:0 auto;padding:28px 16px;">
    <div style="background:#171214;border-radius:16px 16px 0 0;padding:18px 24px;text-align:center;">
      <span style="font-size:22px;font-weight:900;color:#fff;letter-spacing:2px;">ICPW</span><br>
      <span style="font-size:10px;color:#FFC91F;letter-spacing:1px;text-transform:uppercase;font-weight:700;">Indonesian Civilian Police Watch</span>
    </div>
    <div style="background:#fff;border-radius:0 0 16px 16px;padding:28px 26px;line-height:1.7;font-size:15px;">
      ${inner}
    </div>
    <p style="text-align:center;font-size:12px;color:#6B6259;padding:14px 8px;">Email otomatis dari sistem ICPW — jangan balas email ini.</p>
  </div>
</body></html>`
}

/**
 * Kirim email reset password.
 * @param {{to:string,toName?:string,resetUrl:string,appUrl?:string}} opts
 */
export async function sendPasswordResetEmail({ to, toName, resetUrl, appUrl }) {
  const home = appUrl || process.env.APP_URL || '/'
  const subject = 'Reset Password Akun Admin ICPW'
  const html = baseHtml(`
    <h2 style="margin:0 0 8px;font-size:19px;">Reset Password Anda</h2>
    <p>Halo <strong>${(toName || 'Admin')}</strong>,</p>
    <p>Kami menerima permintaan reset password untuk akun Anda di website ICPW. Klik tombol di bawah ini untuk membuat password baru:</p>
    <p style="text-align:center;margin:26px 0;">
      <a href="${resetUrl}" style="display:inline-block;background:#D92323;color:#fff;font-weight:700;font-size:15px;padding:13px 34px;border-radius:999px;text-decoration:none;">Buat Password Baru</a>
    </p>
    <p style="color:#6B6259;font-size:13px;">Jika tombol tidak berfungsi, salin dan buka tautan ini di browser:<br><a href="${resetUrl}" style="color:#D92323;word-break:break-all;">${resetUrl}</a></p>
    <p style="color:#6B6259;font-size:13px;">Tautan ini berlaku <strong>1 jam</strong> dan hanya bisa dipakai sekali. Jika Anda tidak merasa meminta reset password, abaikan saja email ini — password Anda tidak akan berubah.</p>
    <hr style="border:none;border-top:1px solid #E3DDD3;margin:20px 0;">
    <p style="font-size:13px;color:#6B6259;">Setelah password diganti, Anda perlu <a href="${home}/login" style="color:#D92323;">login ulang</a> dengan password yang baru.</p>
  `)
  const text =
    `Reset Password Akun Admin ICPW\n\n` +
    `Halo ${toName || 'Admin'},\n\n` +
    `Klik tautan berikut untuk membuat password baru (berlaku 1 jam, sekali pakai):\n${resetUrl}\n\n` +
    `Jika tidak merasa meminta reset password, abaikan email ini.`
  return sendEmail({ to, toName, subject, html, text })
}

/**
 * Kirim email verifikasi akun admin baru.
 * @param {{to:string,toName?:string,verifyUrl:string,appUrl?:string}} opts
 */
export async function sendVerificationEmail({ to, toName, verifyUrl, appUrl }) {
  const home = appUrl || process.env.APP_URL || '/'
  const subject = 'Verifikasi Akun Admin ICPW'
  const html = baseHtml(`
    <h2 style="margin:0 0 8px;font-size:19px;">Verifikasi Email Anda</h2>
    <p>Halo <strong>${(toName || 'Admin')}</strong>,</p>
    <p>Akun admin atas nama <strong>${(toName || '')}</strong> baru saja dibuat di website ICPW. Untuk mengaktifkan akun dan bisa login, klik tombol di bawah ini:</p>
    <p style="text-align:center;margin:26px 0;">
      <a href="${verifyUrl}" style="display:inline-block;background:#D92323;color:#fff;font-weight:700;font-size:15px;padding:13px 34px;border-radius:999px;text-decoration:none;">Verifikasi Akun Saya</a>
    </p>
    <p style="color:#6B6259;font-size:13px;">Jika tombol tidak berfungsi, salin dan buka tautan ini di browser:<br><a href="${verifyUrl}" style="color:#D92323;word-break:break-all;">${verifyUrl}</a></p>
    <p style="color:#6B6259;font-size:13px;">Tautan ini berlaku <strong>48 jam</strong>. Jika Anda tidak merasa membuat akun ini, abaikan saja email ini.</p>
    <hr style="border:none;border-top:1px solid #E3DDD3;margin:20px 0;">
    <p style="font-size:13px;color:#6B6259;">Setelah akun terverifikasi, Anda dapat masuk ke dashboard melalui halaman <a href="${home}/login" style="color:#D92323;">Login Admin</a>.</p>
  `)
  const text =
    `Verifikasi Akun Admin ICPW\n\n` +
    `Halo ${toName || 'Admin'},\n\n` +
    `Klik tautan berikut untuk mengaktifkan akun Anda (berlaku 48 jam):\n${verifyUrl}\n\n` +
    `Jika tidak merasa membuat akun ini, abaikan email ini.`
  return sendEmail({ to, toName, subject, html, text })
}
