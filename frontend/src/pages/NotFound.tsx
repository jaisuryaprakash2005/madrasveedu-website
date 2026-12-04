import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="container narrow empty-state page-pad not-found">
      <span className="not-found-code" aria-hidden>404</span>
      <h1>Page not found</h1>
      <p>The page you're looking for doesn't exist.</p>
      <div className="btn-row center">
        <Link to="/" className="btn btn-primary">Back to home</Link>
        <Link to="/properties" className="btn btn-ghost">Browse properties</Link>
      </div>
    </div>
  )
}
