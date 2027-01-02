import { Link , useNavigate} from 'react-router-dom';
import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import api from '../services/api';
const LoginPage = () => {
    const navigate = useNavigate();
 
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    const [error, setError] = useState('');
    const [loading , setLoading] = useState(false);

    const handleLogin = async (e) => {
        e.preventDefault();

        setError('');

        try{
            setLoading(true);
            const response = await api.post('/auth/login', { email, password });
            localStorage.setItem('token', response.data.token);
            localStorage.setItem('user', JSON.stringify(response.data.user));

            console.log('Login successful:', response.data);
            navigate('/dashboard');
        }catch (error) {
          console.error('Login failed:', error);
          setError(
            error.response?.data?.message ||
            error.message ||
            'Login failed. Please try again.'
          );
        }
        finally{
            setLoading(false);
        }
    };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-900 px-4">
      <div className="w-full max-w-md bg-slate-800 p-8 rounded-xl shadow-2xl border border-slate-700">

        {/* Logo */}
        <div className="flex justify-center mb-5">
          <div className="bg-blue-600 p-3 rounded-xl">
            <BookOpen size={28} className="text-white" />
          </div>
        </div>

        {/* Heading */}
        <h1 className="text-2xl font-bold text-center text-white mb-2">
          Welcome to ReverseDocs
        </h1>

        <p className="text-center text-slate-400 mb-7">
          Login to your account
        </p>
        {error && (
          <p className="text-red-500 text-sm text-center mb-4">
            {error}
          </p>
        )}

        {/* Login Form */}
        <form onSubmit={handleLogin} className="space-y-5">

          <div>
            <label className="block text-sm font-medium text-slate-300">
              Email
            </label>

            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full bg-slate-700 text-white placeholder-slate-400 border border-slate-600 rounded-lg px-4 py-3 mt-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300">
              Password
            </label>

            <input
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full bg-slate-700 text-white placeholder-slate-400 border border-slate-600 rounded-lg px-4 py-3 mt-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-500 transition duration-200 disabled:opacity-50">
            {loading ? 'Logging in...' : 'Login'}
          </button>
          <p className="text-center text-slate-400 text-sm">
              Don't have an account?{' '}
            <Link to="/register" className="text-blue-400 font-semibold hover:text-blue-300 transition">
                Register
            </Link>
            </p>
        </form>

        <p className="text-center text-slate-500 text-sm mt-6">
          Secure documentation management with ReverseDocs
        </p>

      </div>
    </div>
  );
};

export default LoginPage;