import React, { useState } from 'react';
import { Check, ChevronDown, ChevronUp, ClipboardCheck } from 'lucide-react';
import {
  VISIT_DAY_CHECKLIST_ITEMS,
  loadVisitChecklist,
  saveVisitChecklist,
} from '../utils/savedSearches';

interface Props {
  inquiryId: string;
}

export const VisitDayChecklist: React.FC<Props> = ({ inquiryId }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>(() =>
    loadVisitChecklist(inquiryId)
  );

  const completedCount = VISIT_DAY_CHECKLIST_ITEMS.filter((item) => checkedMap[item.id]).length;
  const totalCount = VISIT_DAY_CHECKLIST_ITEMS.length;

  const handleToggle = (itemId: string) => {
    setCheckedMap((prev) => {
      const next = { ...prev, [itemId]: !prev[itemId] };
      saveVisitChecklist(inquiryId, next);
      return next;
    });
  };

  return (
    <div className="rounded-xl bg-[#F6F9FB] border border-[#EAF2F8] overflow-hidden">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left text-[11px] font-semibold text-[#1B365D] hover:bg-[#EAF2F8] transition cursor-pointer"
      >
        <span className="flex items-center gap-1.5">
          <ClipboardCheck className="w-3.5 h-3.5 text-[#4682B4] shrink-0" />
          <span>Visit-day checklist</span>
          <span className="text-[#4A6B82] font-medium tabular-nums">
            ({completedCount}/{totalCount})
          </span>
        </span>
        {isOpen ? (
          <ChevronUp className="w-3.5 h-3.5 text-[#6F8796] shrink-0" />
        ) : (
          <ChevronDown className="w-3.5 h-3.5 text-[#6F8796] shrink-0" />
        )}
      </button>

      {isOpen && (
        <div className="px-3 pb-3 pt-1.5 border-t border-[#EAF2F8] space-y-1.5">
          {VISIT_DAY_CHECKLIST_ITEMS.map((item) => {
            const isChecked = Boolean(checkedMap[item.id]);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleToggle(item.id)}
                className="w-full flex items-start gap-2 text-left py-1 text-[11px] text-[#1B365D] hover:text-[#4682B4] transition cursor-pointer"
              >
                <span
                  className={`mt-0.5 w-4 h-4 rounded-md border flex items-center justify-center shrink-0 transition ${
                    isChecked
                      ? 'bg-[#4682B4] border-[#4682B4] text-white'
                      : 'bg-white border-[#CFDEEA]'
                  }`}
                >
                  {isChecked && <Check className="w-3 h-3" />}
                </span>
                <span className={isChecked ? 'line-through text-[#6F8796]' : ''}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
