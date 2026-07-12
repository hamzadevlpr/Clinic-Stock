import { useState, useEffect } from 'react';
import { X, Trash2 } from 'lucide-react';

export default function EditMedicineDrawer({ isOpen, medicine, onClose, onUpdate, onDelete }) {
  const [fields, setFields] = useState({
    name: '',
    category: '',
    unit: 'tablet',
    current_quantity: '',
    threshold_level: '5'
  });

  // Populate form fields when medicine changes
  useEffect(() => {
    if (medicine) {
      setFields({
        name: medicine.name || '',
        category: medicine.category || 'General',
        unit: medicine.unit || 'tablet',
        current_quantity: medicine.current_quantity !== undefined ? medicine.current_quantity.toString() : '0',
        threshold_level: medicine.threshold_level !== undefined ? medicine.threshold_level.toString() : '5'
      });
    }
  }, [medicine]);

  if (!isOpen || !medicine) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!fields.name || !fields.unit) return;

    onUpdate({
      id: medicine.id,
      name: fields.name,
      category: fields.category || 'General',
      unit: fields.unit,
      current_quantity: Number(fields.current_quantity) || 0,
      threshold_level: Number(fields.threshold_level) || 0
    });
  };

  const handleDelete = () => {
    if (window.confirm(`Are you sure you want to delete ${medicine.name}?`)) {
      onDelete(medicine.id);
    }
  };

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <div className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <h3>Edit Medicine</h3>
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
              value={fields.name}
              onChange={(e) => setFields({ ...fields, name: e.target.value })}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Category</label>
              <input
                type="text"
                placeholder="e.g. Antibiotic"
                className="form-input"
                value={fields.category}
                onChange={(e) => setFields({ ...fields, category: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Unit Type *</label>
              <select
                className="form-select"
                value={fields.unit}
                onChange={(e) => setFields({ ...fields, unit: e.target.value })}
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
              <label>Current Stock</label>
              <input
                type="number"
                min="0"
                placeholder="0"
                className="form-input"
                value={fields.current_quantity}
                onChange={(e) => setFields({ ...fields, current_quantity: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Alert Threshold</label>
              <input
                type="number"
                min="0"
                placeholder="5"
                className="form-input"
                value={fields.threshold_level}
                onChange={(e) => setFields({ ...fields, threshold_level: e.target.value })}
              />
            </div>
          </div>

          <div className="drawer-actions">
            <div className="drawer-buttons-row">
              <button type="submit" className="btn-primary" style={{ whiteSpace: 'nowrap' }}>
                Save Changes
              </button>
            </div>

            <button
              type="button"
              className="btn-danger-action"
              onClick={handleDelete}
            >
              <Trash2 size={16} /> Delete Medicine
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
