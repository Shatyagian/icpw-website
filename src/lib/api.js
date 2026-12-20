export async function api(path, options = {}) {
  const res = await fetch(path, {
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  })
  let data = null
  try { data = await res.json() } catch (_) {}
  if (!res.ok) {
    const err = new Error(data?.error || `Permintaan gagal (${res.status}). Pastikan server API berjalan (npm run server).`)
    err.status = res.status
    err.needsVerification = Boolean(data?.needsVerification)
    err.expired = Boolean(data?.expired)
    throw err
  }
  return data
}

export const apiGet = (path) => api(path)
export const apiPost = (path, body) => api(path, { method: 'POST', body: JSON.stringify(body || {}) })
export const apiPut = (path, body) => api(path, { method: 'PUT', body: JSON.stringify(body || {}) })
export const apiDelete = (path) => api(path, { method: 'DELETE' })
