const fs = require('fs');
let code = fs.readFileSync('src/components/UserProfileModal.tsx', 'utf8');

// The best way is probably to just replace the broken fragments by regex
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
code = code.replace(/<span>(\{language === "en" \? "Scan \/ Register Face \(Camera\)" : "Scanner \/ Enregistrer mon Visage"\})\n/g, '<span>$1</span>\n');
code = code.replace(/<span>(\{language === "en" \? "Test Camera Scan" : "Tester le Scan Caméra"\})\n/g, '<span>$1</span>\n');
code = code.replace(/<span>Devise de Compte\n/g, '<span>Devise de Compte</span>\n');
code = code.replace(/<span>(\{activeZone\.flag\} \{activeZone\.code\} \(\{activeZone\.symbol\}\))\n/g, '<span>$1</span>\n');
code = code.replace(/<span>Code Parrainage\n/g, '<span>Code Parrainage</span>\n');
code = code.replace(/<span>(\{copiedCode \? "Copié !" : "Copier"\})\n/g, '<span>$1</span>\n');

fs.writeFileSync('src/components/UserProfileModal.tsx', code);
