import { useEffect, useState } from 'react'
import { ApiError } from './api/client'
import { puzzleApi, type LeaderboardEntry, type PuzzleImage, type PuzzleLevel } from './api/puzzleApi'

type Resource<T> =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'loaded'; data: T }

function errorMessage(error: unknown) {
  if (error instanceof ApiError) return error.message
  if (error instanceof Error) return error.message
  return 'An unexpected error occurred.'
}

function formatElapsedTime(milliseconds: number) {
  const seconds = Math.floor(milliseconds / 1000)
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

function App() {
  const [levels, setLevels] = useState<Resource<PuzzleLevel[]>>({ status: 'loading' })
  const [images, setImages] = useState<Resource<PuzzleImage[]>>({ status: 'loading' })
  const [leaderboard, setLeaderboard] = useState<Resource<LeaderboardEntry[]>>({ status: 'loading' })

  useEffect(() => {
    const controller = new AbortController()
    const load = async <T,>(
      request: Promise<T>,
      setResource: (resource: Resource<T>) => void,
    ) => {
      try {
        setResource({ status: 'loaded', data: await request })
      } catch (error) {
        if (!controller.signal.aborted) {
          setResource({ status: 'error', message: errorMessage(error) })
        }
      }
    }

    void load(puzzleApi.getLevels(controller.signal), setLevels)
    void load(puzzleApi.getImages(controller.signal), setImages)
    void load(puzzleApi.getGlobalLeaderboard(controller.signal), setLeaderboard)

    return () => controller.abort()
  }, [])

  return (
    <main className="min-h-screen overflow-hidden bg-[radial-gradient(circle_at_top,_#27245d_0,_#101225_42%,_#090b18_75%)]">
      <div className="mx-auto max-w-6xl px-6 py-6">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="grid size-11 grid-cols-2 gap-1 rounded-xl bg-violet-500 p-2 shadow-lg shadow-violet-500/30">
              <span className="rounded-sm bg-white/90" />
              <span className="rounded-sm bg-white/60" />
              <span className="rounded-sm bg-white/60" />
              <span className="rounded-sm bg-white/90" />
            </div>
            <span className="text-xl font-black tracking-tight">Puzzle Arena</span>
          </div>
          <nav className="hidden gap-6 text-sm font-semibold text-slate-300 sm:flex">
            <a href="#modes">Modes</a>
            <a href="#levels">Levels</a>
            <a href="#images">Images</a>
            <a href="#leaderboard">Leaderboard</a>
          </nav>
          <button className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-bold">
            Sign in
          </button>
        </header>

        <section className="grid min-h-[560px] items-center gap-12 py-12 lg:grid-cols-[1fr_480px]">
          <div>
            <div className="mb-5 inline-flex rounded-full border border-violet-400/30 bg-violet-400/10 px-4 py-2 text-sm font-bold text-violet-200">
              Online puzzle competition
            </div>
            <h1 className="max-w-xl text-5xl font-black leading-[1.05] tracking-tight sm:text-7xl">
              Piece the world together.
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-8 text-slate-300">
              Race the clock, challenge friends, and climb the global leaderboard.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button className="rounded-xl bg-violet-500 px-6 py-3.5 font-black shadow-lg shadow-violet-500/25">
                Play Solo
              </button>
              <button className="rounded-xl border border-white/15 bg-white/5 px-6 py-3.5 font-black">
                Create Room
              </button>
            </div>
          </div>

          <div id="levels" className="rounded-[28px] border border-white/10 bg-white/[0.06] p-5 shadow-2xl backdrop-blur">
            <div className="mb-4 flex items-end justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-violet-300">Challenge</p>
                <h2 className="mt-1 text-2xl font-black">Choose a level</h2>
              </div>
              <span className="rounded-lg bg-emerald-400/10 px-3 py-1 text-xs font-bold text-emerald-300">
                {levels.status === 'loaded' ? `${levels.data.length} available` : 'Live levels'}
              </span>
            </div>
            {levels.status === 'loading' && <p role="status" className="py-8 text-slate-300">Loading levels…</p>}
            {levels.status === 'error' && <p role="alert" className="py-8 text-rose-300">{levels.message}</p>}
            {levels.status === 'loaded' && levels.data.length === 0 && (
              <p className="py-8 text-slate-300">No levels are available yet.</p>
            )}
            {levels.status === 'loaded' && levels.data.length > 0 && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                {levels.data.map((item) => {
                  const pieces = item.gridColumns * item.gridRows
                  return (
                    <article key={item.id} className="rounded-2xl border border-white/10 bg-[#17192f] p-3">
                      <div
                        className="mb-3 grid aspect-square gap-0.5 rounded-lg bg-violet-300/20 p-2"
                        style={{
                          gridTemplateColumns: `repeat(${Math.min(item.gridColumns, 5)}, minmax(0, 1fr))`,
                        }}
                      >
                        {Array.from({ length: Math.min(pieces, 25) }).map((_, index) => (
                          <span key={index} className="rounded-[2px] bg-violet-200/70" />
                        ))}
                      </div>
                      <p className="font-black">Level {item.number}: {item.name}</p>
                      <p className="mt-1 text-xs text-slate-400">{pieces} pieces</p>
                    </article>
                  )
                })}
              </div>
            )}
          </div>
        </section>

        <section id="images" className="mb-12">
          <div className="mb-4">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-violet-300">Puzzle gallery</p>
            <h2 className="mt-1 text-2xl font-black">Available images</h2>
          </div>
          {images.status === 'loading' && <p role="status" className="py-6 text-slate-300">Loading images…</p>}
          {images.status === 'error' && <p role="alert" className="py-6 text-rose-300">{images.message}</p>}
          {images.status === 'loaded' && images.data.length === 0 && (
            <p className="py-6 text-slate-300">No images are available yet.</p>
          )}
          {images.status === 'loaded' && images.data.length > 0 && (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {images.data.slice(0, 6).map((image) => (
                <figure key={image.id} className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.06]">
                  <img className="aspect-square w-full object-cover" src={image.thumbnailUrl} alt={image.title} />
                  <figcaption className="truncate px-3 py-2 text-sm font-semibold">{image.title}</figcaption>
                </figure>
              ))}
            </div>
          )}
        </section>

        <section id="leaderboard" className="mb-12">
          <div className="mb-4">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-violet-300">Top players</p>
            <h2 className="mt-1 text-2xl font-black">Global leaderboard</h2>
          </div>
          {leaderboard.status === 'loading' && (
            <p role="status" className="py-6 text-slate-300">Loading leaderboard…</p>
          )}
          {leaderboard.status === 'error' && (
            <p role="alert" className="py-6 text-rose-300">{leaderboard.message}</p>
          )}
          {leaderboard.status === 'loaded' && leaderboard.data.length === 0 && (
            <p className="py-6 text-slate-300">No completed scores yet.</p>
          )}
          {leaderboard.status === 'loaded' && leaderboard.data.length > 0 && (
            <ol className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-white/[0.06] px-4">
              {leaderboard.data.slice(0, 10).map((entry, index) => (
                <li key={entry.id} className="flex items-center justify-between gap-4 py-3">
                  <span className="text-sm font-bold text-violet-200">#{index + 1}</span>
                  <span className="min-w-0 flex-1 truncate font-semibold">{entry.user.displayName}</span>
                  <span className="text-sm tabular-nums text-slate-300">{formatElapsedTime(entry.elapsedMs)}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </main>
  )
}

export default App
