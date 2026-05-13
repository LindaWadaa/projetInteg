import http from 'node:http';
import url from 'node:url';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 8000;
const UPLOADS_DIR = path.join(__dirname, 'uploads');

// Mock database
const mockDB = {
  utilisateurs: [
    {
      id: 1,
      nom: 'Administrateur',
      email: 'admin@admin.com',
      mot_de_passe: 'admin',
      role: 'admin',
      connexions: 0,
      derniere_connexion: new Date().toISOString(),
    },
    {
      id: 2,
      nom: 'Alice Dupont',
      email: 'alice@example.com',
      mot_de_passe: 'client',
      role: 'client',
      connexions: 0,
      derniere_connexion: new Date().toISOString(),
    },
  ],
  projets: [
    {
      id: 1,
      titre: 'Site Web Vitrine',
      client_id: 2,
      statut: 'En cours',
      progression: 45,
      date_creation: '2024-01-15',
      client_name: 'Alice Dupont',
      comments: [],
      documents: [],
      tasks: [],
      images: [],
      date_limite: null,
    },
    {
      id: 2,
      titre: 'App Mobile iOS',
      client_id: 2,
      statut: 'En attente',
      progression: 10,
      date_creation: '2024-02-20',
      client_name: 'Alice Dupont',
      comments: [],
      documents: [],
      tasks: [],
      images: [],
      date_limite: null,
    },
  ],
  commentaires: [],
  documents: [],
  _notifications: [],
};

let nextProjectId = 3;
let nextCommentId = 1;
let nextDocId = 1;
let nextTaskId = 1;
let nextNotifId = 1;
let nextImageId = 1;

// Ensure uploads directory exists
await fs.mkdir(UPLOADS_DIR, { recursive: true }).catch(() => {});

function sendJSON(res, data, statusCode = 200) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(data));
}

