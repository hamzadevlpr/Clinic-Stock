import { useState, useEffect } from 'react';
import {
  Plus,
  Minus,
  Search,
  Settings,
  AlertTriangle,
  Check,
  RefreshCw,
  X,
  History,
  User,
  Send,
  PlusCircle,
  AlertCircle,
  Database,
  Edit2,
  Share2
} from 'lucide-react';
import { supabase } from './supabaseClient';
import AddMedicineDrawer from './components/AddMedicineDrawer';
import EditMedicineDrawer from './components/EditMedicineDrawer';
import MedicineCardSkeleton from './components/MedicineCardSkeleton';
import Skeleton from 'react-loading-skeleton';
import 'react-loading-skeleton/dist/skeleton.css';

const INITIAL_MEDICINES = [
  { name: 'Paracetamol 500mg', category: 'Analgesic', unit: 'tablet', current_quantity: 150, threshold_level: 20 },
  { name: 'Amoxicillin Syrup', category: 'Antibiotic', unit: 'bottle', current_quantity: 3, threshold_level: 5 },
  { name: 'Ibuprofen 400mg', category: 'NSAID', unit: 'tablet', current_quantity: 80, threshold_level: 15 },
  { name: 'Cough Syrup (Dextromethorphan)', category: 'Cough & Cold', unit: 'bottle', current_quantity: 2, threshold_level: 4 },
  { name: 'Cetirizine 10mg', category: 'Antihistamine', unit: 'tablet', current_quantity: 200, threshold_level: 30 },
  { name: 'Loperamide 2mg', category: 'Antidarrheal', unit: 'tablet', current_quantity: 12, threshold_level: 10 }
];

