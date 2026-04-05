import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('http://localhost:5000/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      
      login(data.user, data.token);
      navigate('/');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-mt-bg text-mt-sub">
      <div className="w-full max-w-sm p-6 flex flex-col gap-6">
        <h1 className="text-3xl tracking-widest font-bold text-mt-text text-center lowercase">register</h1>
        
        <form onSubmit={handleRegister} className="flex flex-col gap-4">
          {error && <p className="text-mt-error text-sm text-center">{error}</p>}
          
          <div className="flex flex-col gap-1">
            <label className="text-sm">name</label>
            <input 
              type="text" 
              value={name} 
              onChange={e => setName(e.target.value)} 
              required 
              className="bg-mt-bg border-b-2 border-mt-sub focus:border-mt-primary text-mt-text py-2 transition-colors duration-200"
            />
          </div>
          
          <div className="flex flex-col gap-1">
            <label className="text-sm">email</label>
            <input 
              type="email" 
              value={email} 
              onChange={e => setEmail(e.target.value)} 
              required 
              className="bg-mt-bg border-b-2 border-mt-sub focus:border-mt-primary text-mt-text py-2 transition-colors duration-200"
            />
          </div>
          
          <div className="flex flex-col gap-1">
            <label className="text-sm">password</label>
            <input 
              type="password" 
              value={password} 
              onChange={e => setPassword(e.target.value)} 
              required 
              className="bg-mt-bg border-b-2 border-mt-sub focus:border-mt-primary text-mt-text py-2 transition-colors duration-200"
            />
          </div>
          
          <button 
            type="submit" 
            className="mt-4 bg-mt-primary text-mt-bg font-bold py-2 rounded-sm hover:bg-opacity-80 transition-colors"
          >
            submit
          </button>
        </form>
        
        <p className="text-center text-sm">
          have account? <Link to="/login" className="text-mt-text hover:text-mt-primary transition-colors underline decoration-mt-sub hover:decoration-mt-primary underline-offset-4">login</Link>
        </p>
      </div>
    </div>
  );
}
