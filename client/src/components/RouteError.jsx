import { Link, useRouteError } from 'react-router-dom'

// Friendly page if something on a page fails, instead of a raw error screen
export default function RouteError() {
  const err = useRouteError()
  if (import.meta.env.DEV) console.error(err) // details only while developing
  return (
    <div className="min-h-[70vh] grid place-items-center px-6 text-center bg-sand-50">
      <div className="max-w-sm">
        <p className="text-5xl" aria-hidden="true">🐾</p>
        <h1 className="font-display text-2xl font-semibold mt-3">Something went wrong</h1>
        <p className="text-ink-500 mt-2 text-sm">Please reload the page. If it keeps happening, go back to the home page.</p>
        <div className="mt-5 flex gap-3 justify-center">
          <button onClick={() => window.location.reload()} className="btn-primary">Reload</button>
          <Link to="/" reloadDocument className="btn-ghost">Home</Link>
        </div>
      </div>
    </div>
  )
}
