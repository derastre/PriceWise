import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { Home } from './pages/Home';
import { Profile } from './pages/Profile';
import { LogIn, LogOut, User as UserIcon, TrendingDown, Home as HomeIcon } from 'lucide-react';

function Navigation() {
  const { user, profile, login, logout } = useAuth();

  return (
    <nav className="sticky top-0 z-40 border-b bg-white/80 px-4 py-3 backdrop-blur-md">
      <div className="mx-auto flex max-w-4xl items-center justify-between">
        <Link to="/" className="flex items-center gap-2 transition-transform hover:scale-105 active:scale-95">
          <TrendingDown className="h-6 w-6 text-blue-600" />
          <span className="text-lg font-bold text-gray-900">PriceWise</span>
        </Link>

        <div className="flex items-center gap-4">
          <Link to="/" className="rounded-full p-2 text-gray-500 hover:bg-gray-100 md:hidden">
            <HomeIcon className="h-6 w-6" />
          </Link>
          
          {user ? (
            <div className="flex items-center gap-3">
              <Link to="/profile" className="flex items-center gap-3 transition-transform hover:scale-105 active:scale-95">
                <div className="hidden text-right md:block">
                  <p className="text-sm font-bold text-gray-900">{profile?.displayName}</p>
                  <p className="flex items-center justify-end gap-1 text-xs font-bold text-orange-600">
                    <Award className="h-3 w-3" /> {profile?.reputation || 0}
                  </p>
                </div>
                {profile?.photoURL ? (
                  <img src={profile.photoURL} alt="Profile" className="h-10 w-10 rounded-full border-2 border-blue-100 shadow-sm" />
                ) : (
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                    <UserIcon className="h-6 w-6" />
                  </div>
                )}
              </Link>
              <button
                onClick={logout}
                className="rounded-full p-2 text-gray-500 hover:bg-gray-100 hover:text-red-600"
                title="Logout"
              >
                <LogOut className="h-5 w-5" />
              </button>
            </div>
          ) : (
            <button
              onClick={login}
              className="flex items-center gap-2 rounded-full bg-blue-600 px-5 py-2 text-sm font-bold text-white shadow-md transition-all hover:bg-blue-700 hover:shadow-lg active:scale-95"
            >
              <LogIn className="h-4 w-4" />
              Login to Contribute
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}

import { Award } from 'lucide-react';

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <div className="min-h-screen bg-gray-50 font-sans antialiased">
          <Navigation />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/profile" element={<Profile />} />
          </Routes>
        </div>
      </AuthProvider>
    </Router>
  );
}
