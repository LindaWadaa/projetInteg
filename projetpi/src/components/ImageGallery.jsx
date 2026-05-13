import { useState } from 'react';
import { Image, Plus, Trash2, AlertCircle } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

export default function ImageGallery({ project, isAdmin, onImagesChange }) {
  const images = project.images || [];

  const handleUpload = async (e) => {
    e.preventDefault();
    const file = e.target.image.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('image', file);
    formData.append('projet_id', project.id);
    formData.append('uploaded_by', isAdmin ? 'admin' : 'client');

    try {
      const res = await fetch(`${API_URL}/add_project_image.php?projet_id=${project.id}`, {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      if (data.success) {
        onImagesChange([...(project.images || []), data.image]);
        e.target.reset();
      } else {
        alert(data.message);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (imageId) => {
    try {
      const res = await fetch(`${API_URL}/delete_project_image.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: imageId })
      });
      const data = await res.json();
      if (data.success) {
        onImagesChange((project.images || []).filter(img => img.id !== imageId));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const [brokenImgs, setBrokenImgs] = useState(new Set());

  return (
    <div className="mb-4">
      <h4 style={{ marginBottom: '0.8rem' }}>
        <Image size={16} style={{ display: 'inline', marginRight: '0.5rem' }} />
        Galerie d'images ({images.length})
      </h4>
      {images.length > 0 ? (
        <div className="image-gallery">
          {images.map(img => (
            <div key={img.id} className="image-card">
              {brokenImgs.has(img.id) ? (
                <div className="image-broken">
                  <AlertCircle size={24} />
                  <span>Image indisponible</span>
                </div>
              ) : (
                <img
                  src={`${API_URL}/uploads/${img.filepath}`}
                  alt={img.filename}
                  onError={() => setBrokenImgs(prev => new Set([...prev, img.id]))}
                />
              )}
              {isAdmin && (
                <button className="image-delete-btn" onClick={() => handleDelete(img.id)} title="Supprimer">
                  <Trash2 size={14} />
                </button>
              )}
              <div className="image-info">{img.uploaded_by} - {img.date_upload}</div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-muted" style={{ fontSize: '0.9rem', marginBottom: '0.8rem' }}>Aucune image.</p>
      )}
      {isAdmin && (
        <form style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }} onSubmit={handleUpload}>
          <input type="file" name="image" accept="image/*" className="form-control" required style={{ padding: '0.4rem', fontSize: '0.85rem', border: '1px dashed var(--primary-pastel)', background: 'transparent' }} />
          <button type="submit" className="btn btn-primary" style={{ padding: '0.4rem 0.8rem', whiteSpace: 'nowrap', fontSize: '0.85rem' }}><Plus size={14} /> Ajouter</button>
        </form>
      )}
    </div>
  );
}