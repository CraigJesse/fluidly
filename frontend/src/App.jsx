import { useEffect } from 'react'
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import Providers from './Providers'
import { useAuth } from './hooks'
import { roleHome } from './format'
import Home from './pages/Home'
import { Login, Signup } from './pages/Auth'
import { DonorActivity, DonorCredits, DonorDashboard, DonorRewards } from './pages/Donor'
import { FindBlood, MyRequests, NewRequest, PatientHome, RequestDetail } from './pages/Requester'
import { AdminAccounts, AdminContent, AdminDashboard, AdminDatabase, AdminDonations, AdminDrives, AdminInventory, AdminRequests, AdminRewardClaims } from './pages/Admin'
import Article from './pages/News'
import { NewsList } from './components'
import AdminLayout from './components/AdminLayout'
import { AboutPage, ContactPage, DonatePage, RequestLanding } from './pages/PublicPages'

function SessionRoute({ roles }) {
  const { user } = useAuth()
  const location = useLocation()
  if (user === undefined)
    return (
      <div className="container app-content" role="status">
        Loading your account…
      </div>
    )
  if (!user) return <Navigate to="/signin" replace state={{ from: location.pathname + location.search }} />
  if (roles && !roles.includes(user.role)) return <Navigate to={roleHome(user)} replace />
  return <Outlet />
}

function AccountHome() {
  const { user } = useAuth()
  if (user === undefined)
    return (
      <div className="container app-content" role="status">
        Loading your account…
      </div>
    )
  return user ? <Navigate to={roleHome(user)} replace /> : <Navigate to="/signup" replace />
}

function RouteContent() {
  const location = useLocation()
  const isAdmin = location.pathname.startsWith('/admin')
  const Content = isAdmin ? 'div' : 'main'

  useEffect(() => {
    if (location.hash) {
      const id = decodeURIComponent(location.hash.slice(1))
      requestAnimationFrame(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'auto', block: 'start' })
      })
      return
    }

    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [location.pathname, location.hash])

  return (
    <div className={`app-shell${isAdmin ? ' admin-mode' : ''}`}>
      {!isAdmin && <Navbar />}
      <Content className={isAdmin ? 'admin-app-content' : 'app-content'}>
        <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/signin" element={<Login />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/account" element={<AccountHome />} />
            <Route
              path="/news"
              element={
                <div className="container">
                  <NewsList />
                </div>
              }
            />
            <Route
              path="/news/:id"
              element={
                <div className="container">
                  <Article />
                </div>
              }
            />
            <Route element={<SessionRoute roles={['donor']} />}>
              <Route
                path="/donor"
                element={
                  <div className="container member-page donor-page">
                    <DonorDashboard />
                  </div>
                }
              />
              <Route
                path="/donor/activity"
                element={
                  <div className="container member-page donor-page">
                    <DonorActivity />
                  </div>
                }
              />
              <Route
                path="/donor/credits"
                element={
                  <div className="container member-page donor-page">
                    <DonorCredits />
                  </div>
                }
              />
              <Route path="/donor/rewards" element={<div className="container member-page donor-page"><DonorRewards /></div>} />
            </Route>
            <Route path="/donate" element={<DonatePage />} />
            <Route path="/request" element={<RequestLanding />} />
            <Route element={<SessionRoute roles={['donor', 'patient']} />}>
              <Route
                path="/request/new"
                element={
                  <div className="container member-page patient-page">
                    <NewRequest />
                  </div>
                }
              />
              <Route
                path="/requests"
                element={
                  <div className="container member-page patient-page">
                    <MyRequests />
                  </div>
                }
              />
              <Route
                path="/requests/:id"
                element={
                  <div className="container member-page patient-page">
                    <RequestDetail />
                  </div>
                }
              />
            </Route>
            <Route element={<SessionRoute roles={['patient', 'donor']} />}>
              <Route
                path="/patient"
                element={
                  <div className="container member-page patient-page">
                    <PatientHome />
                  </div>
                }
              />
              <Route
                path="/find"
                element={
                  <div className="container member-page patient-page">
                    <FindBlood />
                  </div>
                }
              />
            </Route>
            <Route element={<SessionRoute roles={['admin']} />}>
              <Route element={<AdminLayout />}>
                <Route path="/admin" element={<div className="container admin-page"><AdminDashboard /></div>} />
                <Route path="/admin/inventory" element={<div className="container admin-page"><AdminInventory /></div>} />
                <Route path="/admin/requests" element={<div className="container admin-page"><AdminRequests /></div>} />
                <Route path="/admin/donations" element={<div className="container admin-page"><AdminDonations /></div>} />
                <Route path="/admin/database" element={<div className="container admin-page"><AdminDatabase /></div>} />
                <Route path="/admin/accounts" element={<div className="container admin-page"><AdminAccounts /></div>} />
                <Route path="/admin/drives" element={<div className="container admin-page"><AdminDrives /></div>} />
                <Route path="/admin/content" element={<div className="container admin-page"><AdminContent /></div>} />
                <Route path="/admin/reward-claims" element={<div className="container admin-page"><AdminRewardClaims /></div>} />
              </Route>
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Content>
      {!isAdmin && <Footer />}
    </div>
  )
}

function App() {
  return (
    <Providers>
      <RouteContent />
    </Providers>
  )
}

export default App
