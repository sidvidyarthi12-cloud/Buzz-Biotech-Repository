import React, { useState, useEffect, useCallback } from 'react';
import '/src/styles/profile.css';
import { Medicine, ScheduleType, MedicineCatalogItem } from '../types';
import { MEDICINE_FORMS, WEEKDAYS, MONTHDAYS, COLOR_PALETTE } from '../constants';
import Input from './Input';
import Button from './Button';
import AutocompleteInput from './AutocompleteInput';
import ScanMedicineLabelModal from './ScanMedicineLabelModal';
import { useDebounce } from '../hooks/useDebounce';
import { search, getRecents, addRecent } from '../services/medicineCatalog';
import { PlusIcon, TrashIcon, CameraIcon } from './Icons';
import { cleanMedicineName } from '../utils';
import { triggerHaptic } from '../services/haptics';
import { logEvent } from '../services/monitoring';
import SegmentedControl from './SegmentedControl';
import TimeControl from './TimeControl';

interface MedicineFormProps {
  initialData?: Medicine | null;
  onSubmit: (data: Omit<Medicine, 'id' | 'createdTime' | 'uid'>) => void;
  onCancel: () => void;
}

const initialFormState = {
  name: '',
  dosage: '',
  form: MEDICINE_FORMS[0],
  scheduleType: 'daily' as ScheduleType,
  times: [] as string[],
  startDate: new Date(),
  endDate: undefined,
  weekdays: [] as number[],
  monthdays: [] as number[],
  colorHex: undefined, // No default color
  instructions: '',
  archive: false,
  catalog_id: null,
  is_custom: false,
  quantity_on_hand: undefined,
  daily_dose: undefined,
  last_refill_date: undefined,
  low_medication_alert_days: undefined,
};

