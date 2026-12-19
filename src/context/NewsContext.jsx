import { createContext, useContext, useEffect, useState } from 'react'
import { seedNews, seedMessages } from '../data/seed.js'

const NewsContext = createContext(null)

function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    if (raw) return JSON.parse(raw)
  } catch (_) {}
  return fallback
}

export function NewsProvider({ children }) {
  const [news, setNews] = useState(() => load('icpw_news', seedNews))
  const [messages, setMessages] = useState(() => load('icpw_messages', seedMessages))

  useEffect(() => { localStorage.setItem('icpw_news', JSON.stringify(news)) }, [news])
  useEffect(() => { localStorage.setItem('icpw_messages', JSON.stringify(messages)) }, [messages])

  const slugify = (t) =>
    t.toLowerCase().trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')

  const addNews = (data) => {
    const item = { ...data, id: Date.now().toString(), slug: data.slug || slugify(data.title) }
    setNews((p) => [item, ...p])
    return item
  }

  const updateNews = (id, data) => {
    setNews((p) => p.map((n) => (n.id === id ? { ...n, ...data, slug: data.slug || slugify(data.title) } : n)))
  }

  const deleteNews = (id) => setNews((p) => p.filter((n) => n.id !== id))

  const addMessage = (data) => {
    setMessages((p) => [{ ...data, id: Date.now().toString(), date: new Date().toISOString() }, ...p])
  }

  const deleteMessage = (id) => setMessages((p) => p.filter((m) => m.id !== id))

  const resetData = () => { setNews(seedNews); setMessages(seedMessages) }

  return (
    <NewsContext.Provider value={{ news, messages, addNews, updateNews, deleteNews, addMessage, deleteMessage, resetData, slugify }}>
      {children}
    </NewsContext.Provider>
  )
}

export const useNews = () => useContext(NewsContext)
