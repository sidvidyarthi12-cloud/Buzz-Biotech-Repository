

import React from 'react';
import { Medicine } from '../types';
import { EditIcon, Trash2Icon } from './Icons';
import { cleanMedicineName, describeSchedule } from '../utils';
import MedicineCard from './MedicineCard';

interface MedicineListItemProps {
  medicine: Medicine;
  onEdit: (medicine: Medicine) => void;
  onArchive: (medicine: Medicine) => void;
}

const MedicineListItem: React.FC<MedicineListItemProps> = ({ medicine, onEdit, onArchive }) => {
  return (
    <MedicineCard
      accentColor={medicine.colorHex}
      actions={
        <div className="action-pill bg-gray-100 dark:bg-gray-700 rounded-full flex items-center">
          <button onClick={() => onEdit(medicine)} className="p-2.5 text-text-muted hover:text-accent-blue transition-colors">
            <EditIcon />
          </button>
          <div style={{ width: 1, height: 24, background: 'var(--color-border-hairline)' }} />
          <button
            onClick={() => onArchive(medicine)}
            className="p-2.5 text-text-muted hover:text-danger transition-colors"
            aria-label={`Archive (soft delete) ${cleanMedicineName(medicine.name)}`}
          >
            <Trash2Icon />
          </button>
        </div>
      }
    >
      <div className="pr-4">
        <h3 className="font-bold text-base truncate text-text-primary">{cleanMedicineName(medicine.name)}</h3>
        <p className="text-sm text-text-muted truncate">
          {medicine.dosage}
          {medicine.form && <span> • {medicine.form}</span>}
        </p>
        <p className="text-xs text-text-muted mt-0.5 truncate">{describeSchedule(medicine)}</p>
      </div>
    </MedicineCard>
  );
};

export default MedicineListItem;
