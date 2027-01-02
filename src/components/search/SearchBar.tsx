import { useEffect, useRef, type ChangeEvent, type KeyboardEvent } from 'react'
import { flushSync } from 'react-dom'
import { useUiStore } from '../../store/ui'
import { cn } from '../../lib/cn'
import { XIcon } from '../icons/XIcon'

interface SearchBarProps {
  query: string
  onChange: (value: string) => void
  className?: string
}

export function SearchBar({ query, onChange, className }: SearchBarProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const handleGlobalKeyDown = (e: globalThis.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        // The panel must be visible before the input can take focus.
        flushSync(() => useUiStore.getState().revealPanel('left'))
        inputRef.current?.focus({ preventScroll: true })
      }
    }
    window.addEventListener('keydown', handleGlobalKeyDown)
    return () => window.removeEventListener('keydown', handleGlobalKeyDown)
  }, [])

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      onChange('')
      inputRef.current?.blur()
    }
  }

  return (
    <div className={cn('px-3 py-2', className)}>
      <div className="relative">
        <input
          data-tour="search-input"
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Search..."
          className={cn(
            'w-full px-3 py-1.5 text-sm rounded-lg border border-border bg-muted text-heading',
            'placeholder:text-neutral-400',
            'focus:outline-none focus:ring-2 focus:ring-brand-500',
            query && 'pr-8',
          )}
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              onChange('')
              inputRef.current?.focus()
            }}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded text-neutral-400 hover:text-heading"
            aria-label="Clear search"
          >
            <XIcon />
          </button>
        )}
      </div>
    </div>
  )
}
