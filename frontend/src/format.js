const toDate = (s) => new Date(String(s).length === 10 ? `${s}T00:00:00` : String(s).replace(' ', 'T'))

export const fmtDate = (s) =>
  s ? toDate(s).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'
export const fmtDateTime = (s) =>
  s
    ? toDate(s).toLocaleString('en-PH', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : '—'
export const fmtTime = (s) =>
  s ? toDate(`1970-01-01 ${s}`).toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' }) : ''
export const monthShort = (s) => toDate(s).toLocaleDateString('en-PH', { month: 'short' })
export const dayNum = (s) => toDate(s).getDate()
export const today = () => new Date().toISOString().slice(0, 10)

export const STATUS_LABEL = {
  pending: 'Waiting for review',
  unavailable: 'No stock yet',
  approved: 'Approved, ready for pickup',
  fulfilled: 'Fulfilled',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
  available: 'Available',
  reserved: 'Reserved',
  released: 'Released',
  expired: 'Expired',
  discarded: 'Discarded',
  passed: 'Passed',
  failed: 'Failed',
  paid: 'Paid',
  unpaid: 'Unpaid',
  refunded: 'Refunded',
}

export const PAYMENT_LABEL = {
  individual: 'Paying as an individual',
  organization: 'Paid through an organization',
  credits: 'Paid with credits',
}

export const roleHome = (user) => ({ donor: '/donor', patient: '/patient', admin: '/admin' })[user?.role] || '/'
export const ROLE_LABEL = { donor: 'Donor', patient: 'Patient / requester', admin: 'Blood bank admin' }

export const ageFrom = (birthday) => Math.floor((new Date() - toDate(birthday)) / 31557600000)
