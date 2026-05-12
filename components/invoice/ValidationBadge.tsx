import { ValidationResult } from '@/lib/peppol/validators/invoiceValidator';
import { CheckCircle2, AlertTriangle, XCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';

interface ValidationBadgeProps {
  result: ValidationResult | null;
}

export function ValidationBadge({ result }: ValidationBadgeProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  if (!result) return null;

  const { valid, errors, warnings } = result;

  const scrollToField = (fieldId: string) => {
    const element = document.getElementsByName(fieldId)[0] || document.getElementById(fieldId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      (element as any).focus?.();
    }
  };

  return (
    <div className="space-y-2">
      <button
        onClick={() => (errors.length > 0 || warnings.length > 0) && setIsExpanded(!isExpanded)}
        className={cn(
          "w-full flex items-center justify-between px-4 py-3 rounded-xl border transition-all duration-300",
          valid && warnings.length === 0 
            ? "bg-emerald-50 border-emerald-200 text-emerald-700" 
            : errors.length > 0 
              ? "bg-rose-50 border-rose-200 text-rose-700"
              : "bg-amber-50 border-amber-200 text-amber-700"
        )}
      >
        <div className="flex items-center gap-3">
          {valid && warnings.length === 0 ? (
            <CheckCircle2 className="w-5 h-5" />
          ) : errors.length > 0 ? (
            <XCircle className="w-5 h-5" />
          ) : (
            <AlertTriangle className="w-5 h-5" />
          )}
          <span className="font-bold text-sm">
            {valid && warnings.length === 0 
              ? "Facture conforme - Prête à générer UBL" 
              : errors.length > 0 
                ? errors.length === 1 
                  ? "Information manquante - Veuillez remplir le champ concerné" 
                  : `${errors.length} informations manquantes - Veuillez remplir les champs concernés`
                : `${warnings.length} information(s) à vérifier - Vous pouvez générer le UBL si vous confirmez`}
          </span>
        </div>
        {(errors.length > 0 || warnings.length > 0) && (
          isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
        )}
      </button>

      {isExpanded && (errors.length > 0 || warnings.length > 0) && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3 animate-in fade-in slide-in-from-top-2 duration-300">
          {errors.map((err, idx) => (
            <div 
              key={`err-${idx}`} 
              onClick={() => scrollToField(err.field)}
              className="flex gap-3 text-sm text-rose-600 bg-rose-50/50 p-2 rounded-lg cursor-pointer hover:bg-rose-50 transition-colors"
            >
              <XCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-semibold">{err.message_fr}</p>
                <p className="text-[10px] uppercase opacity-70">Champ : {err.field}</p>
              </div>
            </div>
          ))}
          {warnings.map((warn, idx) => (
            <div 
              key={`warn-${idx}`} 
              onClick={() => scrollToField(warn.field)}
              className="flex gap-3 text-sm text-amber-600 bg-amber-50/50 p-2 rounded-lg cursor-pointer hover:bg-amber-50 transition-colors"
            >
              <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-semibold">{warn.message_fr}</p>
                <p className="text-[10px] uppercase opacity-70">Champ : {warn.field}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
