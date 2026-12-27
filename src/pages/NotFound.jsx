import { Link } from 'react-router-dom'
import { FileQuestion } from 'lucide-react'

export default function NotFound() {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '2rem', textAlign: 'center' }}>
      <FileQuestion size={64} color="var(--text-secondary)" style={{ marginBottom: '1.5rem' }} />
      <h1 style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--text-primary)', marginBottom: '1rem' }}>
        Page Not Found
      </h1>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
        The page you are looking for doesn't exist or has been moved.
      </p>
      <Link to="/" style={{
        background: 'var(--accent)', color: 'white', padding: '0.75rem 1.5rem',
        borderRadius: '8px', fontWeight: '600', textDecoration: 'none'
      }}>
        Go Home
      </Link>
    </div>
  )
}
