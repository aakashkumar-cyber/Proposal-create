import Logo from './components/Logo'
import Network from './components/Network'
import { HashRouter, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { AuthProvider, useAuth } from './lib/auth'
import Login from './pages/Login'
import Start from './pages/Start'
import Builder from './pages/Builder'
import { QuoteList, QuoteView } from './pages/Quotes'
import Share from './pages/Share'
import Admin from './pages/Admin'
import Team from './pages/Team'
import ScrollTop from './components/ScrollTop'
import TapFx from './components/TapFx'

function Shell() {
  const { user, logout, live } = useAuth()
  const loc = useLocation()
  return (
    <>
      {!live && <div className="banner noprint">Demo mode: data is stored only in this browser. Add Firebase keys to go live.</div>}
      <ScrollTop />
      <div className="top noprint">
        <Logo height={38} tagline />
        <nav className="nav">
          <NavLink to="/" end>New proposal</NavLink>
          <NavLink to="/quotes">My proposals</NavLink>
          {user.org === 'idcube' && <NavLink to="/team">{user.isMaster ? 'Team' : 'My SIs'}</NavLink>}
          {user.isMaster && <NavLink to="/admin">Admin</NavLink>}
        </nav>
        <div className="who">
          <span className={'chip ' + user.org}>{user.isMaster ? 'Owner' : user.org === 'idcube' ? 'Team' : 'Partner'}</span>
          <span className="muted">{user.name}</span>
          <button className="btn ghost sm" onClick={logout}>Sign out</button>
        </div>
      </div>
      <AnimatePresence mode="wait">
        <Routes location={loc} key={loc.pathname}>
          <Route path="/" element={<Start />} />
          <Route path="/build" element={<Builder />} />
          <Route path="/build/:id" element={<Builder />} />
          <Route path="/quotes" element={<QuoteList />} />
          <Route path="/quote/:id" element={<QuoteView />} />
          <Route path="/team" element={user.org === 'idcube' ? <Team /> : <Navigate to="/" />} />
          <Route path="/admin" element={user.isMaster ? <Admin /> : <Navigate to="/" />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </AnimatePresence>
    </>
  )
}

function Gate() {
  const { user } = useAuth()
  if (user === undefined) return null
  return user ? <Shell /> : <Login />
}

export default function App() {
  return (
    <HashRouter>
      <div className="aurora"><i /><i /><i /></div>
      <Network />
      <TapFx />
      <AuthProvider>
        <Routes>
          <Route path="/s/:token" element={<Share />} />
          <Route path="*" element={<Gate />} />
        </Routes>
      </AuthProvider>
    </HashRouter>
  )
}