const MedicineForm: React.FC<MedicineFormProps> = ({ initialData, onSubmit, onCancel }) => {
  const [formData, setFormData] = useState<Omit<Medicine, 'id' | 'uid' | 'createdTime'>>({
      ...initialFormState, 
      startDate: new Date(),
  });
  const [times, setTimes] = useState<{ value: string }[]>([{ value: '' }]);
  
  const [suggestions, setSuggestions] = useState<MedicineCatalogItem[]>([]);
  const [isSuggestionLoading, setIsSuggestionLoading] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const debouncedSearchTerm = useDebounce(formData.name, 250);

  const [isScanModalOpen, setIsScanModalOpen] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showNameError, setShowNameError] = useState(false);
  const [refillError, setRefillError] = useState<string | null>(null);

  const resetForm = useCallback(() => {
    setFormData({
        ...initialFormState,
        startDate: new Date(),
    });
    setTimes([{ value: '' }]);
  }, []);

  useEffect(() => {
    if (initialData) {
      setFormData({
        ...initialData,
        name: cleanMedicineName(initialData.name),
        startDate: new Date(initialData.startDate),
        endDate: initialData.endDate ? new Date(initialData.endDate) : undefined,
        last_refill_date: initialData.last_refill_date ? new Date(initialData.last_refill_date) : undefined,
      });
      setTimes(initialData.times.map(t => ({ value: t })).sort((a,b) => a.value.localeCompare(b.value)));
      if (initialData.quantity_on_hand || initialData.daily_dose || initialData.instructions) {
          setShowAdvanced(true);
      }
    } else {
      resetForm();
    }
  }, [initialData, resetForm]);

  useEffect(() => {
    // Only fetch suggestions if user has interacted with the input
    if (!hasInteracted) {
      return;
    }

    const fetchSuggestions = async () => {
        const customEntry: MedicineCatalogItem | null = debouncedSearchTerm.length > 0 ? {
            id: `custom-${debouncedSearchTerm}`,
            name: `Use "${debouncedSearchTerm}"`,
            synonyms: [],
            isCustomEntry: true,
            originalQuery: debouncedSearchTerm,
        } : null;

        if (debouncedSearchTerm.length < 2) {
            setIsSuggestionLoading(false);
            const recents = getRecents().map(r => ({ ...r, tier: 'recent' as const }));
            
            // Show recents, or if no recents, show popular medicines
            let suggestionsToShow: MedicineCatalogItem[] = [];
            if (recents.length > 0) {
                suggestionsToShow = [...recents.slice(0, 6)];
            } else {
                // Show some common medicines as starter suggestions
                const popularMedicines = await search('tylenol');
                if (popularMedicines.length === 0) {
                    // If catalog isn't loaded yet, show a helpful message
                    suggestionsToShow = [{
                        id: 'tip-1',
                        name: 'Start typing to search medicines...',
                        synonyms: [],
                        tier: 'root',
                        isCustomEntry: true,
                        originalQuery: '',
                    }];
                } else {
                    suggestionsToShow = popularMedicines.slice(0, 6);
                }
            }
            
            if (customEntry) {
                suggestionsToShow.push(customEntry);
            }
            setSuggestions(suggestionsToShow);
            return;
        }

        setIsSuggestionLoading(true);
        const results = await search(debouncedSearchTerm);
        
        let finalSuggestions: MedicineCatalogItem[] = [];
        if (results.length === 0) {
            const recents = getRecents().map(r => ({ ...r, tier: 'recent' as const }));
            finalSuggestions = [...recents.slice(0, 6)];
        } else {
            finalSuggestions = [...results.slice(0, 6)];
        }
        
        if (customEntry) {
            finalSuggestions.push(customEntry);
        }

        setSuggestions(finalSuggestions);
        setIsSuggestionLoading(false);
        
        // Debug logging
        console.log('Suggestions updated:', finalSuggestions.length, finalSuggestions);
    };

    fetchSuggestions();
  }, [debouncedSearchTerm, hasInteracted]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    const isNumberInput = type === 'number';
    setFormData(prev => ({ ...prev, [name]: isNumberInput ? (value === '' ? undefined : Number(value)) : value }));
  };

  const handleAutocompleteSelect = (item: MedicineCatalogItem) => {
      if (item.isCustomEntry) {
          setFormData(prev => ({ ...prev, name: item.originalQuery || prev.name, is_custom: true, catalog_id: null }));
      } else {
          setFormData(prev => ({ ...prev, name: item.name, is_custom: false, catalog_id: item.alias_of || item.id }));
          // FIX: The `addRecent` function can expect an item with `tier: 'recent'`.
          // The incoming `item` from search results can have other tiers, causing a type error.
          // Create a new object with the tier explicitly set to 'recent' to satisfy the type requirement.
          addRecent({ ...item, tier: 'recent' });
      }
      // Clear suggestions to prevent double-click requirement
      setSuggestions([]);
      setHasInteracted(false);
  };

  const handleTimeChange = (index: number, value: string) => {
    const newTimes = [...times];
    if (newTimes.some((t, i) => i !== index && t.value === value)) {
        alert("This time is already added.");
        return;
    }
    newTimes[index].value = value;
    setTimes(newTimes.sort((a,b) => a.value.localeCompare(b.value)));
  };

  const addTime = () => {
    setTimes([...times, { value: '' }]);
  };

  const removeTime = (index: number) => {
    if (times.length > 1) {
      setTimes(times.filter((_, i) => i !== index));
    }
  };
  
  const handleWeekdayToggle = (day: number) => {
      const weekdays = formData.weekdays || [];
      const newWeekdays = weekdays.includes(day)
        ? weekdays.filter(d => d !== day)
        : [...weekdays, day];
      setFormData(prev => ({...prev, weekdays: newWeekdays.sort()}));
  };
  
  const handleMonthdayToggle = (day: number) => {
      const monthdays = formData.monthdays || [];
      const newMonthdays = monthdays.includes(day)
        ? monthdays.filter(d => d !== day)
        : [...monthdays, day];
      setFormData(prev => ({...prev, monthdays: newMonthdays.sort((a,b)=>a-b)}));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    triggerHaptic();
    // Validation: ensure name is present
    if (!formData.name || formData.name.trim() === '') {
      setShowNameError(true);
      return;
    }
    logEvent(initialData ? 'medicine_save' : 'medicine_add', { isCustom: formData.is_custom });
    const finalTimes = times.map(t => t.value).filter(t => t);
    if (finalTimes.length === 0) {
        alert("Please specify at least one time.");
        return;
    }

    // Refill Tracking Validation
    const hasAnyRefillData = formData.quantity_on_hand !== undefined || 
                             formData.daily_dose !== undefined || 
                             formData.last_refill_date !== undefined || 
                             formData.low_medication_alert_days !== undefined;
    
    const hasAllRefillData = formData.quantity_on_hand !== undefined && 
                             formData.daily_dose !== undefined && 
                             formData.last_refill_date !== undefined && 
                             formData.low_medication_alert_days !== undefined;

    if (hasAnyRefillData && !hasAllRefillData) {
        setRefillError("Please fill in all refill tracking fields or none of them.");
        return;
    }
    setRefillError(null);

    const dataToSubmit = { ...formData };
    // Removed auto-color assignment. If no color is selected, it remains undefined.

    if (!dataToSubmit.startDate) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        dataToSubmit.startDate = today;
    }
    
    onSubmit({ ...dataToSubmit, times: finalTimes });
  };
  
  const toInputDate = (date?: Date) => date ? new Date(date).toISOString().split('T')[0] : '';
  
  const handleScanComplete = (results: {
    selectedName: MedicineCatalogItem;
    selectedDosage?: { value: string; amount?: number; unit?: string; confidence: number };
    selectedForm?: string;
  }) => {
    // Apply name
    if (results.selectedName.isCustomEntry) {
      setFormData(prev => ({ 
        ...prev, 
        name: results.selectedName.originalQuery || prev.name, 
        is_custom: true, 
        catalog_id: null 
      }));
    } else {
      setFormData(prev => ({ 
        ...prev, 
        name: results.selectedName.name, 
        is_custom: false, 
        catalog_id: results.selectedName.alias_of || results.selectedName.id 
      }));
      // FIX: The `addRecent` function can expect a MedicineCatalogItem with the tier explicitly set to 'recent'.
      // The scanned item may have a different tier, so we create a new object to satisfy the type.
      addRecent({ ...results.selectedName, tier: 'recent' });
    }
    
    // Apply dosage
    if (results.selectedDosage) {
      setFormData(prev => ({ ...prev, dosage: results.selectedDosage!.value }));
    }

    // Apply form hint if available and form is default or unset
    if (results.selectedForm && (!formData.form || formData.form === MEDICINE_FORMS[0])) {
         const matchedForm = MEDICINE_FORMS.find(f => f.toLowerCase() === results.selectedForm?.toLowerCase());
         if (matchedForm) {
             setFormData(prev => ({ ...prev, form: matchedForm }));
         }
    }
    
    setIsScanModalOpen(false);
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="space-y-6" style={{ fontFamily: 'Arial, Helvetica, sans-serif' }}>

  <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
          <div style={{ flex: 1, minWidth: 0, marginRight: 0 }}>
            <AutocompleteInput
              label="Medicine Name"
              placeholder="e.g., Tylenol"
              value={formData.name}
              onChange={(value) => { setFormData(prev => ({ ...prev, name: value })); if (showNameError && value) setShowNameError(false); }}
              onSelect={handleAutocompleteSelect}
              onFocus={() => setHasInteracted(true)}
              suggestions={suggestions}
              isLoading={isSuggestionLoading}
            />
            {showNameError && (
              <p style={{ marginTop: 4, color: '#d32f2f', fontSize: 13 }}>Name is required</p>
            )}
          </div>
          {/* Camera button - square with thick 2px black border */}
          <button type="button" onClick={() => setIsScanModalOpen(true)} aria-label="Scan medicine"
            style={{ width: 44, height: 48, flexShrink: 0, border: '2px solid #000', borderRadius: 8, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#fff' }}>
            <CameraIcon className="w-5 h-5" />
          </button>
        </div>
      
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
      <Input variant="classic" label="Dosage" name="dosage" value={formData.dosage} onChange={handleChange} placeholder="e.g., 500mg" required />
      <div>
        <label htmlFor="form" style={{ display: 'block', fontWeight: 700, marginBottom: '0.5rem', fontFamily: 'Arial, Helvetica, sans-serif' }}>Route</label>
        <select id="form" name="form" value={formData.form} onChange={handleChange} style={{ width: '100%', padding: '0.75rem 1rem', background: '#fff', border: '1px solid #E4DECF', borderRadius: '0.5rem', fontFamily: 'Arial, Helvetica, sans-serif', boxSizing: 'border-box' }}>
          {MEDICINE_FORMS.map(f => <option key={f} value={f}>{f}</option>)}
        </select>
      </div>
    </div>
      
      <div>
        <label style={{ display: 'block', fontWeight: 700, color: '#2F3A4A', marginBottom: 8 }}>Schedule</label>
        <SegmentedControl
          options={[
            { value: 'daily', label: 'Daily' },
            { value: 'weekly', label: 'Weekly' },
            { value: 'monthly', label: 'Monthly' }
          ]}
          value={formData.scheduleType}
          onChange={(value) => setFormData(prev => ({ ...prev, scheduleType: value as ScheduleType }))}
          name="schedule-type"
        />
      </div>
      
    {formData.scheduleType === 'weekly' && (
      <div>
      <label style={{ display: 'block', fontWeight: 700, color: '#2F3A4A', marginBottom: 8 }}>Days of the week</label>
      <div className="grid grid-cols-7 gap-1">
        {WEEKDAYS.map(day => (
          <button type="button" key={day.value} onClick={() => handleWeekdayToggle(day.value)}
            style={{ width: '100%', aspectRatio: '1 / 1', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600, borderRadius: 6, border: '1px solid #999', background: formData.weekdays?.includes(day.value) ? '#2F3A4A' : '#f0f0f0', color: formData.weekdays?.includes(day.value) ? '#fff' : '#222' }}>
            {day.label}
          </button>
        ))}
      </div>
      </div>
    )}
      
      {formData.scheduleType === 'monthly' && (
          <div>
            <label className="block text-sm font-semibold text-text-primary dark:text-gray-300 mb-2">Days of the month</label>
            <div className="grid grid-cols-7 gap-1">
                {MONTHDAYS.map(day => (
                    <button type="button" key={day} onClick={() => handleMonthdayToggle(day)}
                    className={`h-12 text-sm font-semibold rounded-lg transition-colors ${formData.monthdays?.includes(day) ? 'bg-primary text-white' : 'bg-border-hairline dark:bg-gray-700'}`}>
                        {day}
                    </button>
                ))}
            </div>
          </div>
      )}

      <div>
  <label style={{ display: 'block', fontWeight: 700, color: '#2F3A4A', marginBottom: 8 }}>Times</label>
        <div className="space-y-2">
          {times.map((time, index) => (
            <TimeControl
              key={index}
              value={time.value}
              onChange={value => handleTimeChange(index, value)}
              onRemove={times.length > 1 ? () => removeTime(index) : undefined}
              showRemove={times.length > 1}
            />
          ))}
        </div>
        <div style={{ marginTop: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button type="button" onClick={addTime} style={{ display: 'inline-flex', alignItems: 'center', border: '2px solid #000', padding: '6px 10px', borderRadius: 6, background: '#fff', fontFamily: 'Arial, Helvetica, sans-serif', cursor: 'pointer' }}>
            <PlusIcon className="inline w-4 h-4 mr-2" />
            <span style={{ fontWeight: 700 }}>Add Time</span>
          </button>
          <button type="button" onClick={() => setShowAdvanced(!showAdvanced)}
            style={{ display: 'inline-flex', alignItems: 'center', border: '2px solid #000', padding: '6px 10px', borderRadius: 6, background: '#fff', fontFamily: 'Arial, Helvetica, sans-serif', cursor: 'pointer' }}>
            <span style={{ fontWeight: 700 }}>{showAdvanced ? 'Hide' : 'Show'} Advanced Options</span>
          </button>
        </div>
      </div>
      
      {showAdvanced && (
        <div className="space-y-4">
          <fieldset className="mb-4" style={{ border: '1px solid #999', padding: 10 }}>
            <legend style={{ padding: '0 6px', fontWeight: 700, color: '#2F3A4A' }}>Color Tag</legend>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              {COLOR_PALETTE.map(color => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setFormData(prev => ({ ...prev, colorHex: color }))}
                  style={{
                    height: 20,
                    minWidth: 40,
                    padding: '4px 10px',
                    borderRadius: 999,
                    border: formData.colorHex === color ? '2px solid #000' : '1px solid #777',
                    boxShadow: formData.colorHex === color ? '0 0 0 2px rgba(0,0,0,0.12)' : 'none',
                    backgroundColor: color,
                    display: 'inline-block',
                    cursor: 'pointer'
                  }}
                  aria-label={`Color ${color}`}
                />
              ))}
            </div>
          </fieldset>
          
          <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Treatment Duration</h3>
            <div className="grid grid-cols-2 gap-4 mb-6">
            <Input variant="classic"
                label="Start Date" 
                type="date" 
                name="startDate" 
                value={toInputDate(formData.startDate)} 
                onChange={e => setFormData(prev=>({...prev, startDate: e.target.valueAsDate || new Date()}))} 
                style={{ padding: '0.5rem 0.75rem', fontSize: '14px' }}
              />
              <Input variant="classic"
                label="End Date (Optional)" 
                type="date" 
                name="endDate" 
                value={toInputDate(formData.endDate)} 
                onChange={e => setFormData(prev=>({...prev, endDate: e.target.valueAsDate || undefined}))} 
                style={{ padding: '0.5rem 0.75rem', fontSize: '14px' }}
              />
            </div>

            <div className="mb-6">
              <label htmlFor="instructions" style={{ display: 'block', fontWeight: 700, marginBottom: '0.5rem', fontFamily: 'Arial, Helvetica, sans-serif' }}>Instructions (Optional)</label>
              <textarea 
                id="instructions" 
                name="instructions" 
                value={formData.instructions} 
                onChange={handleChange} 
                rows={4}
                style={{ 
                  fontFamily: 'Arial, Helvetica, sans-serif',
                  width: '100%',
                  padding: '0.75rem 1rem',
                  borderRadius: '0.5rem',
                  border: '1px solid #E4DECF',
                  backgroundColor: 'white',
                  boxSizing: 'border-box',
                  resize: 'none'
                }}
                placeholder="e.g., Take with food"
              />
            </div>
            
            <div>
              <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Refill Tracking (Optional)</h3>
              <p style={{ fontSize: 14, color: '#6B7280', marginBottom: 16 }}>
                Track your medication supply and get notified when running low
              </p>
              {refillError && (
                  <p style={{ fontSize: 14, color: '#EF4444', marginBottom: 16, fontWeight: 600 }}>
                      {refillError}
                  </p>
              )}
              <div className="grid grid-cols-2 gap-4 mb-4">
                <Input variant="classic"
                  label="Quantity on Hand" 
                  name="quantity_on_hand" 
                  type="number" 
                  min="0" 
                  value={formData.quantity_on_hand || ''} 
                  onChange={handleChange} 
                  placeholder="e.g., 90"
                />
                <Input variant="classic"
                  label="Typical Daily Dose" 
                  name="daily_dose" 
                  type="number" 
                  min="0" 
                  step="0.1" 
                  value={formData.daily_dose || ''} 
                  onChange={handleChange} 
                  placeholder="e.g., 2"
                />
              </div>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <Input variant="classic"
                  label="Last Refill Date" 
                  type="date" 
                  name="last_refill_date" 
                  value={toInputDate(formData.last_refill_date)} 
                  onChange={e => setFormData(prev=>({...prev, last_refill_date: e.target.valueAsDate || undefined}))} 
                />
                <Input variant="classic"
                  label="Notify When Low (days)" 
                  type="number"
                  placeholder="e.g., 7"
                  value={formData.low_medication_alert_days || ''} 
                  onChange={e => {
                    const value = e.target.value ? parseInt(e.target.value) : undefined;
                    setFormData(prev => ({...prev, low_medication_alert_days: value}));
                  }}
                />
              </div>
            </div>
          </div>
      )}

        <div style={{ padding: '0 24px 12px 24px', marginTop: 16 }}>
          <button 
            type="submit"
            className="w-full mx-auto block shadow-xl hover:opacity-90 active:scale-95 transition-all"
            style={{ 
              backgroundColor: '#2F3A4A',
              color: '#ffffff',
              padding: '12px 36px',
              fontSize: '14px',
              fontWeight: '600',
              borderRadius: '50px',
              border: 'none',
              cursor: 'pointer',
              maxWidth: '320px'
            }}
          >
            {initialData ? 'Save Changes' : 'Add Medicine'}
          </button>
        </div>
      </div>
      
      <ScanMedicineLabelModal 
        isOpen={isScanModalOpen} 
        onClose={() => setIsScanModalOpen(false)} 
        onApplyScanResults={handleScanComplete} 
        currentDosage={formData.dosage}
      />
    </form>
  );
};

export default MedicineForm;