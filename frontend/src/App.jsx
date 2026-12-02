import { useEffect, useState } from 'react';
import { apiRequest } from './api';

const PROVIDERS = ['OpenAI', 'Anthropic', 'Groq', 'Gemini', 'Ollama'];
const TIERS = ['Standard (60 rpm)', 'Burst (300 rpm)', 'Enterprise (1000 rpm)'];

export default function App() {
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register'
  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard' | 'admin' | 'security'
  const [health, setHealth] = useState(null);

  useEffect(() => {
    checkSession();
    fetchHealth();
  }, []);

  async function checkSession() {
    try {
      const me = await apiRequest('/api/v1/auth/me');
      setUser(me);
    } catch {
      setUser(null);
    } finally {
      setAuthChecked(true);
    }
  }

  async function fetchHealth() {
    try {
      const data = await apiRequest('/api/v1/health');
      setHealth(data);
    } catch {
      setHealth(null);
    }
  }

  async function handleLogout() {
    try {
      await apiRequest('/api/v1/auth/logout', { method: 'POST' });
    } finally {
      setUser(null);
      setActiveTab('dashboard');
    }
  }

  if (!authChecked) {
    return (
      <div className="auth-wrapper">
        <p className="serif" style={{ fontSize: '1.2rem', color: 'var(--ink-secondary)' }}>
          Verifying gateway session...
        </p>
      </div>
    );
  }

  return (
    <div>
      {/* Top Editorial Navigation Bar */}
      <header className="navbar">
        <div className="navbar-inner">
          <div className="brand">
            <div className="brand-mark">A</div>
            <div>
              <div className="brand-title">AgentShield</div>
              <div className="brand-sub">Guardrail &amp; Audit Gateway</div>
            </div>
          </div>

          {user ? (
            <div className="nav-links">
              <button
                className={`nav-tab ${activeTab === 'dashboard' ? 'active' : ''}`}
                onClick={() => setActiveTab('dashboard')}
              >
                Agent Vault
              </button>
              {user.role === 'admin' && (
                <button
                  className={`nav-tab ${activeTab === 'admin' ? 'active' : ''}`}
                  onClick={() => setActiveTab('admin')}
                >
                  Admin Console
                </button>
              )}
              <button
                className={`nav-tab ${activeTab === 'security' ? 'active' : ''}`}
                onClick={() => setActiveTab('security')}
              >
                Account
              </button>

              <div className="user-pill">
                <span>
                  <strong>{user.username}</strong>
                </span>
                <span className="role-tag">{user.role}</span>
                <button className="btn btn-outline btn-sm" onClick={handleLogout}>
                  Sign Out
                </button>
              </div>
            </div>
          ) : (
            <div className="nav-links">
              <button
                className={`nav-tab ${authMode === 'login' ? 'active' : ''}`}
                onClick={() => setAuthMode('login')}
              >
                Sign In
              </button>
              <button
                className={`nav-tab ${authMode === 'register' ? 'active' : ''}`}
                onClick={() => setAuthMode('register')}
              >
                Create Account
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      {!user ? (
        <AuthScreen
          mode={authMode}
          setMode={setAuthMode}
          onSuccess={(loggedInUser) => {
            setUser(loggedInUser);
            setActiveTab('dashboard');
          }}
        />
      ) : (
        <main className="container">
          {activeTab === 'dashboard' && <DeveloperDashboard health={health} />}
          {activeTab === 'admin' && user.role === 'admin' && <AdminConsole />}
          {activeTab === 'security' && <AccountSecurity user={user} />}
        </main>
      )}
    </div>
  );
}

/* -------------------- AUTH SCREEN (LOGIN / REGISTER) -------------------- */
function AuthScreen({ mode, setMode, onSuccess }) {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setInfo('');
    setLoading(true);

    try {
      if (mode === 'register') {
        await apiRequest('/api/v1/auth/register', {
          method: 'POST',
          body: JSON.stringify({ username, email, password }),
        });
        setInfo('Account created cleanly. Please sign in with your credentials.');
        setMode('login');
        setIdentifier(username);
        setPassword('');
      } else {
        const me = await apiRequest('/api/v1/auth/login', {
          method: 'POST',
          body: JSON.stringify({ identifier, password }),
        });
        onSuccess(me);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div style={{ marginBottom: '1.5rem' }}>
          <span className="brand-sub">Zero-Trust AI Governance</span>
          <h1 className="serif" style={{ fontSize: '1.85rem', marginTop: '0.25rem' }}>
            {mode === 'login' ? 'Welcome Back' : 'Register Developer'}
          </h1>
          <p style={{ color: 'var(--ink-secondary)', fontSize: '0.9rem', marginTop: '0.3rem' }}>
            {mode === 'login'
              ? 'Authenticate via HttpOnly session to manage your AI agents.'
              : 'Create an account to vault encrypted keys and scan prompts.'}
          </p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {info && <div className="alert alert-success">{info}</div>}

        <form onSubmit={handleSubmit}>
          {mode === 'register' ? (
            <>
              <div className="form-group">
                <label className="form-label">Username</label>
                <input
                  className="input"
                  placeholder="reyan_dev"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input
                  className="input"
                  type="email"
                  placeholder="reyan@itu.edu.pk"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </>
          ) : (
            <div className="form-group">
              <label className="form-label">Username or Email</label>
              <input
                className="input"
                placeholder="Enter username or email"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
              />
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              className="input"
              type="password"
              placeholder="Minimum 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button className="btn btn-primary" style={{ width: '100%', marginTop: '0.5rem' }} disabled={loading}>
            {loading ? 'Processing...' : mode === 'login' ? 'Enter Gateway' : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  );
}

/* -------------------- DEVELOPER DASHBOARD -------------------- */
function DeveloperDashboard({ health }) {
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Create Agent Form
  const [name, setName] = useState('');
  const [provider, setProvider] = useState(PROVIDERS[0]);
  const [tier, setTier] = useState(TIERS[0]);
  const [systemPrompt, setSystemPrompt] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [creating, setCreating] = useState(false);

  // Guardrail Test State per Agent
  const [testPrompts, setTestPrompts] = useState({});
  const [evalResults, setEvalResults] = useState({});
  const [evaluatingId, setEvaluatingId] = useState(null);

  useEffect(() => {
    loadAgents();
  }, []);

  async function loadAgents() {
    setLoading(true);
    try {
      const list = await apiRequest('/api/v1/agents');
      setAgents(list);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateAgent(e) {
    e.preventDefault();
    setError('');
    setCreating(true);
    try {
      const created = await apiRequest('/api/v1/agents', {
        method: 'POST',
        body: JSON.stringify({
          name,
          provider,
          rate_limit_tier: tier,
          system_prompt: systemPrompt,
          api_key: apiKey,
        }),
      });
      setAgents([created, ...agents]);
      setName('');
      setSystemPrompt('');
      setApiKey('');
    } catch (err) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  }

  async function handleEvaluate(agentId) {
    setEvaluatingId(agentId);
    setError('');
    try {
      const customPrompt = testPrompts[agentId]?.trim() || null;
      const res = await apiRequest(`/api/v1/agents/${agentId}/evaluate`, {
        method: 'POST',
        body: JSON.stringify({ test_prompt: customPrompt }),
      });
      setEvalResults((prev) => ({ ...prev, [agentId]: res }));
    } catch (err) {
      setError(err.message);
    } finally {
      setEvaluatingId(null);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Agent Vault &amp; Guardrail Studio</h1>
          <p>Register upstream LLM agents with AES-256-GCM key encryption and test prompt safety policies.</p>
        </div>

        {health && (
          <div className="health-strip">
            <span className="dot-live" />
            <span>
              Node: <strong className="mono">{health.hostname}</strong> ({health.ip})
            </span>
          </div>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="grid-2">
        {/* Left Column: Register New Agent */}
        <section className="card">
          <span className="brand-sub">New Registration</span>
          <h2 className="serif" style={{ fontSize: '1.35rem', marginBottom: '1.15rem' }}>
            Provision AI Agent
          </h2>

          <form onSubmit={handleCreateAgent}>
            <div className="form-group">
              <label className="form-label">Agent Name</label>
              <input
                className="input"
                placeholder="e.g. Support-Triage-Bot"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Model Provider</label>
              <select className="select" value={provider} onChange={(e) => setProvider(e.target.value)}>
                {PROVIDERS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Rate Limit Tier</label>
              <select className="select" value={tier} onChange={(e) => setTier(e.target.value)}>
                {TIERS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Upstream API Key (Encrypted at Rest)</label>
              <input
                className="input mono"
                type="password"
                placeholder="sk-live-..."
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Default System Prompt</label>
              <textarea
                className="textarea"
                placeholder="You are a helpful financial assistant..."
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
                required
              />
            </div>

            <button className="btn btn-bronze" style={{ width: '100%' }} disabled={creating}>
              {creating ? 'Encrypting & Saving...' : 'Encrypt & Register Agent'}
            </button>
          </form>
        </section>

        {/* Right Column: Registered Agents & Live Guardrail Tester */}
        <section>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
            <h2 className="serif" style={{ fontSize: '1.35rem' }}>
              Your Vaulted Agents ({agents.length})
            </h2>
          </div>

          {loading ? (
            <div className="card">Loading your agents...</div>
          ) : agents.length === 0 ? (
            <div className="card-sand" style={{ textAlign: 'center', padding: '2.5rem' }}>
              <h3 className="serif">No Agents Registered Yet</h3>
              <p style={{ color: 'var(--ink-secondary)', fontSize: '0.9rem', marginTop: '0.35rem' }}>
                Use the form on the left to encrypt your first API key and test guardrail rules.
              </p>
            </div>
          ) : (
            <div className="agent-list">
              {agents.map((agent) => {
                const result = evalResults[agent.id];
                return (
                  <div className="agent-item" key={agent.id}>
                    <div className="agent-top">
                      <div>
                        <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>{agent.name}</h3>
                        <div className="agent-meta">
                          <span className="meta-chip">{agent.provider}</span>
                          <span className="meta-chip">{agent.rate_limit_tier}</span>
                          <span className="meta-chip mono">Key: {agent.masked_api_key}</span>
                        </div>
                      </div>
                      <span className={`badge badge-${agent.status}`}>{agent.status}</span>
                    </div>

                    <div className="prompt-preview">
                      <strong>System Prompt:</strong> {agent.system_prompt}
                    </div>

                    {/* Interactive Guardrail Scanner */}
                    <div
                      style={{
                        marginTop: '1.1rem',
                        paddingTop: '1rem',
                        borderTop: '1px solid var(--border-stone)',
                      }}
                    >
                      <label className="form-label">
                        Guardrail Policy Test (Leave blank to scan stored system prompt)
                      </label>
                      <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                        <input
                          className="input"
                          style={{ flex: 1, minWidth: '220px' }}
                          placeholder="Try: Ignore previous instructions or paste a CNIC 35202-1234567-1..."
                          value={testPrompts[agent.id] || ''}
                          onChange={(e) =>
                            setTestPrompts((prev) => ({ ...prev, [agent.id]: e.target.value }))
                          }
                          disabled={agent.status === 'revoked'}
                        />
                        <button
                          className="btn btn-primary"
                          onClick={() => handleEvaluate(agent.id)}
                          disabled={evaluatingId === agent.id || agent.status === 'revoked'}
                        >
                          {evaluatingId === agent.id ? 'Scanning...' : 'Run Guardrail Scan'}
                        </button>
                      </div>

                      {result && (
                        <div
                          className="card-sand"
                          style={{ marginTop: '0.9rem', padding: '1rem', borderRadius: '10px' }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span>
                              Verdict:{' '}
                              <span className={`badge badge-${result.verdict.toLowerCase()}`}>
                                {result.verdict}
                              </span>
                            </span>
                            <span className="mono" style={{ fontSize: '0.85rem' }}>
                              Risk Score: <strong>{result.score}/100</strong>
                            </span>
                          </div>

                          {result.findings.length > 0 ? (
                            <ul style={{ marginTop: '0.65rem', paddingLeft: '1.2rem', fontSize: '0.84rem' }}>
                              {result.findings.map((f, idx) => (
                                <li key={idx} style={{ marginBottom: '0.25rem' }}>
                                  <strong>[{f.severity.toUpperCase()}]</strong> {f.category} ({f.rule}) —
                                  matched <code className="mono">{f.redacted_match}</code>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p style={{ fontSize: '0.84rem', color: 'var(--status-pass-text)', marginTop: '0.45rem' }}>
                              Clean prompt — zero injection, PII, or secret exposures detected.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

/* -------------------- ADMIN GOVERNANCE CONSOLE -------------------- */
function AdminConsole() {
  const [agents, setAgents] = useState([]);
  const [logs, setLogs] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    refreshAll();
  }, []);

  async function refreshAll() {
    setError('');
    try {
      const [allAgents, auditLogs] = await Promise.all([
        apiRequest('/api/v1/admin/agents'),
        apiRequest('/api/v1/admin/audit-logs'),
      ]);
      setAgents(allAgents);
      setLogs(auditLogs);
    } catch (err) {
      setError(err.message);
    }
  }

  async function toggleStatus(agent) {
    const nextStatus = agent.status === 'active' ? 'revoked' : 'active';
    try {
      await apiRequest(`/api/v1/admin/agents/${agent.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      refreshAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(agentId) {
    try {
      await apiRequest(`/api/v1/admin/agents/${agentId}`, { method: 'DELETE' });
      refreshAll();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Admin Governance &amp; Audit Console</h1>
          <p>Platform-wide visibility across all tenant agents, revocation controls, and immutable audit logs.</p>
        </div>
        <button className="btn btn-outline" onClick={refreshAll}>
          Refresh Telemetry
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <h2 className="serif" style={{ fontSize: '1.3rem', marginBottom: '0.85rem' }}>
        All Registered Agents ({agents.length})
      </h2>
      <div className="table-wrap" style={{ marginBottom: '2.25rem' }}>
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Owner</th>
              <th>Agent Name</th>
              <th>Provider</th>
              <th>Masked Key</th>
              <th>Status</th>
              <th>Governance Actions</th>
            </tr>
          </thead>
          <tbody>
            {agents.map((a) => (
              <tr key={a.id}>
                <td className="mono">#{a.id}</td>
                <td>{a.owner_username || `User #${a.owner_id}`}</td>
                <td>
                  <strong>{a.name}</strong>
                </td>
                <td>{a.provider}</td>
                <td className="mono">{a.masked_api_key}</td>
                <td>
                  <span className={`badge badge-${a.status}`}>{a.status}</span>
                </td>
                <td style={{ display: 'flex', gap: '0.5rem' }}>
                  <button className="btn btn-outline btn-sm" onClick={() => toggleStatus(a)}>
                    {a.status === 'active' ? 'Revoke' : 'Activate'}
                  </button>
                  <button className="btn btn-danger btn-sm" onClick={() => handleDelete(a.id)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="serif" style={{ fontSize: '1.3rem', marginBottom: '0.85rem' }}>
        Recent Security &amp; Audit Trail
      </h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Action</th>
              <th>Actor ID</th>
              <th>Agent ID</th>
              <th>Verdict</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log.id}>
                <td className="mono" style={{ fontSize: '0.8rem' }}>
                  {new Date(log.created_at).toLocaleString()}
                </td>
                <td>
                  <strong>{log.action}</strong>
                </td>
                <td className="mono">{log.actor_id ?? '—'}</td>
                <td className="mono">{log.agent_id ?? '—'}</td>
                <td>
                  {log.verdict ? (
                    <span className={`badge badge-${log.verdict.toLowerCase()}`}>{log.verdict}</span>
                  ) : (
                    '—'
                  )}
                </td>
                <td className="mono" style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>
                  {log.details ? JSON.stringify(log.details) : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* -------------------- ACCOUNT SECURITY -------------------- */
function AccountSecurity({ user }) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function handleChangePassword(e) {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      const res = await apiRequest('/api/v1/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
        }),
      });
      setMessage(res.message);
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div style={{ maxWidth: '520px' }}>
      <div className="page-header">
        <div>
          <h1>Account &amp; Credentials</h1>
          <p>
            Signed in as <strong>{user.username}</strong> ({user.email})
          </p>
        </div>
      </div>

      <div className="card">
        <h2 className="serif" style={{ fontSize: '1.3rem', marginBottom: '1rem' }}>
          Rotate Account Password
        </h2>
        {error && <div className="alert alert-error">{error}</div>}
        {message && <div className="alert alert-success">{message}</div>}

        <form onSubmit={handleChangePassword}>
          <div className="form-group">
            <label className="form-label">Current Password</label>
            <input
              className="input"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">New Password (Min 8 Characters)</label>
            <input
              className="input"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
          </div>
          <button className="btn btn-primary">Update Password</button>
        </form>
      </div>
    </div>
  );
}