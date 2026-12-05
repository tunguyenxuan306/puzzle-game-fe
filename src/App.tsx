const levels = [
  { level: 1, grid: '3 × 3', pieces: 9 },
  { level: 2, grid: '4 × 4', pieces: 16 },
  { level: 3, grid: '6 × 6', pieces: 36 },
  { level: 4, grid: '8 × 8', pieces: 64 },
  { level: 5, grid: '10 × 10', pieces: 100 },
]

function App() {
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
              <span className="rounded-lg bg-emerald-400/10 px-3 py-1 text-xs font-bold text-emerald-300">5 available</span>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5 lg:grid-cols-5">
              {levels.map((item) => (
                <button
                  key={item.level}
                  className="group rounded-2xl border border-white/10 bg-[#17192f] p-3 text-left transition hover:-translate-y-1 hover:border-violet-400/60"
                >
                  <div
                    className="mb-3 grid aspect-square gap-0.5 rounded-lg bg-violet-300/20 p-2"
                    style={{ gridTemplateColumns: `repeat(${Math.min(item.level + 1, 5)}, minmax(0, 1fr))` }}
                  >
                    {Array.from({ length: Math.min(item.pieces, 25) }).map((_, index) => (
                      <span key={index} className="rounded-[2px] bg-violet-200/70" />
                    ))}
                  </div>
                  <p className="font-black">Level {item.level}</p>
                  <p className="mt-1 text-xs text-slate-400">{item.pieces} pieces</p>
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}

export default App
