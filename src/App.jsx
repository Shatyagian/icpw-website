import { Routes, Route, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { NewsProvider } from './context/NewsContext.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import Navbar from './components/Navbar.jsx'
import Footer from './components/Footer.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import AdminLayout from './components/AdminLayout.jsx'
import Home from './pages/Home.jsx'
import About from './pages/About.jsx'
import News from './pages/News.jsx'
import NewsDetail from './pages/NewsDetail.jsx'
import Activities from './pages/Activities.jsx'
import Contact from './pages/Contact.jsx'
import NotFound from './pages/NotFound.jsx'
import Login from './pages/admin/Login.jsx'
import VerifyEmail from './pages/admin/VerifyEmail.jsx'
import ForgotPassword from './pages/admin/ForgotPassword.jsx'
import ResetPassword from './pages/admin/ResetPassword.jsx'
import Dashboard from './pages/admin/Dashboard.jsx'
import NewsManage from './pages/admin/NewsManage.jsx'
import NewsForm from './pages/admin/NewsForm.jsx'
import Messages from './pages/admin/Messages.jsx'
import Register from './pages/admin/Register.jsx'
import Users from './pages/admin/Users.jsx'
import LoginHistory from './pages/admin/LoginHistory.jsx'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0 })
    // Subtle digital feel: gentle fade-rise for cards/panels as they enter the viewport.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const targets = document.querySelectorAll(
      '.feature-card,.news-card,.info-card,.cta-card,.agenda-item,.gallery-item,.stat-card,.panel,.about-img,.hero-card'
    )
    if (!('IntersectionObserver' in window)) return
    targets.forEach((el) => el.classList.add('reveal'))
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target) }
      })
    }, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' })
    targets.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [pathname])
  return null
}

function Shell() {
  const { pathname } = useLocation()
  const isAdmin = pathname.startsWith('/admin')

  if (isAdmin) {
    return (
      <Routes>
        <Route element={<AdminLayout />}>
          <Route path="/admin" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/admin/berita" element={<ProtectedRoute><NewsManage /></ProtectedRoute>} />
          <Route path="/admin/berita/tambah" element={<ProtectedRoute><NewsForm /></ProtectedRoute>} />
          <Route path="/admin/berita/edit/:id" element={<ProtectedRoute><NewsForm /></ProtectedRoute>} />
          <Route path="/admin/pesan" element={<ProtectedRoute><Messages /></ProtectedRoute>} />
          <Route path="/admin/pengguna" element={<ProtectedRoute><Users /></ProtectedRoute>} />
          <Route path="/admin/riwayat" element={<ProtectedRoute><LoginHistory /></ProtectedRoute>} />
        </Route>
      </Routes>
    )
  }

  return (
    <>
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/tentang" element={<About />} />
          <Route path="/berita" element={<News />} />
          <Route path="/berita/:slug" element={<NewsDetail />} />
          <Route path="/kegiatan" element={<Activities />} />
          <Route path="/kontak" element={<Contact />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/verify" element={<VerifyEmail />} />
          <Route path="/lupa-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <NewsProvider>
        <ScrollToTop />
        <Shell />
      </NewsProvider>
    </AuthProvider>
  )
}
