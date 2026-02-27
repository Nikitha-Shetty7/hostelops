import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name:'', email:'', password:'', roomNo:'', role:'student' });
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await register(form);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <h2 style={styles.title}>🏠 HostelOps</h2>
        <p style={styles.sub}>Create Student Account</p>
        {error && <div style={styles.error}>{error}</div>}
        <form onSubmit={handleSubmit}>
          {['name','email','password','roomNo'].map(field => (
            <input key={field} style={styles.input}
              type={field === 'password' ? 'password' : field === 'email' ? 'email' : 'text'}
              placeholder={field === 'roomNo' ? 'Room Number' : field.charAt(0).toUpperCase()+field.slice(1)}
              value={form[field]}
              onChange={e => setForm({...form, [field]: e.target.value})}
              required={field !== 'roomNo'} />
          ))}
          <button style={styles.btn} type="submit">Register</button>
        </form>
        <p style={{textAlign:'center',marginTop:'1rem'}}>
          Already registered? <Link to="/">Login</Link>
        </p>
      </div>
    </div>
  );
}

const styles = {
  container: { display:'flex', justifyContent:'center', alignItems:'center', minHeight:'100vh', background:'#f0f2f5' },
  card: { background:'#fff', padding:'2rem', borderRadius:'12px', boxShadow:'0 4px 16px rgba(0,0,0,0.1)', width:'360px' },
  title: { textAlign:'center', margin:'0 0 0.25rem', color:'#1a1a2e' },
  sub: { textAlign:'center', color:'#666', marginBottom:'1.5rem' },
  error: { background:'#fee2e2', color:'#991b1b', padding:'0.5rem 1rem', borderRadius:'6px', marginBottom:'1rem' },
  input: { width:'100%', padding:'0.75rem', marginBottom:'1rem', border:'1px solid #ddd', borderRadius:'6px', fontSize:'0.95rem', boxSizing:'border-box' },
  btn: { width:'100%', padding:'0.75rem', background:'#4f46e5', color:'#fff', border:'none', borderRadius:'6px', fontSize:'1rem', cursor:'pointer' }
};
