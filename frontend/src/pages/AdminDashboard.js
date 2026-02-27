import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import api from '../api';

const STATUSES = ['Pending','In Progress','Resolved','Closed'];
const CATEGORIES = ['','Plumbing','Electrical','Furniture','Cleanliness','Network','Other'];
const STATUS_COLOR = { 'Pending':'#f59e0b','In Progress':'#3b82f6','Resolved':'#10b981','Closed':'#6b7280' };

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [complaints, setComplaints] = useState([]);
  const [filters, setFilters] = useState({ category:'', status:'' });
  const [editing, setEditing] = useState(null); // { id, status, adminNote }
  const [msg, setMsg] = useState('');

  const fetchComplaints = async () => {
    const params = {};
    if (filters.category) params.category = filters.category;
    if (filters.status)   params.status   = filters.status;
    const { data } = await api.get('/complaints', { params });
    setComplaints(data);
  };

  useEffect(() => { fetchComplaints(); }, [filters]);

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/complaints/${editing.id}`, { status: editing.status, adminNote: editing.adminNote });
      setMsg('Complaint updated!');
      setEditing(null);
      fetchComplaints();
    } catch (err) {
      setMsg('Update failed');
    }
  };

  const stats = {
    total: complaints.length,
    pending: complaints.filter(c => c.status === 'Pending').length,
    inProgress: complaints.filter(c => c.status === 'In Progress').length,
    resolved: complaints.filter(c => c.status === 'Resolved').length,
  };

  return (
    <div style={styles.page}>
      <nav style={styles.nav}>
        <span style={styles.brand}>🏠 HostelOps — Admin</span>
        <span>Logged in as {user.name}</span>
        <button style={styles.logoutBtn} onClick={() => { logout(); navigate('/'); }}>Logout</button>
      </nav>

      <div style={styles.container}>
        {/* Stats */}
        <div style={styles.statsRow}>
          {[['Total', stats.total, '#4f46e5'],['Pending', stats.pending,'#f59e0b'],['In Progress',stats.inProgress,'#3b82f6'],['Resolved',stats.resolved,'#10b981']].map(([label,val,color]) => (
            <div key={label} style={{...styles.statCard, borderTop:`4px solid ${color}`}}>
              <div style={{fontSize:'1.8rem',fontWeight:'bold',color}}>{val}</div>
              <div style={{color:'#666'}}>{label}</div>
            </div>
          ))}
        </div>

        {msg && <div style={styles.success}>{msg}</div>}

        {/* Filters */}
        <div style={styles.filterRow}>
          <select style={styles.select} value={filters.category} onChange={e=>setFilters({...filters,category:e.target.value})}>
            {CATEGORIES.map(c => <option key={c} value={c}>{c || 'All Categories'}</option>)}
          </select>
          <select style={styles.select} value={filters.status} onChange={e=>setFilters({...filters,status:e.target.value})}>
            <option value="">All Statuses</option>
            {STATUSES.map(s => <option key={s}>{s}</option>)}
          </select>
        </div>

        {/* Complaints Table */}
        <div style={styles.tableWrap}>
          <table style={styles.table}>
            <thead>
              <tr style={{background:'#f8f9fa'}}>
                {['Student','Room','Category','Priority','Description','Status','Submitted','Action'].map(h => (
                  <th key={h} style={styles.th}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {complaints.map(c => (
                <tr key={c._id} style={{borderBottom:'1px solid #eee'}}>
                  <td style={styles.td}><b>{c.student?.name}</b><br/><small>{c.student?.email}</small></td>
                  <td style={styles.td}>{c.roomNo || c.student?.roomNo || '-'}</td>
                  <td style={styles.td}>{c.category}</td>
                  <td style={styles.td}>{c.priority}</td>
                  <td style={{...styles.td, maxWidth:'200px', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap'}} title={c.description}>{c.description}</td>
                  <td style={styles.td}>
                    <span style={{...styles.badge, background: STATUS_COLOR[c.status]||'#999'}}>{c.status}</span>
                  </td>
                  <td style={styles.td}>{new Date(c.createdAt).toLocaleDateString()}</td>
                  <td style={styles.td}>
                    <button style={styles.editBtn} onClick={() => setEditing({ id: c._id, status: c.status, adminNote: c.adminNote || '' })}>
                      Update
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {complaints.length === 0 && <p style={{textAlign:'center',padding:'2rem',color:'#999'}}>No complaints found.</p>}
        </div>
      </div>

      {/* Update Modal */}
      {editing && (
        <div style={styles.overlay} onClick={() => setEditing(null)}>
          <div style={styles.modal} onClick={e => e.stopPropagation()}>
            <h3 style={{marginTop:0}}>Update Complaint Status</h3>
            <form onSubmit={handleUpdate}>
              <label style={styles.label}>Status</label>
              <select style={styles.input} value={editing.status} onChange={e=>setEditing({...editing,status:e.target.value})}>
                {STATUSES.map(s => <option key={s}>{s}</option>)}
              </select>
              <label style={styles.label}>Admin Note (optional)</label>
              <textarea style={{...styles.input,height:'80px'}}
                value={editing.adminNote} onChange={e=>setEditing({...editing,adminNote:e.target.value})} />
              <div style={{display:'flex',gap:'0.75rem'}}>
                <button style={styles.btn} type="submit">Save Changes</button>
                <button style={styles.cancelBtn} type="button" onClick={() => setEditing(null)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  page: { minHeight:'100vh', background:'#f0f2f5', fontFamily:'Arial,sans-serif' },
  nav: { display:'flex', justifyContent:'space-between', alignItems:'center', background:'#1a1a2e', color:'#fff', padding:'1rem 2rem' },
  brand: { fontSize:'1.2rem', fontWeight:'bold' },
  logoutBtn: { background:'#ef4444', color:'#fff', border:'none', padding:'0.4rem 1rem', borderRadius:'6px', cursor:'pointer' },
  container: { maxWidth:'1100px', margin:'2rem auto', padding:'0 1rem' },
  statsRow: { display:'flex', gap:'1rem', marginBottom:'1.5rem', flexWrap:'wrap' },
  statCard: { flex:1, minWidth:'120px', background:'#fff', padding:'1rem 1.5rem', borderRadius:'10px', boxShadow:'0 2px 8px rgba(0,0,0,0.06)' },
  success: { background:'#d1fae5', color:'#065f46', padding:'0.75rem 1rem', borderRadius:'6px', marginBottom:'1rem' },
  filterRow: { display:'flex', gap:'1rem', marginBottom:'1rem' },
  select: { padding:'0.6rem', border:'1px solid #ddd', borderRadius:'6px', fontSize:'0.95rem' },
  tableWrap: { background:'#fff', borderRadius:'10px', boxShadow:'0 2px 8px rgba(0,0,0,0.06)', overflowX:'auto' },
  table: { width:'100%', borderCollapse:'collapse' },
  th: { padding:'0.75rem 1rem', textAlign:'left', fontWeight:'bold', fontSize:'0.85rem', color:'#555' },
  td: { padding:'0.75rem 1rem', fontSize:'0.875rem', verticalAlign:'top' },
  badge: { color:'#fff', padding:'0.2rem 0.75rem', borderRadius:'20px', fontSize:'0.75rem', whiteSpace:'nowrap' },
  editBtn: { background:'#4f46e5', color:'#fff', border:'none', padding:'0.35rem 0.85rem', borderRadius:'5px', cursor:'pointer', fontSize:'0.8rem' },
  overlay: { position:'fixed', top:0, left:0, right:0, bottom:0, background:'rgba(0,0,0,0.4)', display:'flex', justifyContent:'center', alignItems:'center', zIndex:999 },
  modal: { background:'#fff', padding:'2rem', borderRadius:'12px', width:'400px', boxShadow:'0 8px 32px rgba(0,0,0,0.15)' },
  label: { display:'block', marginBottom:'0.25rem', fontWeight:'bold', fontSize:'0.875rem' },
  input: { width:'100%', padding:'0.65rem', marginBottom:'1rem', border:'1px solid #ddd', borderRadius:'6px', fontSize:'0.95rem', boxSizing:'border-box' },
  btn: { flex:1, padding:'0.7rem', background:'#4f46e5', color:'#fff', border:'none', borderRadius:'6px', cursor:'pointer' },
  cancelBtn: { flex:1, padding:'0.7rem', background:'#fff', color:'#666', border:'1px solid #ddd', borderRadius:'6px', cursor:'pointer' },
};
