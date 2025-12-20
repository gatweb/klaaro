import { Camera, Upload } from 'lucide-react'

export default function ScanPage() {
    const credits = 5 // Mock value for now

    return (
        <div className="p-4 h-full flex flex-col">
            <h1 className="text-2xl font-bold text-slate-900 mb-6">Scanner</h1>

            <div className="flex-1 flex flex-col gap-4">
                {/* Camera Placeholder */}
                <div className="flex-1 bg-slate-900 rounded-2xl flex flex-col items-center justify-center relative overflow-hidden group cursor-pointer">
                    <div className="absolute inset-0 bg-black/40 group-hover:bg-black/50 transition-colors" />
                    <Camera className="w-16 h-16 text-white mb-4 relative z-10 opacity-80" />
                    <p className="text-white font-medium relative z-10">Ouvrir la caméra</p>
                </div>

                {/* Upload Option */}
                <button className="bg-white border-2 border-dashed border-slate-300 rounded-xl p-6 flex flex-col items-center justify-center hover:bg-slate-50 hover:border-blue-400 transition-colors">
                    <Upload className="w-8 h-8 text-slate-400 mb-2" />
                    <span className="text-slate-600 font-medium">Importer un fichier</span>
                    <span className="text-slate-400 text-xs mt-1">PDF, JPG, PNG (Max 5MB)</span>
                </button>
            </div>

            <div className="mt-6 bg-blue-50 rounded-xl p-4 flex items-center justify-between">
                <div>
                    <p className="text-sm font-medium text-slate-900">Coût du traitement</p>
                    <p className="text-xs text-slate-500">Validation & Conversion IA</p>
                </div>
                <div className="text-right">
                    <p className="text-lg font-bold text-blue-600">1 crédit</p>
                    <p className="text-xs text-slate-500">Solde: {credits} crédits</p>
                </div>
            </div>
        </div>
    )
}
