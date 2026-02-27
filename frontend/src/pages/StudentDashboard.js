import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import api from '../api';

const CATEGORIES = ['Plumbing','Electrical','Furniture','Cleanliness','Network','Other'];
const PRIORITIES = ['Low','Medium','High'];

const STATUS_COLOR = {
  'Pending': '#f59e0b',
  'In Progress': '#3b82f6',
  'Resolved': '#10b981',
  'Closed': '#6b7280',
};

export default function StudentDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [complaints, setComplaints] = useState([]);
  const [form, setForm] = useState({ category:'Plumbing', description:'', priority:'Medium', roomNo:'' });
  const [msg, setMsg] = useState('');
  const [tab, setTab] = useState('list'); // 'list' | 'new'

  const fetchComplaints = async () => {
    const { data } = await api.get('/complaints/my');
    setComplaints(data);
  };

  useEffect(() => { fetchComplaints(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/complaints', form);
      setMsg('Complaint submitted successfully!');
      setForm({ category:'Plumbing', description:'', priority:'Medium', roomNo:'' });
      setTab('list');
      fetchComplaints();
    } catch (err) {
      setMsg(err.response?.data?.message || 'Submission failed');
    }
  };

  return (
    <div style={styles.page}>
      <nav style={styles.nav}>
        <span style={styles.brand}>🏠 HostelOps</span>
        <span>Welcome, {user.name}</span>
        <button style={styles.logoutBtn} onClick={() => { logout(); navigate('/'); }}>Logout</button>
      </nav>

      <div style={styles.container}>
        <div style={styles.tabs}>
          <button style={tab==='list'?styles.tabActive:styles.tab} onClick={()=>setTab('list')}>My Complaints</button>
          <button style={tab==='new'?styles.tabActive:styles.tab} onClick={()=>setTab('new')}>+ New Complaint</button>
        </div>

        {msg && <div style={styles.success}>{msg}</div>}

        {tab === 'new' && (
          <form onSubmit={handleSubmit} style={styles.form}>
            <h3>Submit New Complaint</h3>
            <label style={styles.label}>Category</label>
            <select style={styles.input} value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>
              {CATEGORIES.map(c => <option key={c}>{c}</option>)}
            </select>

            <label style={styles.label}>Priority</label>
            <select style={styles.input} value={form.priority} onChange={e=>setForm({...form,priority:e.target.value})}>
              {PRIORITIES.map(p => <option key={p}>{p}</option>)}
            </select>

            <label style={styles.label}>Room Number</label>
            <input style={styles.input} placeholder="e.g. A-204"
              value={form.roomNo} onChange={e=>setForm({...form,roomNo:e.target.value})} />

            <label style={styles.label}>Description</label>
            <textarea style={{...styles.input,height:'100px',resize:'vertical'}}
              placeholder="Describe the issue in detail (min 10 chars)"
              value={form.description} onChange={e=>setForm({...form,description:e.target.value})} required minLength={10} />

            <button style={styles.btn} type="submit">Submit Complaint</button>
          </form>
        )}

        {tab === 'list' && (
          <div>
            <h3>My Complaints ({complaints.length})</h3>
            {complaints.length === 0 ? (
              <p style={{color:'#666'}}>No complaints submitted yet.</p>
            ) : (
              complaints.map(c => (
                <div key={c._id} style={styles.card}>
                  <div style={styles.cardHeader}>
                    <span style={styles.category}>{c.category}</span>
                    <span style={{...styles.badge, background: STATUS_COLOR[c.status]||'#999'}}>{c.status}</span>
                    <span style={styles.priority}>Priority: {c.priority}</span>
                  </div>
                  <p style={styles.desc}>{c.description}</p>
                  {c.adminNote && <p style={styles.note}>📝 Admin note: {c.adminNote}</p>}
                  <small style={{color:'#999'}}>Submitted: {new Date(c.createdAt).toLocaleString()}</small>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  page: { minHeight:'100vh', background:'#f0f2f5', fontFamily:'Arial,sans-serif' },
  nav: { display:'flex', justifyContent:'space-between', alignItems:'center', background:'#1a1a2e', color:'#fff', padding:'1rem 2rem' },
  brand: { fontSize:'1.2rem', fontWeight:'bold' },
  logoutBtn: { background:'#ef4444', color:'#fff', border:'none', padding:'0.4rem 1rem', borderRadius:'6px', cursor:'pointer' },
  container: { maxWidth:'800px', margin:'2rem auto', padding:'0 1rem' },
  tabs: { display:'flex', gap:'0.5rem', marginBottom:'1.5rem' },
  tab: { padding:'0.5rem 1.2rem', background:'#fff', border:'2px solid #ddd', borderRadius:'6px', cursor:'pointer' },
  tabActive: { padding:'0.5rem 1.2rem', background:'#4f46e5', color:'#fff', border:'2px solid #4f46e5', borderRadius:'6px', cursor:'pointer' },
  form: { background:'#fff', padding:'1.5rem', borderRadius:'10px', boxShadow:'0 2px 8px rgba(0,0,0,0.08)' },
  label: { display:'block', marginBottom:'0.25rem', fontWeight:'bold', fontSize:'0.875rem' },
  input: { width:'100%', padding:'0.65rem', marginBottom:'1rem', border:'1px solid #ddd', borderRadius:'6px', fontSize:'0.95rem', boxSizing:'border-box' },
  btn: { width:'100%', padding:'0.75rem', background:'#4f46e5', color:'#fff', border:'none', borderRadius:'6px', fontSize:'1rem', cursor:'pointer' },
  success: { background:'#d1fae5', color:'#065f46', padding:'0.75rem 1rem', borderRadius:'6px', marginBottom:'1rem' },
  card: { background:'#fff', padding:'1.25rem', borderRadius:'10px', boxShadow:'0 2px 8px rgba(0,0,0,0.06)', marginBottom:'1rem' },
  cardHeader: { display:'flex', gap:'1rem', alignItems:'center', marginBottom:'0.5rem', flexWrap:'wrap' },
  category: { fontWeight:'bold', color:'#1a1a2e' },
  badge: { color:'#fff', padding:'0.2rem 0.75rem', borderRadius:'20px', fontSize:'0.8rem' },
  priority: { color:'#666', fontSize:'0.875rem' },
  desc: { margin:'0.5rem 0', color:'#333' },
  note: { background:'#eff6ff', padding:'0.5rem 0.75rem', borderRadius:'6px', color:'#1e40af', fontSize:'0.875rem' },
};