function handlePreflight(res) {
  res.writeHead(200, {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end();
}

async function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk.toString();
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

async function handleRequest(req, res) {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;
  const query = parsedUrl.query;

  // CORS preflight
  if (req.method === 'OPTIONS') {
    return handlePreflight(res);
  }

  try {
    // login.php
    if (pathname === '/login.php' && req.method === 'POST') {
      const body = await parseBody(req);
      const user = mockDB.utilisateurs.find((u) => u.email === body.email);

      if (user && user.mot_de_passe === body.password) {
        user.connexions++;
        user.derniere_connexion = new Date().toISOString();
        return sendJSON(res, {
          success: true,
          id: user.id,
          role: user.role,
          nom: user.nom,
          email: user.email,
        });
      } else {
        return sendJSON(res, {
          success: false,
          message: 'Identifiants invalides.',
        });
      }
    }

    // get_projects.php
    if (pathname === '/get_projects.php' && req.method === 'GET') {
      const email = query.email || '';
      const user = mockDB.utilisateurs.find((u) => u.email === email);

      if (!user) {
        return sendJSON(res, []);
      }

      let projects = mockDB.projets.map(p => ({
        ...p,
        images: p.images || []
      }));
      if (user.role !== 'admin') {
        projects = projects.filter((p) => p.client_id === user.id);
      }

      return sendJSON(res, projects);
    }

    // get_clients.php
    if (pathname === '/get_clients.php' && req.method === 'GET') {
      return sendJSON(res, mockDB.utilisateurs.filter((u) => u.role === 'client'));
    }

    // create_project.php
    if (pathname === '/create_project.php' && req.method === 'POST') {
      const body = await parseBody(req);
      const newProject = {
        id: nextProjectId++,
        titre: body.titre,
        client_id: body.client_id,
        statut: 'En attente',
        progression: 0,
        date_creation: new Date().toISOString().split('T')[0],
        client_name: mockDB.utilisateurs.find((u) => u.id === body.client_id)?.nom || '',
        comments: [],
        documents: [],
      };
      mockDB.projets.push(newProject);
      return sendJSON(res, {
        success: true,
        project: newProject,
      });
    }

    // update_project.php
    if (pathname === '/update_project.php' && req.method === 'POST') {
      const body = await parseBody(req);
      const project = mockDB.projets.find((p) => p.id === body.id);

      if (project) {
        if (body.progression !== undefined) project.progression = body.progression;
        if (body.statut !== undefined) project.statut = body.statut;
        return sendJSON(res, { success: true });
      }
      return sendJSON(res, { success: false, message: 'Projet non trouvé' }, 404);
    }

    // add_comment.php
    if (pathname === '/add_comment.php' && req.method === 'POST') {
      const body = await parseBody(req);
      const project = mockDB.projets.find((p) => p.id === body.projet_id);

      if (project) {
        const comment = {
          id: nextCommentId++,
          texte: body.texte,
          text: body.texte,
          sender: body.envoye_par,
          envoye_par: body.envoye_par,
          date: new Date().toISOString().split('T')[0],
        };
        project.comments.push(comment);
        return sendJSON(res, {
          success: true,
          comment,
        });
      }
      return sendJSON(res, { success: false, message: 'Projet non trouvé' }, 404);
    }

    // get_tasks.php
    if (pathname === '/get_tasks.php' && req.method === 'GET') {
      const projet_id = parseInt(query.projet_id, 10);
      const tasks = (mockDB.projets.find(p => p.id === projet_id)?.tasks || [])
        .map(t => ({ ...t, completed: Boolean(t.completed) }));
      return sendJSON(res, tasks);
    }

    // create_task.php
    if (pathname === '/create_task.php' && req.method === 'POST') {
      const body = await parseBody(req);
      const task = { id: nextTaskId++, projet_id: body.projet_id, titre: body.titre, completed: false };
      const project = mockDB.projets.find(p => p.id === body.projet_id);
      if (project) {
        if (!project.tasks) project.tasks = [];
        project.tasks.push(task);
      }
      return sendJSON(res, { success: true, task });
    }

    // update_task.php
    if (pathname === '/update_task.php' && req.method === 'POST') {
      const body = await parseBody(req);
      for (const p of mockDB.projets) {
        if (p.tasks) {
          const t = p.tasks.find(t => t.id === body.id);
          if (t) {
            if (body.titre !== undefined) t.titre = body.titre;
            if (body.completed !== undefined) t.completed = body.completed;
            return sendJSON(res, { success: true });
          }
        }
      }
      return sendJSON(res, { success: false }, 404);
    }

    // delete_task.php
    if (pathname === '/delete_task.php' && req.method === 'POST') {
      const body = await parseBody(req);
      for (const p of mockDB.projets) {
        if (p.tasks) {
          const idx = p.tasks.findIndex(t => t.id === body.id);
          if (idx !== -1) { p.tasks.splice(idx, 1); return sendJSON(res, { success: true }); }
        }
      }
      return sendJSON(res, { success: false }, 404);
    }

    // get_notifications.php
    if (pathname === '/get_notifications.php' && req.method === 'GET') {
      const email = query.email || '';
      const user = mockDB.utilisateurs.find(u => u.email === email);
      if (!user) return sendJSON(res, []);
      const all = (mockDB._notifications || []).filter(n => n.utilisateur_id === user.id);
      return sendJSON(res, all.sort((a, b) => new Date(b.date_creation) - new Date(a.date_creation)).slice(0, 50));
    }

    // mark_notification_read.php
    if (pathname === '/mark_notification_read.php' && req.method === 'POST') {
      const body = await parseBody(req);
      if (!mockDB._notifications) mockDB._notifications = [];
      if (body.id) {
        const n = mockDB._notifications.find(n => n.id === body.id);
        if (n) n.lu = true;
        return sendJSON(res, { success: true });
      }
      if (body.all && body.utilisateur_id) {
        mockDB._notifications.filter(n => n.utilisateur_id === body.utilisateur_id).forEach(n => n.lu = true);
        return sendJSON(res, { success: true });
      }
      return sendJSON(res, { success: false }, 400);
    }

    // add_project_image.php
    if (pathname === '/add_project_image.php' && req.method === 'POST') {
      const projectId = parseInt(query.projet_id || '1', 10);
      const project = mockDB.projets.find(p => p.id === projectId);
      if (!project) return sendJSON(res, { success: false, message: 'Projet non trouvé' }, 404);
      if (!project.images) project.images = [];
      const img = {
        id: nextImageId++,
        filename: 'photo-' + nextImageId + '.jpg',
        filepath: 'photo-' + nextImageId + '.jpg',
        uploaded_by: 'admin',
        date_upload: new Date().toISOString().split('T')[0],
      };
      project.images.push(img);
      return sendJSON(res, { success: true, image: { ...img, filepath: '', filename: img.filename, uploaded_by: 'admin', date_upload: img.date_upload } });
    }

    // delete_project_image.php
    if (pathname === '/delete_project_image.php' && req.method === 'POST') {
      const body = await parseBody(req);
      for (const p of mockDB.projets) {
        if (p.images) {
          const idx = p.images.findIndex(i => i.id === body.id);
          if (idx !== -1) { p.images.splice(idx, 1); return sendJSON(res, { success: true }); }
        }
      }
      return sendJSON(res, { success: false }, 404);
    }

    // add_document.php (simplified - just mock the response)
    if (pathname === '/add_document.php' && req.method === 'POST') {
      const doc = {
        id: nextDocId++,
        name: 'mock-document.pdf',
        path: 'mock-document.pdf',
        sender: 'admin',
        date: new Date().toISOString().split('T')[0],
      };
      return sendJSON(res, {
        success: true,
        document: doc,
      });
    }

    // Catch-all 404
    return sendJSON(res, { error: 'Endpoint not found' }, 404);
  } catch (error) {
    console.error('Error:', error);
    return sendJSON(res, { error: error.message }, 500);
  }
}

const server = http.createServer(handleRequest);

server.listen(PORT, '127.0.0.1', () => {
  console.log(`\n✅ Mock API server running on http://127.0.0.1:${PORT}`);
  console.log('   Endpoints: /login.php, /get_projects.php, /get_clients.php, /create_project.php, etc.\n');
});

process.on('SIGINT', () => {
  console.log('\nShutting down mock API server...');
  server.close();
  process.exit(0);
});
