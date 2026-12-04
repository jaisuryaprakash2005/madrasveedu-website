import { useState } from 'react'
import { useAuth } from '../lib/auth'
import { compareStore, shortlistStore, toggleCompare, toggleShortlist } from '../lib/discovery'
import { Heart, Layers } from './DetailIcons'
import { toast } from './Toast'

/** Heart button wired to the real /api/shortlist endpoints. */
export function FavoriteButton({ id, className = '' }: { id: number; className?: string }) {
  const { user, openLoginModal } = useAuth()
  const saved = shortlistStore.use().includes(id)
  const [pop, setPop] = useState(false)

  async function onClick(e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    if (!user) {
      openLoginModal()
      return
    }
    try {
      const nowSaved = await toggleShortlist(id)
      if (nowSaved) {
        setPop(true)
        window.setTimeout(() => setPop(false), 450)
      }
      toast(nowSaved ? 'Saved to your shortlist' : 'Removed from shortlist')
    } catch (err) {
      toast((err as Error).message || 'Could not update shortlist', 'error')
    }
  }

  return (
    <button
      type="button"
      className={`card-action fav-btn ${saved ? 'is-on' : ''} ${pop ? 'is-pop' : ''} ${className}`}
      onClick={onClick}
      aria-pressed={saved}
      aria-label={saved ? 'Remove from shortlist' : 'Save to shortlist'}
      title={saved ? 'Saved' : 'Save'}
    >
      <Heart size={17} fill={saved ? 'currentColor' : 'none'} />
    </button>
  )
}

/** Adds/removes the property from the side-by-side comparison (max 3). */
export function CompareButton({ id, className = '', withLabel = false }: { id: number; className?: string; withLabel?: boolean }) {
  const active = compareStore.use().includes(id)

  function onClick(e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    const r = toggleCompare(id)
    if (r === 'full') toast('You can compare up to 3 properties. Remove one first.', 'error')
  }

  return (
    <button
      type="button"
      className={`card-action cmp-btn ${active ? 'is-on' : ''} ${withLabel ? 'with-label' : ''} ${className}`}
      onClick={onClick}
      aria-pressed={active}
      aria-label={active ? 'Remove from compare' : 'Add to compare'}
      title={active ? 'In compare' : 'Compare'}
    >
      <Layers size={16} />
      {withLabel && <span>{active ? 'Comparing' : 'Compare'}</span>}
    </button>
  )
}
