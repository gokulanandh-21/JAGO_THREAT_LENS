import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function LoginPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({ username: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (!form.username || !form.password) {
        setError('Username and password are required');
        setLoading(false);
        return;
      }
      if (isRegister && !form.email) {
        setError('Email is required for registration');
        setLoading(false);
        return;
      }
      if (isRegister) {
        await register(form.username, form.email, form.password);
      } else {
        await login(form.username, form.password);
      }
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.response?.data?.detail || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-cyber-bg flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-heading font-bold text-cyber-neon tracking-wider">
            JAGO THREAT LENS
          </h1>
          <p className="text-gray-500 text-xs font-mono mt-1">
            AI-Powered Security Dashboard
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-[#0d1220] border border-[rgba(0,245,196,0.15)] rounded-lg p-6 space-y-4"
        >
          <h2 className="text-sm font-heading font-semibold text-gray-300 uppercase tracking-wider">
            {isRegister ? 'Create Account' : 'Sign In'}
          </h2>

          {error && (
            <div className="bg-red-900/20 border border-red-800 text-red-400 text-xs px-3 py-2 rounded">
              {error}
            </div>
          )}

          <div>
            <label className="text-[10px] uppercase tracking-wider text-gray-500 font-mono">Username</label>
            <input
              type="text"
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              className="w-full mt-1 bg-black/40 border border-gray-800 rounded px-3 py-2 text-sm text-gray-200 font-mono focus:outline-none focus:border-cyber-neon/50"
              placeholder="admin"
            />
          </div>

          {isRegister && (
            <div>
              <label className="text-[10px] uppercase tracking-wider text-gray-500 font-mono">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full mt-1 bg-black/40 border border-gray-800 rounded px-3 py-2 text-sm text-gray-200 font-mono focus:outline-none focus:border-cyber-neon/50"
                placeholder="admin@jagothreatlens.io"
              />
            </div>
          )}

          <div>
            <label className="text-[10px] uppercase tracking-wider text-gray-500 font-mono">Password</label>
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full mt-1 bg-black/40 border border-gray-800 rounded px-3 py-2 text-sm text-gray-200 font-mono focus:outline-none focus:border-cyber-neon/50"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-cyber-neon/10 border border-cyber-neon/30 text-cyber-neon rounded py-2 text-xs font-mono hover:bg-cyber-neon/20 transition disabled:opacity-50"
          >
            {loading ? 'Processing...' : isRegister ? 'Create Account' : 'Sign In'}
          </button>

          <div className="text-center">
            <button
              type="button"
              onClick={() => { setIsRegister(!isRegister); setError(''); }}
              className="text-[10px] text-gray-600 hover:text-gray-400 font-mono transition"
            >
              {isRegister ? 'Already have an account? Sign In' : "Don't have an account? Register"}
            </button>
          </div>
        </form>

        <p className="text-center text-[10px] text-gray-700 font-mono mt-4">
          JAGO THREAT LENS v1.0.0
        </p>
      </div>
    </div>
  );
}
