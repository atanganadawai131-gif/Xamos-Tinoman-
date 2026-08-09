const fs = require('fs');
let code = fs.readFileSync('src/components/UserProfileModal.tsx', 'utf8');

code = code.replace(/<span className="bg-amber-500\/20 border border-amber-500\/30 text-amber-300 text-\[9px\] font-mono font-bold px-2 py-0\.5 rounded-full">VIP ⭐<\/span>\n\s*VIP ⭐\n\s*/, '<span className="bg-amber-500\/20 border border-amber-500\/30 text-amber-300 text-\[9px\] font-mono font-bold px-2 py-0\.5 rounded-full">VIP ⭐<\/span>\n');

fs.writeFileSync('src/components/UserProfileModal.tsx', code);
