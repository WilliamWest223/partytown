export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-10">
          <h1 className="text-6xl font-black tracking-tighter text-outlined text-text">
            PARTY<span className="text-accent">TOWN</span>
          </h1>
          <p className="text-text-muted mt-2 text-sm tracking-widest uppercase">Your campus social scene</p>
        </div>
        <div className="bg-surface border border-border rounded-xl p-8">
          {children}
        </div>
      </div>
    </div>
  )
}
