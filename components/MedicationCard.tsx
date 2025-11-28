import React from 'react';
import { Medication } from '../types';
import { Check, Clock, Pill } from 'lucide-react';

interface Props {
  med: Medication;
  onToggle: (id: string) => void;
}

export const MedicationCard: React.FC<Props> = ({ med, onToggle }) => {
  return (
    <div className={`p-4 rounded-xl border transition-all duration-200 ${med.takenToday ? 'bg-emerald-50 border-emerald-200' : 'bg-white border-slate-200 shadow-sm hover:shadow-md'}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className={`w-12 h-12 rounded-full flex items-center justify-center ${med.takenToday ? 'bg-emerald-100 text-emerald-600' : 'bg-emerald-50 text-emerald-600'}`}>
            <Pill size={24} />
          </div>
          <div>
            <h3 className={`font-semibold text-lg ${med.takenToday ? 'text-emerald-900' : 'text-slate-900'}`}>{med.name}</h3>
            <div className="flex items-center gap-3 text-sm text-slate-500 mt-1">
              <span className="flex items-center gap-1"><Clock size={14} /> {med.time}</span>
              <span className="bg-slate-100 px-2 py-0.5 rounded text-xs font-medium">{med.dosage}</span>
            </div>
          </div>
        </div>
        
        <button 
          onClick={() => onToggle(med.id)}
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${med.takenToday ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-400 hover:bg-emerald-100 hover:text-emerald-500'}`}
        >
          <Check size={20} />
        </button>
      </div>
    </div>
  );
};