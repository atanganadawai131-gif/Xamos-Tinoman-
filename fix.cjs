const fs = require('fs');
let code = fs.readFileSync('src/components/UserProfileModal.tsx', 'utf8');

code = code.replace(/VIP ⭐\n\s*VIP ⭐/, 'VIP ⭐');
code = code.replace(/<span>(\{maskPhoneNumber\(user\.phoneNumber\)\})\n/g, '<span>$1</span>\n');
code = code.replace(/<span>(\{activeZone\.flag\})\n/g, '<span>$1</span>\n');
code = code.replace(/<span>(\{user\.selectedCountry \|\| "Cameroun"\} \(\{user\.currencyZone\}\))\n/g, '<span>$1</span>\n');
code = code.replace(/<span>KYC Visage Validé\n/g, '<span>KYC Visage Validé</span>\n');
code = code.replace(/<span>KYC En attente\n/g, '<span>KYC En attente</span>\n');
code = code.replace(/<span>KYC Rejeté \(À refaire\)\n/g, '<span>KYC Rejeté (À refaire)</span>\n');
code = code.replace(/<span>KYC Non Soumis\n/g, '<span>KYC Non Soumis</span>\n');
code = code.replace(/<span>(\{toggleSuccessMsg\})\n/g, '<span>$1</span>\n');
code = code.replace(/<span>ACTIVÉE\n/g, '<span>ACTIVÉE</span>\n');
code = code.replace(/<span>DÉSACTIVÉE\n/g, '<span>DÉSACTIVÉE</span>\n');
code = code.replace(/<span\n\s*className=/g, '<span className=');
code = code.replace(/<span>(\{language === "en" \? "Scan \/ Register Face \\(Camera\\)" : "Scanner \/ Enregistrer mon Visage"\})\n/g, '<span>$1</span>\n');
code = code.replace(/<span>(\{language === "en" \? "Test Camera Scan" : "Tester le Scan Caméra"\})\n/g, '<span>$1</span>\n');
code = code.replace(/<span>Devise de Compte\n/g, '<span>Devise de Compte</span>\n');
code = code.replace(/<span>(\{activeZone\.flag\} \{activeZone\.code\} \(\{activeZone\.symbol\}\))\n/g, '<span>$1</span>\n');
code = code.replace(/<span>Code Parrainage\n/g, '<span>Code Parrainage</span>\n');
code = code.replace(/<span>(\{copiedCode \? "Copié !" : "Copier"\})\n/g, '<span>$1</span>\n');

// Also close the wrapper spans
code = code.replace(/(<span className="bg-slate-800 text-slate-300 px-2 py-0.5 rounded border border-slate-700 flex items-center gap-1">\n\s*<span>\{activeZone.flag\}<\/span>\n\s*<span>\{user\.selectedCountry \|\| "Cameroun"\} \(\{user\.currencyZone\}\)<\/span>\n)/g, '$1</span>\n');

code = code.replace(/(<span className="bg-emerald-500\/20 border border-emerald-500\/30 text-emerald-300 px-2 py-0.5 rounded flex items-center gap-1 font-bold">\n\s*<ShieldCheck className="w-3 h-3 text-emerald-400" \/>\n\s*<span>KYC Visage Validé<\/span>\n)/g, '$1</span>\n');

code = code.replace(/(<span className="bg-amber-500\/20 border border-amber-500\/30 text-amber-300 px-2 py-0.5 rounded flex items-center gap-1 font-bold">\n\s*<AlertCircle className="w-3 h-3 text-amber-400" \/>\n\s*<span>KYC En attente<\/span>\n)/g, '$1</span>\n');

code = code.replace(/(<span className="bg-rose-500\/20 border border-rose-500\/30 text-rose-300 px-2 py-0.5 rounded flex items-center gap-1 font-bold">\n\s*<AlertCircle className="w-3 h-3 text-rose-400" \/>\n\s*<span>KYC Rejeté \(À refaire\)<\/span>\n)/g, '$1</span>\n');

code = code.replace(/(<span className="bg-slate-500\/20 border border-slate-500\/30 text-slate-300 px-2 py-0.5 rounded flex items-center gap-1 font-bold">\n\s*<AlertCircle className="w-3 h-3 text-slate-400" \/>\n\s*<span>KYC Non Soumis<\/span>\n)/g, '$1</span>\n');

code = code.replace(/(<span className={`inline-flex items-center gap-1 text-\[10px\] font-mono font-bold px-2\.5 py-1 rounded-full border \$\{\n\s*fingerprintEnabled \n\s*\? "bg-emerald-500\/20 border-emerald-500\/30 text-emerald-300"\n\s*: "bg-slate-800 border-slate-700 text-slate-400"\n\s*\}`}>\n\s*\{fingerprintEnabled \? \(\n\s*<>\n\s*<span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" \/>\n\s*<span>ACTIVÉE<\/span>\n\s*<\/>\n\s*\) : \(\n\s*<>\n\s*<span className="w-2 h-2 rounded-full bg-slate-500" \/>\n\s*<span>DÉSACTIVÉE<\/span>\n\s*<\/>\n\s*\)\}\n)/g, '$1</span>\n');

code = code.replace(/(<span className="text-\[10px\] text-emerald-400">Taux Actif\n)/g, '$1</span>\n');

code = code.replace(/(<span className="text-\[10px\] text-slate-400 font-mono uppercase font-bold flex items-center gap-1\.5">\n\s*<Share2 className="w-3\.5 h-3\.5" \/>\n\s*<span>Code Parrainage<\/span>\n)/g, '$1</span>\n');

fs.writeFileSync('src/components/UserProfileModal.tsx', code);
