import React, { useEffect, useState } from 'react';
const API = import.meta.env.VITE_API_URL || 'http://localhost:4000';
function login(username, password) {
  return fetch(`${API}/api/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password })
  }).then(r => r.json());
}
function fetchCustomers(token) {
  return fetch(`${API}/api/customers`, { headers: { Authorization: `Bearer ${token}` }}).then(r => r.json());
}
export default function App(){
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user')||'null'));
  const [customers, setCustomers] = useState([]);
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  useEffect(() => { if (token) { fetchCustomers(token).then(setCustomers); }}, [token]);
  const doLogin = async () => {
    const res = await login(loginForm.username, loginForm.password);
    if (res.token) {
      setToken(res.token);
      setUser(res.user);
      localStorage.setItem('token', res.token);
      localStorage.setItem('user', JSON.stringify(res.user));
    } else { alert(res.message || 'Error'); }
  };
  if (!token) {
    return (
      <div style={{padding:20}}>
        <h2>Login</h2>
        <input placeholder="usuario" value={loginForm.username} onChange={e=>setLoginForm({...loginForm, username: e.target.value})} />
        <input placeholder="contraseña" type="password" value={loginForm.password} onChange={e=>setLoginForm({...loginForm, password: e.target})} />
        <button onClick={doLogin}>Entrar</button>
      </div>
    );
  }
  return (
    <div style={{padding:20}}>
      <h1>Bienvenido, {user.username} ({user.role})</h1>
      <h3>Clientes</h3>
      <ul>
        {customers.map(c=> <li key={c.id}>{c.name} - {c.points} pts</li>)}
      </ul>
    </div>
  );
}