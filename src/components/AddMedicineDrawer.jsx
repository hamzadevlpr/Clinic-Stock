import { useState } from 'react';
import { X } from 'lucide-react';

export default function AddMedicineDrawer({ isOpen, onClose, onAdd }) {
  const [newMed, setNewMed] = useState({
    name: '',
    category: '',
    unit: 'tablet',
    current_quantity: '',
    threshold_level: '5'
  });

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!newMed.name || !newMed.unit) return;

    onAdd({
      name: newMed.name,
      category: newMed.category || 'General',
      unit: newMed.unit,
      current_quantity: Number(newMed.current_quantity) || 0,
      threshold_level: Number(newMed.threshold_level) || 0
    });

    // Reset local state
    setNewMed({
      name: '',
      category: '',
      unit: 'tablet',
      current_quantity: '',
      threshold_level: '5'
    });
  };

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <div className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <h3>New Medicine</h3>
          <button
            type="button"
            className="btn-icon"
            onClick={onClose}
            style={{ width: 32, height: 32, borderRadius: '50%' }}
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="form-group">
            <label>Medicine Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Paracetamol 500mg"
              className="form-input"
              value={newMed.name}
              onChange={(e) => setNewMed({ ...newMed, name: e.target.value })}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Category</label>
              <input
                type="text"
                placeholder="e.g. Antibiotic"
                className="form-input"
                value={newMed.category}
                onChange={(e) => setNewMed({ ...newMed, category: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Unit Type *</label>
              <select
                className="form-select"
                value={newMed.unit}
                onChange={(e) => setNewMed({ ...newMed, unit: e.target.value })}
              >
                <option value="tablet">tablet</option>
                <option value="strip">strip</option>
                <option value="bottle">bottle</option>
                <option value="box">box</option>
                <option value="vial">vial</option>
                <option value="ampoule">ampoule</option>
                <option value="piece">piece</option>
                <option value="tube">tube</option>
                <option value="patch">patch</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Starting Stock</label>
              <input
                type="number"
                min="0"
                placeholder="0"
                className="form-input"
                value={newMed.current_quantity}
                onChange={(e) => setNewMed({ ...newMed, current_quantity: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Alert Threshold</label>
              <input
                type="number"
                min="0"
                placeholder="5"
                className="form-input"
                value={newMed.threshold_level}
                onChange={(e) => setNewMed({ ...newMed, threshold_level: e.target.value })}
              />
            </div>
          </div>

          <div className="drawer-actions">
            <div className="drawer-buttons-row">
              <button type="submit" className="btn-primary" style={{ whiteSpace: 'nowrap' }}>
                Create Medicine
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
