export function PageLoader({ label = 'Loading Campus360 module...' }) {
  return (
    <div
      style={{
        display: 'grid',
        placeItems: 'center',
        minBlockSize: '45dvh',
        padding: '2rem',
      }}
      role="status"
      aria-live="polite"
    >
      <div style={{ textAlign: 'center' }}>
        <div
          style={{
            inlineSize: '36px',
            blockSize: '36px',
            borderRadius: '999px',
            border: '3px solid var(--border-strong)',
            borderTopColor: 'var(--primary)',
            margin: '0 auto 0.85rem',
            animation: 'spin 0.8s linear infinite',
          }}
        />
        <p style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>{label}</p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    </div>
  )
}
