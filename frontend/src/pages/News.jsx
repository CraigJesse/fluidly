import { Link, useParams } from 'react-router-dom'
import { fmtDate } from '../format.js'
import { useFetch } from '../hooks.js'
import { DataState } from '../ui.jsx'

export default function Article() {
  const { id } = useParams()
  const state = useFetch(`/news/${id}`)
  return (
    <div className="stack" style={{ maxWidth: 720 }}>
      <Link to="/#news">Back to news</Link>
      <DataState state={state}>
        {(n) => (
          <article className="stack">
            <div className="small muted">
              {n.category} · {fmtDate(n.published_at)}
            </div>
            <h1 style={{ fontSize: '2.2rem' }}>{n.title}</h1>
            {n.body.split('\n\n').map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </article>
        )}
      </DataState>
    </div>
  )
}
