import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import Providers from './Providers'
import { useAuth } from './hooks'
import { roleHome } from './format'
import Home from './pages/Home'
import { Login, Signup } from './pages/Auth'
import { DonorActivity, DonorCredits, DonorDashboard } from './pages/Donor'
import { FindBlood, MyRequests, NewRequest, PatientHome, RequestDetail } from './pages/Requester'
import { AdminAccounts, AdminContent, AdminDashboard, AdminDatabase, AdminDonations, AdminDrives, AdminInventory, AdminRequests } from './pages/Admin'
import Article from './pages/News'
import { NewsList } from './components'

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
  return user ? <Navigate to={roleHome(user)} replace /> : <Navigate to="/signin" replace />
}

function App() {
  return (
    <Providers>
      <div className="app-shell">
        <Navbar />
        <main className="app-content">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<Navigate to="/#about" replace />} />
            <Route path="/contact" element={<Navigate to="/#contact" replace />} />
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
              <Route path="/donate" element={<Navigate to="/donor/activity" replace />} />
              <Route
                path="/donor"
                element={
                  <div className="container">
                    <DonorDashboard />
                  </div>
                }
              />
              <Route
                path="/donor/activity"
                element={
                  <div className="container">
                    <DonorActivity />
                  </div>
                }
              />
              <Route
                path="/donor/credits"
                element={
                  <div className="container">
                    <DonorCredits />
                  </div>
                }
              />
            </Route>
            <Route element={<SessionRoute roles={['donor', 'patient']} />}>
              <Route path="/request" element={<Navigate to="/request/new" replace />} />
              <Route
                path="/request/new"
                element={
                  <div className="container">
                    <NewRequest />
                  </div>
                }
              />
              <Route
                path="/requests"
                element={
                  <div className="container">
                    <MyRequests />
                  </div>
                }
              />
              <Route
                path="/requests/:id"
                element={
                  <div className="container">
                    <RequestDetail />
                  </div>
                }
              />
            </Route>
            <Route element={<SessionRoute roles={['patient', 'donor']} />}>
              <Route
                path="/patient"
                element={
                  <div className="container">
                    <PatientHome />
                  </div>
                }
              />
              <Route
                path="/find"
                element={
                  <div className="container">
                    <FindBlood />
                  </div>
                }
              />
            </Route>
            <Route element={<SessionRoute roles={['admin']} />}>
              <Route
                path="/admin"
                element={
                  <div className="container">
                    <AdminDashboard />
                  </div>
                }
              />
              <Route
                path="/admin/inventory"
                element={
                  <div className="container">
                    <AdminInventory />
                  </div>
                }
              />
              <Route
                path="/admin/requests"
                element={
                  <div className="container">
                    <AdminRequests />
                  </div>
                }
              />
              <Route
                path="/admin/donations"
                element={
                  <div className="container">
                    <AdminDonations />
                  </div>
                }
              />
              <Route path="/admin/database" element={<div className="container"><AdminDatabase /></div>} />
              <Route path="/admin/accounts" element={<div className="container"><AdminAccounts /></div>} />
              <Route
                path="/admin/drives"
                element={
                  <div className="container">
                    <AdminDrives />
                  </div>
                }
              />
              <Route
                path="/admin/content"
                element={
                  <div className="container">
                    <AdminContent />
                  </div>
                }
              />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </Providers>
  )
}

export default App
