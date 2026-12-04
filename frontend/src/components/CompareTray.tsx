import { Link, useLocation } from 'react-router-dom'
import { COMPARE_MAX, compareStore } from '../lib/discovery'
import { Layers, X } from './DetailIcons'

/** Floating tray that appears once at least one property is added to compare. */
export default function CompareTray() {
  const ids = compareStore.use()
  const { pathname } = useLocation()
  if (ids.length === 0 || pathname === '/compare') return null

  return (
    <div className="compare-tray" role="region" aria-label="Property comparison">
      <span className="compare-tray-icon"><Layers size={18} /></span>
      <span className="compare-tray-text">
        <strong>{ids.length}</strong>/{COMPARE_MAX} to compare
      </span>
      <Link to="/compare" className={`btn btn-primary btn-sm ${ids.length < 2 ? 'is-disabled' : ''}`} aria-disabled={ids.length < 2}
        onClick={(e) => ids.length < 2 && e.preventDefault()}>
        {ids.length < 2 ? 'Add one more' : 'Compare now'}
      </Link>
      <button type="button" className="compare-tray-clear" onClick={() => compareStore.set([])} aria-label="Clear comparison">
        <X size={16} />
      </button>
    </div>
  )
}
