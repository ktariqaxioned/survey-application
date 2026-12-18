export function MicrosoftAdminLogin() {
  return (
    <div style={{ marginBottom: '1.25rem' }}>
      <a
        href="/api/auth/microsoft?next=/admin"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0.5rem',
          minHeight: '40px',
          padding: '8px 16px',
          border: '1px solid #737477',
          background: '#fff',
          color: '#181b22',
          textAlign: 'center',
          textDecoration: 'none',
          fontSize: '12px',
          fontWeight: 750,
          letterSpacing: '0.09em',
          textTransform: 'uppercase',
        }}
      >
        Sign in with Microsoft
      </a>
    </div>
  )
}
