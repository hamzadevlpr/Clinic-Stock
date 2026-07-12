import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { X, Trash2 } from 'lucide-react';
import { medicineSchema } from '../validation/schema';
import TextFeild from './ui/TextFeild';

// FormField helper ONLY for select field wrapper
function FormField({ label, error, children }) {
  return (
    <div className="form-group">
      <label>{label}</label>
      {children}
      {error && <span className="error-message">{error.message}</span>}
    </div>
  );
}

export default function MedicineForm({ isOpen, onClose, onSubmit, onDelete, initialData }) {
  const isEdit = !!initialData;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting }
  } = useForm({
    resolver: yupResolver(medicineSchema),
    defaultValues: {
      name: '',
      category: '',
      unit: 'tablet',
      current_quantity: 0,
      threshold_level: 5,
    }
  });

  // Reset form when initialData or openness changes
  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        reset({
          name: initialData.name || '',
          category: initialData.category || '',
          unit: initialData.unit || 'tablet',
          current_quantity: initialData.current_quantity ?? 0,
          threshold_level: initialData.threshold_level ?? 5,
        });
      } else {
        reset({
          name: '',
          category: '',
          unit: 'tablet',
          current_quantity: '',
          threshold_level: 5,
        });
      }
    }
  }, [isOpen, initialData, reset]);

  if (!isOpen) return null;

  const handleFormSubmit = (data) => {
    onSubmit({
      ...data,
      category: data.category || 'General',
      current_quantity: Number(data.current_quantity) || 0,
      threshold_level: Number(data.threshold_level) || 0
    });
  };

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <div className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <h3>{isEdit ? 'Edit Medicine' : 'New Medicine'}</h3>
          <button
            type="button"
            className="btn-icon"
            onClick={onClose}
            style={{ width: 32, height: 32, borderRadius: '50%' }}
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit(handleFormSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          
          <TextFeild
            label="Medicine Name *"
            placeholder="e.g. Paracetamol 500mg"
            error={errors.name}
            disabled={isSubmitting}
            {...register('name')}
          />

          <div className="form-row">
            <TextFeild
              label="Category"
              placeholder="e.g. Antibiotic"
              error={errors.category}
              disabled={isSubmitting}
              {...register('category')}
            />

            <FormField label="Unit Type *" error={errors.unit}>
              <select
                className={`form-select ${errors.unit ? 'error' : ''}`}
                disabled={isSubmitting}
                {...register('unit')}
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
            </FormField>
          </div>

          <div className="form-row">
            <TextFeild
              label={isEdit ? 'Current Stock' : 'Starting Stock'}
              type="number"
              min="0"
              placeholder="0"
              error={errors.current_quantity}
              disabled={isSubmitting}
              {...register('current_quantity')}
            />

            <TextFeild
              label="Alert Threshold"
              type="number"
              min="0"
              placeholder="5"
              error={errors.threshold_level}
              disabled={isSubmitting}
              {...register('threshold_level')}
            />
          </div>

          <div className="drawer-actions">
            <div className="drawer-buttons-row" style={{ display: 'flex', justifyContent: 'center' }}>
              <button 
                type="submit" 
                className="btn-primary" 
                style={{ whiteSpace: 'nowrap' }}
                disabled={isSubmitting}
              >
                {isEdit ? 'Save Changes' : 'Create Medicine'}
              </button>
            </div>

            {isEdit && onDelete && (
              <button
                type="button"
                className="btn-danger-action"
                onClick={onDelete}
                disabled={isSubmitting}
              >
                <Trash2 size={16} /> Delete Medicine
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
