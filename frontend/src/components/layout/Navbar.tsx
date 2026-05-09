import { Link, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import Button from '../ui/Button'

export default function Navbar() {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link to="/" className="font-bold text-blue-700 text-lg tracking-tight">
          Structural PE Prep
        </Link>
        <nav className="flex items-center gap-4">
          <Link to="/" className="text-sm text-gray-600 hover:text-gray-900">Dashboard</Link>
          <Link to="/practice" className="text-sm text-gray-600 hover:text-gray-900">Practice</Link>
          <Link to="/exam" className="text-sm text-gray-600 hover:text-gray-900">Exam</Link>
          <Link to="/history" className="text-sm text-gray-600 hover:text-gray-900">History</Link>
          <span className="text-sm text-gray-400">{user?.username}</span>
          <Button variant="ghost" size="sm" onClick={handleLogout}>Logout</Button>
        </nav>
      </div>
    </header>
  )
}
