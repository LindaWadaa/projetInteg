import React, { useState, useEffect } from 'react';
import {
  Monitor, LayoutDashboard, FolderKanban, Users,
  Settings, LogOut, FileText, Send, Trash2, Link, CheckCircle, Clock, Plus, MessageSquare, User,
  Bell, CheckSquare, Square, X, ClipboardList, AlertTriangle
} from 'lucide-react';
import devTrackLogo from './assets/DEVTrack.svg';

// --- CONFIGURATION API PHP ---
// Par défaut, `npm start` lance un serveur PHP local sur 127.0.0.1:8000.
const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

export default function App() {
  const [currentUser, setCurrentUser] = useState(() => localStorage.getItem('currentUser') || null);
  const [currentView, setCurrentView] = useState(() => localStorage.getItem('currentView') || 'dashboard');

  const loadProfile = (email) => {
    const saved = localStorage.getItem(`profile_${email}`);
    if (saved) return JSON.parse(saved);
    if (email === 'admin@admin.com') return { nom: 'Administrateur', email: 'admin@admin.com', avatarUrl: null };
    if (email === 'alice@example.com') return { nom: 'Alice Dupont', email: 'alice@example.com', avatarUrl: null };
    return { nom: '', email: '', avatarUrl: null };
  };

  const [profile, setProfile] = useState(() => {
    const userEmail = localStorage.getItem('currentUserEmail');
    if (userEmail) return loadProfile(userEmail);
    return { nom: '', email: '', avatarUrl: null };
  });

  useEffect(() => {
    try {
      if (currentUser && profile.email) {
        localStorage.setItem('currentUser', currentUser);
        localStorage.setItem('currentView', currentView);
        localStorage.setItem('currentUserEmail', profile.email);
        localStorage.setItem(`profile_${profile.email}`, JSON.stringify(profile));
      } else {
        localStorage.removeItem('currentUser');
        localStorage.removeItem('currentView');
        localStorage.removeItem('currentUserEmail');
        // On ne supprime surtout pas les `profile_xxx` pour garder les photos !
      }
    } catch (e) {
      if (e.name === 'QuotaExceededError') {
        alert("L'image choisie est trop volumineuse pour être sauvegardée dans la mémoire locale (Max ~3MB). Veuillez en choisir une plus petite.");
      }
    }
  }, [currentUser, currentView, profile]);

  const [clients, setClients] = useState([]);
  const [projects, setProjects] = useState([]);
  const [collaborators, setCollaborators] = useState({});
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notificationsLoading, setNotificationsLoading] = useState(false);

  // --- Synchronisation avec PHP ---
  // Cette fonction s'exécutera automatiquement à chaque fois qu'un utilisateur se connecte
  useEffect(() => {
    if (currentUser) {
      // 1. Récupération des projets depuis PHP
      fetch(`${API_URL}/get_projects.php?email=${profile.email}`)
        .then(res => res.json())
        .then(data => {
          setProjects(data || []);
          // Charger les collaborateurs pour chaque projet
          if (currentUser === 'admin' && data) {
            data.forEach(p => loadCollaborators(p.id));
          }
        })
        .catch(err => console.error("Erreur de récupération des projets:", err));

      // Récupération des notifications
      fetchNotifications();

      // 2. Si c'est un agent admin, on récupère aussi tous les clients
      if (currentUser === 'admin') {
        fetch(`${API_URL}/get_clients.php`)
          .then(res => res.json())
          .then(data => setClients(data || []))
          .catch(err => console.error("Erreur de récupération des clients:", err));
      }
    }
  }, [currentUser, profile.email]);

  const loginUser = async (e) => {
    e.preventDefault();
    const email = e.target.email.value;
    const password = e.target.password.value;

    try {
      // Appel API vers le fichier login.php
      const response = await fetch(`${API_URL}/login.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (data.success) {
        setCurrentUser(data.role); // data.role doit être 'admin' ou 'client' généré par PHP

        // On fusionne les données de la base de données avec l'avatar local (Base64) s'il existe
        const localPhoto = loadProfile(email).avatarUrl;
        setProfile({ id: data.id, nom: data.nom, email: data.email, avatarUrl: localPhoto });

        setCurrentView('dashboard');
      } else {
        alert('Identifiants incorrects. Veuillez réessayer.');
      }
    } catch (error) {
      console.error("Problème de connexion au serveur PHP:", error);
      alert('Impossible de contacter le serveur. Vérifiez que XAMPP est allumé et que API_URL est correct.');
    }
  };

  const logout = () => setCurrentUser(null);

  // --- Handlers ---
  const handleAddProject = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const titre = formData.get('titre');
    const client_id = profile.id || 2; // Récupère l'ID réel ou mock Alice

    try {
      const response = await fetch(`${API_URL}/create_project.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ titre, client_id })
      });
      
      const data = await response.json();
      
      if (data.success) {
        setProjects([data.project, ...projects]); // On l'ajoute au début de la liste
        e.target.reset();
        alert('Projet créé et enregistré avec succès dans la base de données !');
      } else {
        alert('Erreur lors de la création : ' + data.message);
      }
    } catch (err) {
      console.error(err);
      alert('Erreur de connexion au serveur pour la création du projet.');
    }
  };

  const handleAddDocument = async (projectId, e) => {
    e.preventDefault();
    const file = e.target.document.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('document', file);
    formData.append('projet_id', projectId);
    formData.append('envoye_par', currentUser === 'admin' ? 'admin' : 'client');

    try {
      const response = await fetch(`${API_URL}/add_document.php`, {
        method: 'POST',
        body: formData
      });
      const data = await response.json();
      if(data.success) {
        setProjects(projects.map(p => {
          if (p.id === projectId) {
            return { ...p, documents: [data.document, ...p.documents] };
          }
          return p;
        }));
        e.target.reset();
      } else {
        alert("Erreur lors de l'envoi du document: " + data.message);
      }
    } catch(err) {
      console.error(err);
      alert("Erreur de connexion au serveur.");
    }
  };

  const handleAddComment = async (projectId, e) => {
    e.preventDefault();
    const text = e.target.comment.value;
    if (!text) return;

    try {
      const response = await fetch(`${API_URL}/add_comment.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projet_id: projectId,
          texte: text,
          envoye_par: currentUser === 'admin' ? 'admin' : 'client'
        })
      });
      const data = await response.json();
      if(data.success) {
        setProjects(projects.map(p => {
          if (p.id === projectId) {
            return { ...p, comments: [...p.comments, data.comment] };
          }
          return p;
        }));
        e.target.reset();
      } else {
        alert("Erreur lors de l'ajout du commentaire: " + data.message);
      }
    } catch(err) {
      console.error(err);
      alert("Erreur de connexion au serveur.");
    }
  };

  const handleDeleteProject = (id) => {
    setProjects(projects.filter(p => p.id !== id));
  };

  const handleDeleteClient = (id) => {
    setClients(clients.filter(c => c.id !== id));
  };

  const updateProjectInDB = async (id, dataToUpdate) => {
    try {
      await fetch(`${API_URL}/update_project.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, ...dataToUpdate })
      });
    } catch(err) {
      console.error('Erreur lors de la mise à jour:', err);
    }
  };

  const handleUpdateProgress = (id, newProgress) => {
    setProjects(projects.map(p => {
      if (p.id === id) {
        return { ...p, progression: parseInt(newProgress, 10) };
      }
      return p;
    }));
  };

  const handleProgressChangeComplete = (id, newProgress) => {
    updateProjectInDB(id, { progression: parseInt(newProgress, 10) });
  };

  const handleUpdateStatus = (id, newStatus) => {
    setProjects(projects.map(p => {
      if (p.id === id) {
        return { ...p, statut: newStatus };
      }
      return p;
    }));
    updateProjectInDB(id, { statut: newStatus });
  };

  // --- DEADLINE FUNCTIONS ---
  const setDeadline = async (projectId, deadline) => {
    try {
      const response = await fetch(`${API_URL}/set_deadline.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projet_id: projectId, date_limite: deadline })
      });
      const data = await response.json();
      if (data.success) {
        setProjects(projects.map(p => p.id === projectId ? { ...p, date_limite: deadline } : p));
      }
    } catch (err) {
      console.error('Erreur:', err);
    }
  };

  // --- COLLABORATOR FUNCTIONS ---
  const addCollaborator = async (projectId, userId, role = 'viewer') => {
    try {
      const response = await fetch(`${API_URL}/add_collaborator.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projet_id: projectId, utilisateur_id: userId, role })
      });
      const data = await response.json();
      if (data.success) {
        loadCollaborators(projectId);
      } else {
        alert(data.message);
      }
    } catch (err) {
      console.error('Erreur:', err);
    }
  };

  const loadCollaborators = async (projectId) => {
    try {
      const response = await fetch(`${API_URL}/get_collaborators.php?projet_id=${projectId}`);
      const data = await response.json();
      setCollaborators(prev => ({ ...prev, [projectId]: data }));
    } catch (err) {
      console.error('Erreur:', err);
    }
  };

  // --- NOTIFICATION FUNCTIONS ---
  const fetchNotifications = async () => {
    if (!profile.email) return;
    setNotificationsLoading(true);
    try {
      const response = await fetch(`${API_URL}/get_notifications.php?email=${profile.email}`);
      const data = await response.json();
      setNotifications(data || []);
    } catch (err) {
      console.error('Erreur de récupération des notifications:', err);
    } finally {
      setNotificationsLoading(false);
    }
  };

  const handleMarkNotificationRead = async (id) => {
    try {
      await fetch(`${API_URL}/mark_notification_read.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
      setNotifications(notifications.map(n => n.id === id ? { ...n, lu: true } : n));
    } catch (err) {
      console.error('Erreur:', err);
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    try {
      const userId = profile.id;
      await fetch(`${API_URL}/mark_notification_read.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ all: true, utilisateur_id: userId })
      });
      setNotifications(notifications.map(n => ({ ...n, lu: true })));
    } catch (err) {
      console.error('Erreur:', err);
    }
  };

  // --- TASK FUNCTIONS ---
  const handleAddTask = async (projectId, e) => {
    e.preventDefault();
    const input = e.target.querySelector('input[name="task"]');
    const titre = input?.value?.trim();
    if (!titre) return;

    try {
      const response = await fetch(`${API_URL}/create_task.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projet_id: projectId, titre })
      });
      const data = await response.json();
      if (data.success) {
        setProjects(projects.map(p => {
          if (p.id === projectId) {
            return { ...p, tasks: [...(p.tasks || []), data.task] };
          }
          return p;
        }));
        input.value = '';
      }
    } catch (err) {
      console.error('Erreur:', err);
    }
  };

  const handleToggleTask = async (taskId, projectId, currentStatus) => {
    const newStatus = !currentStatus;
    try {
      await fetch(`${API_URL}/update_task.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: taskId, completed: newStatus })
      });
      setProjects(projects.map(p => {
        if (p.id === projectId) {
          return {
            ...p,
            tasks: (p.tasks || []).map(t =>
              t.id === taskId ? { ...t, completed: newStatus } : t
            )
          };
        }
        return p;
      }));
    } catch (err) {
      console.error('Erreur:', err);
    }
  };

  const handleDeleteTask = async (taskId, projectId) => {
    try {
      await fetch(`${API_URL}/delete_task.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: taskId })
      });
      setProjects(projects.map(p => {
        if (p.id === projectId) {
          return { ...p, tasks: (p.tasks || []).filter(t => t.id !== taskId) };
        }
        return p;
      }));
    } catch (err) {
      console.error('Erreur:', err);
    }
  };

  // --- SORT PROJECTS BY DEADLINE ---
  const sortProjectsByDeadline = (list) => {
    return [...list].sort((a, b) => {
      const aOverdue = a.date_limite && new Date(a.date_limite) < new Date() && a.statut !== 'Terminé';
      const bOverdue = b.date_limite && new Date(b.date_limite) < new Date() && b.statut !== 'Terminé';
      if (aOverdue && !bOverdue) return -1;
      if (!aOverdue && bOverdue) return 1;
      if (a.date_limite && b.date_limite) return new Date(a.date_limite) - new Date(b.date_limite);
      if (a.date_limite && !b.date_limite) return -1;
      if (!a.date_limite && b.date_limite) return 1;
      return b.id - a.id;
    });
  };

  // --- Components ---

  const LoginScreen = () => (
    <div className="login-container" style={{ height: '100vh', width: '100vw', margin: 0, padding: 0, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="glass-card login-card" style={{ padding: '1.5rem', maxHeight: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', overflow: 'hidden' }}>
        <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
          <img src={devTrackLogo} alt="DEVTrack Logo" style={{ width: '100%', maxHeight: '40vh', minHeight: '80px', objectFit: 'contain' }} />
        </div>
        <form className="flex-column gap-2" onSubmit={loginUser}>
          <div className="form-group">
            <label>Adresse Email</label>
            <input type="email" name="email" className="form-control" required placeholder="Ex: admin@admin.com ou alice@example.com" />
          </div>
          <div className="form-group" style={{ marginBottom: '0.8rem' }}>
            <label>Mot de passe</label>
            <input type="password" name="password" className="form-control" required placeholder="Votre mot de passe" />
          </div>
          <button type="submit" className="btn btn-primary mt-2" style={{ width: '100%' }}>
            <Settings size={18} /> Se Connecter
          </button>
          <p className="text-muted" style={{ fontSize: '0.8rem', textAlign: 'center', marginTop: '0.5rem', marginBottom: 0 }}>
            Test Admin : admin@admin.com / admin<br />
            Test Client : alice@example.com / client
          </p>
        </form>
      </div>
    </div>
  );

  const NotificationsPanel = () => {
    const unread = notifications.filter(n => !n.lu);
    return (
      <div className="notifications-panel">
        <div className="notifications-header">
          <h4>Notifications</h4>
          {unread.length > 0 && (
            <button className="btn btn-secondary" style={{ padding: '0.3rem 0.8rem', fontSize: '0.8rem' }} onClick={handleMarkAllNotificationsRead}>
              Tout marquer lu
            </button>
          )}
          <button className="btn btn-close" onClick={() => setShowNotifications(false)} style={{ padding: '0.3rem', background: 'none', border: 'none', cursor: 'pointer' }}>
            <X size={18} />
          </button>
        </div>
        <div className="notifications-list">
          {notifications.length === 0 ? (
            <p className="text-muted" style={{ padding: '1rem', textAlign: 'center' }}>Aucune notification</p>
          ) : (
            notifications.map(n => (
              <div
                key={n.id}
                className={`notification-item ${n.lu ? '' : 'unread'}`}
                onClick={() => !n.lu && handleMarkNotificationRead(n.id)}
              >
                <div className="notification-icon">
                  {n.type === 'deadline_depassee' && <AlertTriangle size={16} style={{ color: '#ef4444' }} />}
                  {n.type === 'deadline_approche' && <Clock size={16} style={{ color: '#f59e0b' }} />}
                  {n.type === 'statut_change' && <CheckCircle size={16} style={{ color: '#3b82f6' }} />}
                  {n.type === 'commentaire' && <MessageSquare size={16} style={{ color: '#8b5cf6' }} />}
                  {(n.type === 'info' || !['deadline_depassee','deadline_approche','statut_change','commentaire'].includes(n.type)) && <Bell size={16} style={{ color: '#64748b' }} />}
                </div>
                <div className="notification-content">
                  <p>{n.message}</p>
                  <small className="text-muted">{new Date(n.date_creation).toLocaleDateString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</small>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  };

  const TopHeader = ({ title, subtitle }) => {
    const unreadCount = notifications.filter(n => !n.lu).length;
    return (
      <div className="header">
        <div>
          <h1>{title}</h1>
          <p className="text-muted">{subtitle}</p>
        </div>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <div className="notification-bell" onClick={() => { setShowNotifications(!showNotifications); if (!showNotifications) fetchNotifications(); }} style={{ position: 'relative', cursor: 'pointer' }}>
            <Bell size={22} style={{ color: 'var(--text-muted)' }} />
            {unreadCount > 0 && (
              <span className="notification-badge">{unreadCount}</span>
            )}
            {showNotifications && <NotificationsPanel />}
          </div>
          <div className="user-profile" onClick={() => setCurrentView('profile')}>
            <div className="avatar" style={{
              backgroundColor: currentUser === 'client' ? 'var(--secondary-pastel)' : 'var(--accent-pastel)',
              color: currentUser === 'client' ? '#064E3B' : '#831843',
              overflow: 'hidden',
              border: profile.avatarUrl ? 'none' : ''
            }}>
              {profile.avatarUrl ? (
                <img src={profile.avatarUrl} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                (profile.nom ? profile.nom.charAt(0).toUpperCase() : (currentUser === 'client' ? 'Cl' : 'A'))
              )}
            </div>
            <span>{profile.nom}</span>
          </div>
        </div>
      </div>
    );
  };

  const AdminDashboard = () => {
    const sortedProjects = sortProjectsByDeadline(projects);
    return (
      <>
        <TopHeader title="Tableau de bord Admin" subtitle="Gérez vos projets multimédia et vos clients." />

        <div className="dashboard-grid">
          <div className="glass-card stat-card">
            <div className="stat-icon blue"><FolderKanban /></div>
            <div>
              <h3>{projects.length}</h3>
              <p className="text-muted">Projets totaux</p>
            </div>
          </div>
          <div className="glass-card stat-card">
            <div className="stat-icon mint"><Users /></div>
            <div>
              <h3>{clients.length}</h3>
              <p className="text-muted">Clients actifs</p>
            </div>
          </div>
          <div className="glass-card stat-card">
            <div className="stat-icon pink"><Link /></div>
            <div>
              <h3>{clients.reduce((acc, c) => acc + (c.connexions || 0), 0)}</h3>
              <p className="text-muted">Connexions totales</p>
            </div>
          </div>
        </div>

        <div className="glass-card mb-4">
          <h2 className="mb-4">Projets (priorité par deadline)</h2>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Projet</th>
                  <th>Client</th>
                  <th>Deadline</th>
                  <th>Progression</th>
                  <th>Statut</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {sortedProjects.map(p => (
                  <tr key={p.id} style={p.date_limite && new Date(p.date_limite) < new Date() && p.statut !== 'Terminé' ? { background: 'rgba(255,0,0,0.05)' } : {}}>
                    <td><strong>{p.titre}</strong></td>
                    <td>{p.client_name || clients.find(c => c.id === p.client_id)?.nom}</td>
                    <td>
                      {p.date_limite ? (
                        <span style={{ color: new Date(p.date_limite) < new Date() ? '#ef4444' : 'var(--text-main)', fontWeight: new Date(p.date_limite) < new Date() ? 'bold' : 'normal' }}>
                          {new Date(p.date_limite).toLocaleDateString('fr-FR')}
                          {new Date(p.date_limite) < new Date() && p.statut !== 'Terminé' && <span style={{ color: '#ef4444', marginLeft: '0.3rem' }}>⚠️</span>}
                        </span>
                      ) : <span className="text-muted">—</span>}
                    </td>
                    <td>
                      <div className="flex-between">
                        <span style={{ fontSize: '0.8rem' }}>{p.progression}%</span>
                      </div>
                      <div className="progress-bar-bg">
                        <div className="progress-bar-fill" style={{ width: `${p.progression}%` }}></div>
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${p.progression > 50 ? 'progress' : 'pending'}`}>{p.statut}</span>
                    </td>
                    <td>
                      <button className="btn btn-danger" style={{ padding: '0.4rem 0.8rem' }} onClick={() => handleDeleteProject(p.id)}>
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </>
    );
  };

  const AdminClients = () => (
    <>
      <TopHeader title="Gestion des Clients" subtitle="Visualisez les connexions et administrez les accès." />
      <div className="glass-card">
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Nom</th>
                <th>Email</th>
                <th>Fréquence de Connexion</th>
                <th>Dernière Connexion</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {clients.map(c => (
                <tr key={c.id}>
                  <td><strong>{c.nom}</strong></td>
                  <td>{c.email}</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Link size={14} style={{ color: 'var(--text-muted)' }} />
                      {c.connexions} fois
                    </div>
                  </td>
                  <td>{c.derniere_connexion}</td>
                  <td>
                    <button className="btn btn-danger" style={{ padding: '0.4rem 0.8rem' }} onClick={() => handleDeleteClient(c.id)}>
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );

  const ClientDashboard = () => {
    const clientProjects = projects.filter(p => p.client_id === profile.id || p.client_id === 2);
    const inProgress = clientProjects.filter(p => p.statut === 'En cours').length;
    const pending = clientProjects.filter(p => p.statut === 'En attente').length;
    const completed = clientProjects.filter(p => p.statut === 'Terminé').length;

    // Trier par deadline (priorité aux plus urgentes)
    const recentProjects = sortProjectsByDeadline(clientProjects).slice(0, 3);

    return (
      <>
        <TopHeader title={`Bienvenue, ${profile.nom.split(' ')[0]} !`} subtitle="Suivez l'avancement de vos productions multimédia à distance." />
        
        <div className="dashboard-grid mb-4">
          <div className="glass-card stat-card" style={{ background: 'linear-gradient(135deg, rgba(238, 242, 255, 0.8), rgba(224, 231, 255, 0.5))' }}>
            <div className="stat-icon blue"><FolderKanban /></div>
            <div>
              <h3>{clientProjects.length}</h3>
              <p className="text-muted">Projets Totaux</p>
            </div>
          </div>
          <div className="glass-card stat-card" style={{ background: 'linear-gradient(135deg, rgba(236, 253, 245, 0.8), rgba(209, 250, 229, 0.5))' }}>
            <div className="stat-icon mint"><CheckCircle /></div>
            <div>
              <h3>{completed}</h3>
              <p className="text-muted">Terminés</p>
            </div>
          </div>
          <div className="glass-card stat-card" style={{ background: 'linear-gradient(135deg, rgba(255, 241, 242, 0.8), rgba(255, 228, 230, 0.5))' }}>
            <div className="stat-icon pink"><Clock /></div>
            <div>
              <h3>{inProgress}</h3>
              <p className="text-muted">En cours</p>
            </div>
          </div>
        </div>

        <div className="glass-card mb-4" style={{ position: 'relative', overflow: 'hidden' }}>
           <div style={{ position: 'absolute', top: '-50px', right: '-50px', width: '150px', height: '150px', background: 'var(--primary-pastel)', borderRadius: '50%', filter: 'blur(40px)', zIndex: 0, opacity: 0.5 }}></div>
           <div style={{ position: 'relative', zIndex: 1 }}>
             <h2 className="mb-4">Vos Projets Récents</h2>
             {recentProjects.length > 0 ? (
               <div className="flex-column gap-2">
                  {recentProjects.map(p => (
                    <div key={p.id} className="flex-between" style={{ padding: '1rem', background: 'rgba(255,255,255,0.4)', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.6)' }}>
                      <div>
                        <strong style={{ display: 'block', marginBottom: '0.2rem' }}>{p.titre}</strong>
                        <span className={`badge ${p.statut === 'Terminé' ? 'progress' : (p.statut === 'En cours' ? 'progress' : 'pending')}`} style={{ fontSize: '0.7rem' }}>{p.statut}</span>
                        {p.date_limite && (
                          <div style={{ fontSize: '0.75rem', marginTop: '0.3rem', color: new Date(p.date_limite) < new Date() ? '#ef4444' : 'var(--text-muted)' }}>
                            {new Date(p.date_limite).toLocaleDateString('fr-FR')}
                            {new Date(p.date_limite) < new Date() && <span style={{ color: '#ef4444' }}> ⚠️</span>}
                          </div>
                        )}
                      </div>
                      <div style={{ width: '40%', minWidth: '100px' }}>
                        <div className="flex-between mb-2">
                          <span style={{ fontSize: '0.8rem' }}>Avancement</span>
                          <strong style={{ fontSize: '0.8rem' }}>{p.progression}%</strong>
                        </div>
                        <div className="progress-bar-bg" style={{ height: '8px' }}>
                          <div className="progress-bar-fill" style={{ width: `${p.progression}%` }}></div>
                        </div>
                      </div>
                    </div>
                  ))}
               </div>
             ) : (
               <p className="text-muted">Vous n'avez pas encore de projets.</p>
             )}
             <button className="btn btn-primary mt-4" onClick={() => setCurrentView('projects')} style={{ width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                Accéder à tous mes projets <FolderKanban size={18} style={{ marginLeft: '0.5rem' }} />
             </button>
           </div>
        </div>
      </>
    );
  };

  const ProjectsView = ({ isAdmin }) => (
    <>
      <TopHeader
        title={isAdmin ? 'Administration des Projets' : 'Mes Projets Multimédia'}
        subtitle="Consultez l'avancement, échangez des documents et commentaires."
      />

      {!isAdmin && (
        <div className="glass-card mb-4">
          <h3 className="mb-4">Proposer un nouveau projet</h3>
          <form style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end' }} onSubmit={handleAddProject}>
            <div className="form-group" style={{ margin: 0, flex: 1 }}>
              <label>Titre du projet</label>
              <input type="text" name="titre" className="form-control" required placeholder="Ex: Vidéo Institutionnelle..." />
            </div>
            <button type="submit" className="btn btn-primary"><Plus size={18} /> Créer</button>
          </form>
        </div>
      )}

      <div className="flex-column gap-2">
        {sortProjectsByDeadline(isAdmin ? projects : projects.filter(p => p.client_id === profile.id || p.client_id === 2)).map(p => (
          <div key={p.id} className="glass-card mb-4" style={{ display: 'flex', gap: '2rem' }}>
            <div style={{ flex: 1 }}>
              <div className="flex-between mb-4">
                <h2>{p.titre}</h2>
                <span className="badge progress">{p.statut}</span>
              </div>
              <div className="mb-4">
                <div className="flex-between mb-2">
                  <span>Avancement</span>
                  <strong>{p.progression}%</strong>
                </div>
                {isAdmin ? (
                  <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    <input
                      type="range"
                      min="0" max="100"
                      value={p.progression}
                      onChange={(e) => handleUpdateProgress(p.id, e.target.value)}
                      onMouseUp={(e) => handleProgressChangeComplete(p.id, e.target.value)}
                      onTouchEnd={(e) => handleProgressChangeComplete(p.id, e.target.value)}
                      style={{ flex: 1, accentColor: 'var(--primary-hover)' }}
                    />
                    <select
                      value={p.statut}
                      onChange={(e) => handleUpdateStatus(p.id, e.target.value)}
                      className="form-control"
                      style={{ width: 'auto', padding: '0.4rem' }}
                    >
                      <option value="En attente">En attente</option>
                      <option value="En cours">En cours</option>
                      <option value="Terminé">Terminé</option>
                    </select>
                  </div>
                ) : (
                  <div className="progress-bar-bg" style={{ height: '12px' }}>
                    <div className="progress-bar-fill" style={{ width: `${p.progression}%` }}></div>
                  </div>
                )}
              </div>

              {isAdmin && (
                <div className="mb-4">
                  <h4 style={{ marginBottom: '0.5rem' }}>📅 Date limite</h4>
                  <input
                    type="date"
                    defaultValue={p.date_limite || ''}
                    onChange={(e) => setDeadline(p.id, e.target.value)}
                    className="form-control"
                    style={{ maxWidth: '200px' }}
                  />
                </div>
              )}

              {p.date_limite && (
                <div className="mb-4" style={{ padding: '0.5rem 1rem', background: new Date(p.date_limite) < new Date() ? 'rgba(255,0,0,0.1)' : 'rgba(76,175,80,0.1)', borderRadius: '8px' }}>
                  <strong>Date limite:</strong> {new Date(p.date_limite).toLocaleDateString('fr-FR')} 
                  {new Date(p.date_limite) < new Date() && <span style={{ color: 'red' }}> ⚠️ Dépassée</span>}
                </div>
              )}

              <div className="mb-4">
                <h4 style={{ marginBottom: '0.5rem' }}><ClipboardList size={16} style={{ display: 'inline', marginRight: '0.5rem' }} /> Tâches ({p.tasks ? p.tasks.filter(t => t.completed).length : 0}/{p.tasks ? p.tasks.length : 0})</h4>
                <div style={{ background: 'var(--bg-color-secondary)', padding: '0.8rem', borderRadius: '8px', margin: '0.5rem 0' }}>
                  {(!p.tasks || p.tasks.length === 0) ? (
                    <p className="text-muted" style={{ fontSize: '0.9rem' }}>Aucune tâche.</p>
                  ) : (
                    p.tasks.map(t => (
                      <div key={t.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.3rem 0', borderBottom: '1px solid rgba(0,0,0,0.05)' }}>
                        <span
                          onClick={() => handleToggleTask(t.id, p.id, t.completed)}
                          style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', color: t.completed ? 'var(--secondary-pastel)' : 'var(--text-muted)', flexShrink: 0 }}
                        >
                          {t.completed ? <CheckSquare size={18} /> : <Square size={18} />}
                        </span>
                        <span style={{
                          flex: 1,
                          fontSize: '0.9rem',
                          textDecoration: t.completed ? 'line-through' : 'none',
                          color: t.completed ? 'var(--text-muted)' : 'var(--text-main)'
                        }}>{t.titre}</span>
                        <span
                          onClick={() => handleDeleteTask(t.id, p.id)}
                          style={{ cursor: 'pointer', color: 'var(--danger-pastel)', flexShrink: 0, opacity: 0.6, fontSize: '0.9rem' }}
                        >
                          <X size={14} />
                        </span>
                      </div>
                    ))
                  )}
                  <form style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }} onSubmit={(e) => handleAddTask(p.id, e)}>
                    <input type="text" name="task" className="form-control" placeholder="Nouvelle tâche..." style={{ padding: '0.4rem', fontSize: '0.9rem', background: 'white' }} />
                    <button type="submit" className="btn btn-primary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}><Plus size={14} /> Ajouter</button>
                  </form>
                </div>
              </div>

              <div className="mb-4">
                <h4 style={{ marginBottom: '0.5rem' }}>👥 Collaborateurs ({collaborators[p.id]?.length || 0})</h4>
                <div style={{ fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                  {collaborators[p.id] && collaborators[p.id].length > 0 ? (
                    <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                      {collaborators[p.id].map(c => (
                        <li key={c.id} style={{ padding: '0.3rem 0' }}>• {c.nom} <small className="text-muted">({c.role})</small></li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-muted">Aucun collaborateur assigné</p>
                  )}
                </div>
                {isAdmin && (
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                    <select
                      onChange={(e) => {
                        if (e.target.value) {
                          addCollaborator(p.id, parseInt(e.target.value), 'editor');
                          e.target.value = '';
                        }
                      }}
                      className="form-control"
                      style={{ fontSize: '0.9rem' }}
                    >
                      <option value="">+ Ajouter un collaborateur</option>
                      {clients.map(c => (
                        <option key={c.id} value={c.id}>{c.nom}</option>
                      ))}
                    </select>
                    <button
                      className="btn btn-secondary"
                      onClick={() => loadCollaborators(p.id)}
                      style={{ padding: '0.4rem 0.8rem', fontSize: '0.9rem' }}
                    >
                      Actualiser
                    </button>
                  </div>
                )}
              </div>

              <div className="comments-section mt-4">
                <h4><MessageSquare size={16} style={{ display: 'inline', marginRight: '0.5rem' }} /> Commentaires</h4>
                <div style={{ background: 'var(--bg-color-secondary)', padding: '1rem', borderRadius: '8px', margin: '1rem 0', maxHeight: '150px', overflowY: 'auto' }}>
                  {p.comments.length === 0 ? <p className="text-muted" style={{ fontSize: '0.9rem' }}>Aucun commentaire.</p> :
                    p.comments.map(c => (
                      <div key={c.id} style={{ marginBottom: '0.5rem', fontSize: '0.9rem' }}>
                        <strong style={{ color: c.sender === 'admin' ? 'var(--primary-hover)' : 'var(--secondary-pastel)', textTransform: 'capitalize' }}>{c.sender} :</strong> {c.text}
                      </div>
                    ))
                  }
                </div>
                <form style={{ display: 'flex', gap: '0.5rem' }} onSubmit={(e) => handleAddComment(p.id, e)}>
                  <input type="text" name="comment" className="form-control" placeholder="Ajouter une remarque..." style={{ padding: '0.5rem' }} />
                  <button type="submit" className="btn btn-secondary" style={{ padding: '0.5rem 1rem' }}><Send size={16} /></button>
                </form>
              </div>
            </div>

            <div style={{ flex: 1, borderLeft: '1px solid var(--border-color)', paddingLeft: '2rem' }}>
              <h4><FileText size={16} style={{ display: 'inline', marginRight: '0.5rem' }} /> Documents relatifs</h4>
              <ul style={{ listStyle: 'none', margin: '1rem 0', padding: 0 }}>
                {p.documents.length === 0 ? <p className="text-muted" style={{ fontSize: '0.9rem' }}>Aucun document.</p> :
                  p.documents.map(d => (
                    <li key={d.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid var(--border-color)', fontSize: '0.9rem' }}>
                      <span>
                        {d.path ? (
                          <a href={`${API_URL}/uploads/${d.path}`} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--primary-hover)', textDecoration: 'none', fontWeight: 'bold' }}>
                            {d.name}
                          </a>
                        ) : (
                          d.name
                        )}
                      </span>
                      <span className="text-muted" style={{ textTransform: 'capitalize' }}>{d.sender} - {d.date}</span>
                    </li>
                  ))
                }
              </ul>
              {isAdmin && (
                <form style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }} onSubmit={(e) => handleAddDocument(p.id, e)}>
                  <input type="file" name="document" className="form-control" required style={{ padding: '0.4rem', border: '1px dashed var(--primary-pastel)', cursor: 'pointer', background: 'transparent' }} />
                  <button type="submit" className="btn btn-primary" style={{ padding: '0.5rem 1rem', whiteSpace: 'nowrap' }}><Plus size={16} /> Envoyer</button>
                </form>
              )}
            </div>
          </div>
        ))}
      </div>
    </>
  );

  const ProfileView = () => {
    const handleSave = (e) => {
      e.preventDefault();
      alert('Vos modifications ont été enregistrées avec succès ! (Simulation)');
    };

    const handlePhotoUpload = (e) => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onloadend = () => {
          setProfile({ ...profile, avatarUrl: reader.result });
        };
        reader.readAsDataURL(file);
      }
    };

    return (
      <>
        <TopHeader title="Mon Profil" subtitle="Mettez à jour vos informations personnelles." />

        <div className="glass-card" style={{ maxWidth: '600px', margin: '0 auto' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
            <div className="avatar" style={{
              width: '120px', height: '120px', fontSize: '3rem', flexShrink: 0,
              backgroundColor: profile.avatarUrl ? 'transparent' : 'var(--accent-pastel)',
              overflow: 'hidden'
            }}>
              {profile.avatarUrl ? (
                <img src={profile.avatarUrl} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                profile.nom.charAt(0).toUpperCase()
              )}
            </div>
            <div style={{ textAlign: 'center' }}>
              <h3 style={{ marginBottom: '0.5rem' }}>{profile.nom}</h3>
              <label className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.9rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center' }}>
                <input type="file" accept="image/*" onClick={(e) => e.target.value = null} onChange={handlePhotoUpload} style={{ display: 'none' }} />
                <User size={16} style={{ marginRight: '0.5rem' }} /> Changer la photo
              </label>
            </div>
          </div>
          <form onSubmit={handleSave} className="flex-column gap-2">
            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label>Nom complet</label>
              <input type="text" className="form-control" value={profile.nom} onChange={e => setProfile({ ...profile, nom: e.target.value })} required />
            </div>
            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label>Adresse Email</label>
              <input type="email" className="form-control" value={profile.email} onChange={e => setProfile({ ...profile, email: e.target.value })} required />
            </div>
            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <label>Nouveau mot de passe</label>
              <input type="password" className="form-control" placeholder="Laissez vide pour conserver le mot de passe actuel" />
            </div>
            <button type="submit" className="btn btn-primary mt-4" style={{ width: '100%' }}>
              Sauvegarder le profil
            </button>
          </form>
        </div>
      </>
    );
  };

  const Layout = ({ isAdmin, children }) => (
    <div className="app-container">
      <aside className="sidebar">
        <div className="sidebar-logo" style={{ justifyContent: 'center', marginBottom: '3rem' }}>
          <img src={devTrackLogo} alt="DEVTrack Logo" style={{ width: '100%', maxHeight: '120px', objectFit: 'contain', padding: '0 1rem' }} />
        </div>

        <ul className="nav-links">
          {isAdmin ? (
            <>
              <li className={`nav-item ${currentView === 'dashboard' ? 'active' : ''}`} onClick={() => setCurrentView('dashboard')}>
                <LayoutDashboard size={20} /> Tableau de bord
              </li>
              <li className={`nav-item ${currentView === 'projects' ? 'active' : ''}`} onClick={() => setCurrentView('projects')}>
                <FolderKanban size={20} /> Tous les Projets
              </li>
              <li className={`nav-item ${currentView === 'clients' ? 'active' : ''}`} onClick={() => setCurrentView('clients')}>
                <Users size={20} /> Gestion Clients
              </li>
            </>
          ) : (
            <>
              <li className={`nav-item ${currentView === 'dashboard' ? 'active' : ''}`} onClick={() => setCurrentView('dashboard')}>
                <LayoutDashboard size={20} /> Accueil
              </li>
              <li className={`nav-item ${currentView === 'projects' ? 'active' : ''}`} onClick={() => setCurrentView('projects')}>
                <FolderKanban size={20} /> Mes Projets
              </li>
            </>
          )}
        </ul>

        <div style={{ marginTop: 'auto' }}>
          <li className={`nav-item ${currentView === 'profile' ? 'active' : ''}`} onClick={() => setCurrentView('profile')} style={{ marginBottom: '0.5rem' }}>
            <User size={20} /> Mon Profil
          </li>
          <li className="nav-item" onClick={logout} style={{ color: 'var(--danger-pastel)', cursor: 'pointer', fontWeight: 'bold' }}>
            <LogOut size={20} /> Déconnexion
          </li>
        </div>
      </aside>
      <main className="main-content">
        {children}
      </main>
    </div>
  );

  // --- Main Render ---
  if (!currentUser) return <LoginScreen />;

  return (
    <Layout isAdmin={currentUser === 'admin'}>
      {currentView === 'dashboard' && currentUser === 'admin' && <AdminDashboard />}
      {currentView === 'clients' && currentUser === 'admin' && <AdminClients />}

      {currentView === 'dashboard' && currentUser === 'client' && <ClientDashboard />}

      {currentView === 'projects' && <ProjectsView isAdmin={currentUser === 'admin'} />}
      {currentView === 'profile' && <ProfileView />}
    </Layout>
  );
}
