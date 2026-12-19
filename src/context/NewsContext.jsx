import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { apiGet, apiPost, apiPut, apiDelete } from '../lib/api.js'
import { useAuth } from './AuthContext.jsx'

const NewsContext = createContext(null)

export function NewsProvider({ children }) {
  const { user } = useAuth()
  const [news, setNews] = useState([])
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    try {
      const n = await apiGet('/api/news')
      setNews(n.news || [])
      setError('')
      if (user) {
        try {
          const m = await apiGet('/api/admin/messages')
          setMessages(m.messages || [])
        } catch (_) { setMessages([]) }
      } else {
        setMessages([])
      }
    } catch (e) {
      setError(e.message || 'Gagal memuat data dari server.')
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => { refresh() }, [refresh])

  const slugify = (t) =>
    String(t || '').toLowerCase().trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')

  const addNews = useCallback(async (data) => {
    const d = await apiPost('/api/admin/news', { ...data, slug: data.slug || slugify(data.title) })
    setNews((p) => [d.news, ...p.filter((n) => n.id !== d.news.id)])
    return d.news
  }, [])

  const updateNews = useCallback(async (id, data) => {
    const d = await apiPut(`/api/admin/news/${id}`, { ...data, slug: data.slug || slugify(data.title) })
    setNews((p) => p.map((n) => (n.id === id ? d.news : n)))
    return d.news
  }, [])

  const deleteNews = useCallback(async (id) => {
    await apiDelete(`/api/admin/news/${id}`)
    setNews((p) => p.filter((n) => n.id !== id))
  }, [])

  const addMessage = useCallback(async (data) => {
    const d = await apiPost('/api/messages', data)
    return d.message
  }, [])

  const deleteMessage = useCallback(async (id) => {
    await apiDelete(`/api/admin/messages/${id}`)
    setMessages((p) => p.filter((m) => m.id !== id))
  }, [])

  const resetData = useCallback(async () => {
    await apiPost('/api/admin/reset', {})
    await refresh()
  }, [refresh])

  return (
    <NewsContext.Provider value={{ news, messages, loading, error, refresh, addNews, updateNews, deleteNews, addMessage, deleteMessage, resetData, slugify }}>
      {children}
    </NewsContext.Provider>
  )
}

export const useNews = () => useContext(NewsContext)