function App() {
  // Database States
  const [medicines, setMedicines] = useState([]);
  const [logs, setLogs] = useState([]);

  // UI Control State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [activeUser, setActiveUser] = useState(() => {
    return localStorage.getItem('clinic_user_name') || 'Hamza';
  });

  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [toasts, setToasts] = useState([]);

  // CallMeBot Settings State
  const [callmebotPhone, setCallmebotPhone] = useState(() => {
    return localStorage.getItem('clinic_callmebot_phone') || '';
  });
  const [callmebotApiKey, setCallmebotApiKey] = useState(() => {
    return localStorage.getItem('clinic_callmebot_apikey') || '';
  });

  // Form States - Handled locally in AddMedicineDrawer

  // Direct Inline Adjustment State
  const [adjustingId, setAdjustingId] = useState(null);
  const [adjustVal, setAdjustVal] = useState('');
  const [selectedEditMed, setSelectedEditMed] = useState(null);

  // Fetch data on mount
  useEffect(() => {
    if (supabase) {
      fetchData();
    }
  }, []);

  // Save active user to localStorage when changed
  useEffect(() => {
    localStorage.setItem('clinic_user_name', activeUser);
  }, [activeUser]);

  // Helper: Toast Notifications
  const addToast = (message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  };

  // Main data fetch function from Supabase
  const fetchData = async (silent = false) => {
    if (!supabase) return;
    if (!silent) setIsLoading(true);
    else setIsRefreshing(true);

    try {
      // 1. Fetch medicines
      const { data: medData, error: medError } = await supabase
        .from('medicines')
        .select('*');

      if (medError) throw medError;
      setMedicines(medData || []);

      // 2. Fetch logs (join with medicines to get name and unit)
      const { data: logData, error: logError } = await supabase
        .from('stock_logs')
        .select(`
          id,
          change_type,
          quantity_changed,
          entered_by,
          created_at,
          medicine_id,
          medicines (
            name,
            unit
          )
        `)
        .order('created_at', { ascending: false })
        .limit(10);

      if (logError) throw logError;
      setLogs(logData || []);

    } catch (err) {
      console.error(err);
      addToast(err.message || 'Error loading database.', 'error');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  // Adjust stock quantity inline (+ / -)
  const handleAdjustStock = async (medicine, changeType, amount = 1) => {
    if (!supabase) return;
    const currentVal = Number(medicine.current_quantity);
    let newVal = changeType === 'add' ? currentVal + amount : currentVal - amount;
    if (newVal < 0) newVal = 0;

    const diff = Math.abs(newVal - currentVal);
    if (diff === 0) return;

    try {
      // 1. Update Medicines table
      const { error: medError } = await supabase
        .from('medicines')
        .update({
          current_quantity: newVal,
          updated_at: new Date().toISOString()
        })
        .eq('id', medicine.id);

      if (medError) throw medError;

      // 2. Insert Log entry
      const { error: logError } = await supabase
        .from('stock_logs')
        .insert({
          medicine_id: medicine.id,
          change_type: changeType,
          quantity_changed: diff,
          entered_by: activeUser || 'Hamza'
        });

      if (logError) throw logError;

      const unitStr = medicine.unit || 'unit';
      const unitPlural = diff === 1 ? unitStr : `${unitStr}s`;
      addToast(
        `${changeType === 'add' ? 'Added' : 'Subtracted'} ${diff} ${unitPlural} for ${medicine.name}.`,
        'success'
      );

      // Refresh data silently
      fetchData(true);

    } catch (err) {
      console.error(err);
      addToast(err.message || 'Failed to update stock in database.', 'error');
    }
  };

  // Direct Inline Quantity Set
  const handleDirectSetStock = async (medicine) => {
    if (!supabase) return;
    const targetVal = Number(adjustVal);
    if (isNaN(targetVal) || targetVal < 0) {
      addToast('Please enter a valid positive number.', 'error');
      return;
    }

    const currentVal = Number(medicine.current_quantity);
    if (targetVal === currentVal) {
      setAdjustingId(null);
      return;
    }

    const changeType = targetVal > currentVal ? 'add' : 'subtract';
    const diff = Math.abs(targetVal - currentVal);

    try {
      // 1. Update Medicines table
      const { error: medError } = await supabase
        .from('medicines')
        .update({
          current_quantity: targetVal,
          updated_at: new Date().toISOString()
        })
        .eq('id', medicine.id);

      if (medError) throw medError;

      // 2. Insert Log entry
      const { error: logError } = await supabase
        .from('stock_logs')
        .insert({
          medicine_id: medicine.id,
          change_type: changeType,
          quantity_changed: diff,
          entered_by: activeUser || 'Hamza'
        });

      if (logError) throw logError;

      addToast(`Updated ${medicine.name} quantity to ${targetVal} ${medicine.unit}s.`, 'success');
      setAdjustingId(null);

      // Refresh
      fetchData(true);

    } catch (err) {
      console.error(err);
      addToast(err.message || 'Failed to update stock in database.', 'error');
    }
  };

  // Create new medicine
  const handleAddMedicine = async (medicineData) => {
    if (!supabase) return;

    const { name, category, unit, current_quantity, threshold_level } = medicineData;
    const qty = Number(current_quantity) || 0;
    const thresh = Number(threshold_level) || 0;

    try {
      setIsLoading(true);

      // 1. Insert Medicine
      const { data: insertedMeds, error: medError } = await supabase
        .from('medicines')
        .insert({
          name,
          category,
          unit,
          current_quantity: qty,
          threshold_level: thresh
        })
        .select();

      if (medError) throw medError;
      const createdMed = insertedMeds[0];

      // 2. Insert log entry if starting qty is > 0
      if (qty > 0 && createdMed) {
        const { error: logError } = await supabase
          .from('stock_logs')
          .insert({
            medicine_id: createdMed.id,
            change_type: 'add',
            quantity_changed: qty,
            entered_by: activeUser || 'Hamza'
          });
        if (logError) throw logError;
      }

      addToast(`Added new medicine: ${name}.`, 'success');
      setIsAddOpen(false);
      fetchData();

    } catch (err) {
      console.error(err);
      addToast(err.message || 'Failed to add medicine to Supabase.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  // Update existing medicine
  const handleUpdateMedicine = async (updatedData) => {
    if (!supabase) return;

    const { id, name, category, unit, current_quantity, threshold_level } = updatedData;

    const originalMed = medicines.find(m => m.id === id);
    const qtyDiff = originalMed ? current_quantity - originalMed.current_quantity : 0;

    try {
      setIsLoading(true);

      // 1. Update Medicines table
      const { error: medError } = await supabase
        .from('medicines')
        .update({
          name,
          category,
          unit,
          current_quantity,
          threshold_level,
          updated_at: new Date().toISOString()
        })
        .eq('id', id);

      if (medError) throw medError;

      // 2. Insert Log entry if quantity changed
      if (qtyDiff !== 0) {
        const changeType = qtyDiff > 0 ? 'add' : 'subtract';
        const absDiff = Math.abs(qtyDiff);
        const { error: logError } = await supabase
          .from('stock_logs')
          .insert({
            medicine_id: id,
            change_type: changeType,
            quantity_changed: absDiff,
            entered_by: activeUser || 'Hamza'
          });
        if (logError) throw logError;
      }

      addToast(`Updated medicine: ${name}.`, 'success');
      setSelectedEditMed(null);
      fetchData();

    } catch (err) {
      console.error(err);
      addToast(err.message || 'Failed to update medicine.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  // Delete medicine
  const handleDeleteMedicine = async (medicineId) => {
    if (!supabase) return;

    try {
      setIsLoading(true);

      const { error } = await supabase
        .from('medicines')
        .delete()
        .eq('id', medicineId);

      if (error) throw error;

      addToast('Medicine successfully deleted.', 'success');
      setSelectedEditMed(null);
      fetchData();

    } catch (err) {
      console.error(err);
      addToast(err.message || 'Failed to delete medicine.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleShareWhatsApp = () => {
    const lowStockItems = medicines.filter(
      (med) => Number(med.current_quantity) <= Number(med.threshold_level)
    );

    if (lowStockItems.length === 0) {
      addToast('All inventory levels are sufficient! No restocking needed.', 'success');
      return;
    }

    let message = 'Low Stock:\n';
    lowStockItems.forEach((med) => {
      message += `${med.name}\n`;
    });

    const encodedText = encodeURIComponent(message);
    const whatsappUrl = `https://api.whatsapp.com/send?text=${encodedText}`;
    window.open(whatsappUrl, '_blank');
  };

  // Save CallMeBot WhatsApp Settings
  const handleSaveSetup = (e) => {
    e.preventDefault();

    if (callmebotPhone) localStorage.setItem('clinic_callmebot_phone', callmebotPhone);
    else localStorage.removeItem('clinic_callmebot_phone');

    if (callmebotApiKey) localStorage.setItem('clinic_callmebot_apikey', callmebotApiKey);
    else localStorage.removeItem('clinic_callmebot_apikey');

    setIsSettingsOpen(false);
    addToast('WhatsApp credentials saved successfully.', 'success');
  };

  const sortedMedicines = [...medicines].sort((a, b) => {
    const aLow = Number(a.current_quantity) <= Number(a.threshold_level);
    const bLow = Number(b.current_quantity) <= Number(b.threshold_level);

    if (aLow && !bLow) return -1;
    if (!aLow && bLow) return 1;

    return a.name.localeCompare(b.name);
  });

  const filteredMeds = sortedMedicines.filter((med) => {
    const matchesSearch = med.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || med.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // Categories list
  const categories = ['All', ...new Set(medicines.map(m => m.category).filter(Boolean))];

  const lowStockCount = medicines.filter(m => Number(m.current_quantity) <= Number(m.threshold_level)).length;

  return (
    <>
      {/* Toast Notifications */}
      <div className="toast-container">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.type}`}>
            {t.type === 'success' && <Check size={18} />}
            {t.type === 'error' && <AlertCircle size={18} />}
            {t.type === 'info' && <RefreshCw size={18} className="animate-spin" />}
            <span>{t.message}</span>
          </div>
        ))}
      </div>

      {/* Header */}
      <header className="app-header">
        <div className="logo-section">
          <div className="logo-icon">
            <Plus size={22} strokeWidth={3} />
          </div>
          <h1>Clinic Stock</h1>
        </div>
        <div className="header-actions">
          {supabase && (
            <button
              type="button"
              className={`btn-icon ${isRefreshing ? 'animate-spin' : ''}`}
              onClick={() => fetchData(true)}
              title="Refresh Data"
            >
              <RefreshCw size={18} />
            </button>
          )}
          <button
            type="button"
            className="btn-icon"
            onClick={() => setIsSettingsOpen(true)}
            title="Settings"
          >
            <Settings size={18} />
          </button>
        </div>
      </header>

      {/* Quick Compounder User Selector */}
      <section className="user-bar">
        <div className="user-selector">
          <User size={16} className="text-muted" />
          <span>Logged as:</span>
          <input
            type="text"
            className="user-input"
            value={activeUser}
            onChange={(e) => setActiveUser(e.target.value)}
            placeholder="Compounder Name"
          />
        </div>
      </section>

      {/* Main Content Area */}
      <main className="main-content">
        {/* Top Stats Cards */}
        <div className="stats-row">
          <div className="stat-card">
            <div className="stat-icon low">
              <AlertTriangle size={20} />
            </div>
            <div className="stat-info">
              <span className="stat-val">{isLoading ? <Skeleton width={32} height={24} /> : lowStockCount}</span>
              <span className="stat-lbl">Low Stock</span>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon total">
              <PlusCircle size={20} className="text-primary" />
            </div>
            <div className="stat-info">
              <span className="stat-val">{isLoading ? <Skeleton width={32} height={24} /> : medicines.length}</span>
              <span className="stat-lbl">Total Items</span>
            </div>
          </div>
        </div>

        {/* Search Input */}
        <div className="search-wrapper">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search medicine name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              style={{ position: 'absolute', right: 16, background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* Category Filter Pills */}
        {isLoading ? (
          <div className="category-filter-bar" style={{ margin: '4px 0' }}>
            <Skeleton width={60} height={28} borderRadius={20} />
            <Skeleton width={80} height={28} borderRadius={20} />
            <Skeleton width={75} height={28} borderRadius={20} />
            <Skeleton width={90} height={28} borderRadius={20} />
          </div>
        ) : (
          categories.length > 2 && (
            <div className="category-filter-bar">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  style={{
                    padding: '6px 14px',
                    borderRadius: '20px',
                    border: '1px solid var(--border-color)',
                    background: selectedCategory === cat ? 'var(--primary)' : 'var(--bg-card)',
                    color: selectedCategory === cat ? 'white' : 'var(--text-secondary)',
                    fontSize: '12px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    transition: 'all 0.2s'
                  }}
                >
                  {cat}
                </button>
              ))}
            </div>
          )
        )}

        {/* Action Bar */}
        <div className="action-bar-row">
          <button
            type="button"
            className="btn-primary"
            onClick={() => setIsAddOpen(true)}
          >
            <PlusCircle size={18} /> Add Medicine
          </button>

          <button
            type="button"
            className="btn-success-action"
            onClick={handleShareWhatsApp}
          >
            <Share2 size={18} /> Share Low Stock
          </button>
        </div>

        {/* Medicine list */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="section-title">
            <h2>Medicines Inventory</h2>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              Showing {filteredMeds.length} items
            </span>
          </div>

          {isLoading ? (
            <div className="medicine-list">
              <MedicineCardSkeleton />
              <MedicineCardSkeleton />
              <MedicineCardSkeleton />
              <MedicineCardSkeleton />
            </div>
          ) : filteredMeds.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">
                <Search size={28} />
              </div>
              <h3>No Medicines Found</h3>
              <p style={{ fontSize: '13px' }}>Try a different search term or add a new medicine.</p>
            </div>
          ) : (
            <div className="medicine-list">
              {filteredMeds.map((med) => {
                const isLow = Number(med.current_quantity) <= Number(med.threshold_level);
                return (
                  <div
                    key={med.id}
                    className={`medicine-card ${isLow ? 'low-stock-warning' : ''}`}
                  >
                    <div className="medicine-info">
                      <div className="medicine-main-details" onClick={() => setSelectedEditMed(med)}>
                        <span className="medicine-name">
                          {med.name}
                          <Edit2 size={12} className="edit-indicator-icon" style={{ marginLeft: 6, display: 'inline-block', verticalAlign: 'middle', opacity: 0.4 }} />
                        </span>
                        <div className="medicine-meta">
                          <span className="medicine-category">{med.category || 'General'}</span>
                          <span>•</span>
                          <span>Min: {med.threshold_level} {med.unit}s</span>
                        </div>
                      </div>


                      {isLow ? (
                        <span className="badge-low-stock">
                          <AlertTriangle size={12} /> Low Stock
                        </span>
                      ) : (
                        <span className="badge-normal">
                          Normal
                        </span>
                      )}
                    </div>

                    <div className="stock-control-row">
                      <div className="current-stock-label">
                        {adjustingId === med.id ? (
                          <div className="adjustment-prompt">
                            <input
                              type="number"
                              className="adjustment-input"
                              value={adjustVal}
                              onChange={(e) => setAdjustVal(e.target.value)}
                              placeholder="Qty"
                              autoFocus
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleDirectSetStock(med);
                                if (e.key === 'Escape') setAdjustingId(null);
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => handleDirectSetStock(med)}
                              style={{
                                background: 'var(--success)',
                                color: 'white',
                                border: 'none',
                                borderRadius: '6px',
                                width: 28,
                                height: 28,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer'
                              }}
                            >
                              <Check size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setAdjustingId(null)}
                              style={{
                                background: 'var(--danger-light)',
                                color: 'var(--danger)',
                                border: 'none',
                                borderRadius: '6px',
                                width: 28,
                                height: 28,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer'
                              }}
                            >
                              <X size={14} />
                            </button>
                          </div>
                        ) : (
                          <div
                            className="current-qty"
                            onClick={() => {
                              setAdjustingId(med.id);
                              setAdjustVal(med.current_quantity.toString());
                            }}
                            style={{ cursor: 'pointer' }}
                            title="Click to enter exact stock value"
                          >
                            {med.current_quantity}
                            <span>{med.current_quantity === 1 ? med.unit : `${med.unit}s`}</span>
                          </div>
                        )}
                      </div>

                      <div className="stock-actions">
                        <button
                          type="button"
                          className="btn-adjust sub"
                          onClick={() => handleAdjustStock(med, 'subtract')}
                          disabled={Number(med.current_quantity) <= 0}
                        >
                          <Minus size={20} />
                        </button>
                        <button
                          type="button"
                          className="btn-adjust add"
                          onClick={() => handleAdjustStock(med, 'add')}
                        >
                          <Plus size={20} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Recent Activity Section */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10 }}>
          <div className="section-title">
            <h2>Recent Activity Logs</h2>
            <History size={16} className="text-muted" />
          </div>

          {logs.length === 0 ? (
            <div style={{
              padding: '20px',
              background: 'var(--bg-card)',
              border: '1px dashed var(--border-color)',
              borderRadius: 'var(--radius-sm)',
              textAlign: 'center',
              color: 'var(--text-muted)',
              fontSize: '13px'
            }}>
              No stock logs saved in database yet.
            </div>
          ) : (
            <div className="activity-list">
              {logs.slice(0, 10).map((log) => {
                const date = new Date(log.created_at);
                const timeStr = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

                const medicineName = log.medicines?.name || 'Deleted Medicine';
                const unitStr = log.medicines?.unit || 'unit';
                const unitPlural = Number(log.quantity_changed) === 1 ? unitStr : `${unitStr}s`;

                return (
                  <div key={log.id} className="activity-card">
                    <div className="activity-detail">
                      <span className="activity-med">{medicineName}</span>
                      <span className="activity-meta">
                        By {log.entered_by || 'Unknown'} at {timeStr}
                      </span>
                    </div>
                    <span className={`activity-change ${log.change_type === 'add' ? 'add' : 'sub'}`}>
                      {log.change_type === 'add' ? '+' : '-'}{log.quantity_changed} {unitPlural}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

      </main>

      {/* Drawer: Add Medicine Form */}
      <AddMedicineDrawer
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        onAdd={handleAddMedicine}
      />

      <EditMedicineDrawer
        isOpen={!!selectedEditMed}
        medicine={selectedEditMed}
        onClose={() => setSelectedEditMed(null)}
        onUpdate={handleUpdateMedicine}
        onDelete={handleDeleteMedicine}
      />
    </>
  );
}

export default App;
