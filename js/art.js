// High-craft Q-style cel-shaded SVG artwork for Richman 4 Mobile Web
// Zero external dependencies, crisp on Retina mobile screens, original art.

export const CHAR_SVGS = {
  atu: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <defs>
      <radialGradient id="bg_atu" cx="50%" cy="40%" r="60%">
        <stop offset="0%" stop-color="#FFF4CC"/>
        <stop offset="100%" stop-color="#F7C96E"/>
      </radialGradient>
      <linearGradient id="hat_atu" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#FFE082"/>
        <stop offset="100%" stop-color="#D99B26"/>
      </linearGradient>
    </defs>
    <circle cx="60" cy="60" r="58" fill="url(#bg_atu)" stroke="#C98A1A" stroke-width="3"/>
    <!-- Shoulders & traditional vest -->
    <path d="M24 114 C28 88 92 88 96 114 Z" fill="#4BA3E3" stroke="#3B2314" stroke-width="3"/>
    <path d="M44 92 L60 112 L76 92 Z" fill="#FFFDF5" stroke="#3B2314" stroke-width="2.5"/>
    <!-- Red towel around neck -->
    <path d="M38 86 Q60 99 82 86 Q86 96 76 101 Q60 107 44 101 Q34 96 38 86 Z" fill="#E53935" stroke="#3B2314" stroke-width="2.5"/>
    <path d="M68 96 L78 113 L65 113 Z" fill="#C62828" stroke="#3B2314" stroke-width="2"/>
    <!-- Ears -->
    <circle cx="30" cy="64" r="8" fill="#F2B88B" stroke="#3B2314" stroke-width="2.5"/>
    <circle cx="90" cy="64" r="8" fill="#F2B88B" stroke="#3B2314" stroke-width="2.5"/>
    <!-- Head -->
    <ellipse cx="60" cy="63" rx="30" ry="27" fill="#FAD0A8" stroke="#3B2314" stroke-width="3"/>
    <!-- Cheeks -->
    <ellipse cx="42" cy="70" rx="6" ry="3.5" fill="#FF8A80" opacity="0.65"/>
    <ellipse cx="78" cy="70" rx="6" ry="3.5" fill="#FF8A80" opacity="0.65"/>
    <!-- Happy squinting eyes & bushy brows -->
    <path d="M40 53 Q47 48 53 53" fill="none" stroke="#3B2314" stroke-width="3" stroke-linecap="round"/>
    <path d="M67 53 Q73 48 80 53" fill="none" stroke="#3B2314" stroke-width="3" stroke-linecap="round"/>
    <path d="M41 62 Q47 56 53 62" fill="none" stroke="#3B2314" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M67 62 Q73 56 79 62" fill="none" stroke="#3B2314" stroke-width="3.2" stroke-linecap="round"/>
    <!-- Friendly nose & big grin -->
    <ellipse cx="60" cy="66" rx="4" ry="2.8" fill="#E89E6F"/>
    <path d="M46 73 Q60 86 74 73 Z" fill="#C62828" stroke="#3B2314" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M51 74 L69 74 L67 78 L53 78 Z" fill="#FFFFFF"/>
    <!-- Straw Hat -->
    <ellipse cx="60" cy="43" rx="48" ry="12" fill="url(#hat_atu)" stroke="#3B2314" stroke-width="3"/>
    <path d="M32 42 C34 17 86 17 88 42 Z" fill="url(#hat_atu)" stroke="#3B2314" stroke-width="3"/>
    <path d="M33 38 Q60 44 87 38" fill="none" stroke="#D32F2F" stroke-width="5"/>
    <path d="M44 26 Q60 22 76 26" fill="none" stroke="#FFF3C4" stroke-width="2" opacity="0.7"/>
    <!-- Sparkle gold coin badge -->
    <circle cx="96" cy="94" r="11" fill="#FFD54F" stroke="#8C5800" stroke-width="2.5"/>
    <rect x="92.5" y="90.5" width="7" height="7" fill="#FFF8E1" stroke="#8C5800" stroke-width="1.5"/>
  </svg>`,

  xiaomei: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <defs>
      <radialGradient id="bg_xm" cx="50%" cy="40%" r="60%">
        <stop offset="0%" stop-color="#E3F6FF"/>
        <stop offset="100%" stop-color="#7BC8F6"/>
      </radialGradient>
    </defs>
    <circle cx="60" cy="60" r="58" fill="url(#bg_xm)" stroke="#2C82C9" stroke-width="3"/>
    <!-- Back hair -->
    <path d="M25 60 C24 30 96 30 95 60 L98 84 Q88 92 78 86 L42 86 Q32 92 22 84 Z" fill="#5A3320" stroke="#3B2314" stroke-width="3"/>
    <!-- Sporty Jacket -->
    <path d="M26 114 C30 89 90 89 94 114 Z" fill="#FFB300" stroke="#3B2314" stroke-width="3"/>
    <path d="M47 92 L60 114 L73 92 Z" fill="#FFFFFF" stroke="#3B2314" stroke-width="2.5"/>
    <circle cx="60" cy="102" r="4" fill="#FF5252"/>
    <!-- Face -->
    <ellipse cx="60" cy="64" rx="28" ry="26" fill="#FFE0C8" stroke="#3B2314" stroke-width="3"/>
    <!-- Front bangs -->
    <path d="M31 57 C34 34 86 34 89 57 Q78 46 68 56 Q60 44 50 56 Q40 46 31 57 Z" fill="#6D3D26" stroke="#3B2314" stroke-width="2.5"/>
    <!-- Red headband -->
    <path d="M32 45 Q60 32 88 45" fill="none" stroke="#E53935" stroke-width="7" stroke-linecap="round"/>
    <path d="M32 45 Q60 32 88 45" fill="none" stroke="#FF8A80" stroke-width="2" stroke-linecap="round" opacity="0.7"/>
    <!-- Big sparkling eyes -->
    <ellipse cx="47" cy="64" rx="5.5" ry="6.5" fill="#2A1810"/>
    <ellipse cx="73" cy="64" rx="5.5" ry="6.5" fill="#2A1810"/>
    <circle cx="45" cy="61.5" r="2.2" fill="#FFFFFF"/>
    <circle cx="71" cy="61.5" r="2.2" fill="#FFFFFF"/>
    <circle cx="49" cy="66.5" r="1.1" fill="#FFFFFF"/>
    <circle cx="75" cy="66.5" r="1.1" fill="#FFFFFF"/>
    <!-- Blush & Smile -->
    <ellipse cx="39" cy="71" rx="5" ry="3" fill="#FF8A80" opacity="0.7"/>
    <ellipse cx="81" cy="71" rx="5" ry="3" fill="#FF8A80" opacity="0.7"/>
    <path d="M52 75 Q60 83 68 75" fill="none" stroke="#C62828" stroke-width="3" stroke-linecap="round"/>
    <!-- Cute star clip -->
    <polygon points="84,48 86,53 91,53 87,56 88,61 84,58 80,61 81,56 77,53 82,53" fill="#FFD54F" stroke="#8C5800" stroke-width="1.5"/>
  </svg>`,

  qian: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <defs>
      <radialGradient id="bg_q" cx="50%" cy="40%" r="60%">
        <stop offset="0%" stop-color="#FFE8F0"/>
        <stop offset="100%" stop-color="#F48FB1"/>
      </radialGradient>
    </defs>
    <circle cx="60" cy="60" r="58" fill="url(#bg_q)" stroke="#C2185B" stroke-width="3"/>
    <!-- Wavy glamorous hair -->
    <path d="M22 65 C18 25 102 25 98 65 C103 82 95 96 84 94 L36 94 C25 96 17 82 22 65 Z" fill="#6A2C22" stroke="#3B2314" stroke-width="3"/>
    <!-- Crimson coat & pearl necklace -->
    <path d="M25 114 C30 88 90 88 95 114 Z" fill="#C62828" stroke="#3B2314" stroke-width="3"/>
    <path d="M42 90 L60 107 L78 90" fill="#FFE0C8" stroke="#3B2314" stroke-width="2"/>
    <circle cx="48" cy="95" r="3.2" fill="#FFFDF7" stroke="#BDBDBD" stroke-width="1"/>
    <circle cx="54" cy="99" r="3.2" fill="#FFFDF7" stroke="#BDBDBD" stroke-width="1"/>
    <circle cx="60" cy="100.5" r="3.4" fill="#FFFDF7" stroke="#BDBDBD" stroke-width="1"/>
    <circle cx="66" cy="99" r="3.2" fill="#FFFDF7" stroke="#BDBDBD" stroke-width="1"/>
    <circle cx="72" cy="95" r="3.2" fill="#FFFDF7" stroke="#BDBDBD" stroke-width="1"/>
    <!-- Face -->
    <ellipse cx="60" cy="65" rx="26" ry="25" fill="#FFE5D4" stroke="#3B2314" stroke-width="3"/>
    <!-- Side swept hair -->
    <path d="M33 56 C38 38 78 38 87 56 Q72 44 54 50 Q42 52 33 56 Z" fill="#7D362A" stroke="#3B2314" stroke-width="2.5"/>
    <!-- Chic sunglasses on forehead -->
    <rect x="34" y="34" width="23" height="14" rx="7" fill="#2A1810" stroke="#FFD54F" stroke-width="2.5"/>
    <rect x="63" y="34" width="23" height="14" rx="7" fill="#2A1810" stroke="#FFD54F" stroke-width="2.5"/>
    <line x1="57" y1="41" x2="63" y2="41" stroke="#FFD54F" stroke-width="3"/>
    <path d="M38 38 L46 38" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0.6"/>
    <path d="M67 38 L75 38" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0.6"/>
    <!-- Confident winking eyes -->
    <ellipse cx="48" cy="64" rx="4.8" ry="5.5" fill="#2A1810"/>
    <circle cx="46.5" cy="62" r="2" fill="#FFFFFF"/>
    <path d="M66 64 Q72 59 78 64" fill="none" stroke="#3B2314" stroke-width="3" stroke-linecap="round"/>
    <!-- Red lips smile -->
    <ellipse cx="40" cy="71" rx="4.5" ry="2.6" fill="#FF8A80" opacity="0.6"/>
    <ellipse cx="80" cy="71" rx="4.5" ry="2.6" fill="#FF8A80" opacity="0.6"/>
    <path d="M52 75 Q60 82 68 74" fill="#E53935" stroke="#8E0000" stroke-width="2" stroke-linecap="round"/>
    <!-- Gold earrings -->
    <circle cx="32" cy="72" r="4.5" fill="#FFD54F" stroke="#8C5800" stroke-width="1.8"/>
    <circle cx="88" cy="72" r="4.5" fill="#FFD54F" stroke="#8C5800" stroke-width="1.8"/>
  </svg>`,

  sha: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <defs>
      <radialGradient id="bg_sha" cx="50%" cy="40%" r="60%">
        <stop offset="0%" stop-color="#FFF7E0"/>
        <stop offset="100%" stop-color="#FFB74D"/>
      </radialGradient>
    </defs>
    <circle cx="60" cy="60" r="58" fill="url(#bg_sha)" stroke="#D87A00" stroke-width="3"/>
    <!-- White robe & scarf drape -->
    <path d="M22 114 C25 84 95 84 98 114 Z" fill="#FFFDF8" stroke="#3B2314" stroke-width="3"/>
    <path d="M28 50 L22 96 L40 96 L38 56 Z" fill="#FFFDF8" stroke="#3B2314" stroke-width="2.5"/>
    <path d="M92 50 L98 96 L80 96 L82 56 Z" fill="#FFFDF8" stroke="#3B2314" stroke-width="2.5"/>
    <!-- Gold collar trim -->
    <path d="M46 90 L60 112 L74 90" fill="none" stroke="#F4B400" stroke-width="4"/>
    <!-- Face -->
    <ellipse cx="60" cy="66" rx="27" ry="25" fill="#E5B084" stroke="#3B2314" stroke-width="3"/>
    <!-- Turban / Keffiyeh with golden headband -->
    <path d="M27 52 C28 22 92 22 93 52 Z" fill="#FFFDF8" stroke="#3B2314" stroke-width="3"/>
    <rect x="28" y="40" width="64" height="9" rx="4.5" fill="#3B2314" stroke="#F4B400" stroke-width="2.5"/>
    <circle cx="60" cy="44.5" r="5.5" fill="#E53935" stroke="#FFD54F" stroke-width="2"/>
    <!-- Eyes & thick brows -->
    <path d="M40 56 L53 58" stroke="#2A1810" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M80 56 L67 58" stroke="#2A1810" stroke-width="3.5" stroke-linecap="round"/>
    <circle cx="47" cy="65" r="4.5" fill="#2A1810"/>
    <circle cx="73" cy="65" r="4.5" fill="#2A1810"/>
    <circle cx="45.5" cy="63.5" r="1.8" fill="#FFFFFF"/>
    <circle cx="71.5" cy="63.5" r="1.8" fill="#FFFFFF"/>
    <!-- Glorious curling mustache & beard -->
    <path d="M36 76 Q48 69 60 75 Q72 69 84 76 Q74 84 60 79 Q46 84 36 76 Z" fill="#2A1810"/>
    <path d="M52 80 Q60 88 68 80" fill="#FFFFFF" stroke="#2A1810" stroke-width="2"/>
    <path d="M50 87 Q60 94 70 87" fill="none" stroke="#2A1810" stroke-width="4" stroke-linecap="round"/>
  </svg>`,

  ninja: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <defs>
      <radialGradient id="bg_nj" cx="50%" cy="40%" r="60%">
        <stop offset="0%" stop-color="#E8F5E9"/>
        <stop offset="100%" stop-color="#66BB6A"/>
      </radialGradient>
    </defs>
    <circle cx="60" cy="60" r="58" fill="url(#bg_nj)" stroke="#2E7D32" stroke-width="3"/>
    <!-- Flying red scarf tail -->
    <path d="M78 88 Q102 82 108 94 Q96 102 80 98 Z" fill="#E53935" stroke="#3B2314" stroke-width="2.5"/>
    <!-- Ninja outfit -->
    <path d="M25 114 C30 88 90 88 95 114 Z" fill="#263238" stroke="#11181C" stroke-width="3"/>
    <path d="M38 88 Q60 100 82 88 Q82 99 60 103 Q38 99 38 88 Z" fill="#E53935" stroke="#3B2314" stroke-width="2.5"/>
    <!-- Ninja hood -->
    <circle cx="60" cy="60" r="32" fill="#263238" stroke="#11181C" stroke-width="3"/>
    <!-- Face opening -->
    <rect x="35" y="48" width="50" height="24" rx="11" fill="#FFE0C8" stroke="#11181C" stroke-width="2.5"/>
    <!-- Forehead metal plate -->
    <rect x="33" y="36" width="54" height="10" rx="5" fill="#E53935" stroke="#11181C" stroke-width="2"/>
    <rect x="46" y="37.5" width="28" height="7" rx="3" fill="#CFD8DC" stroke="#455A64" stroke-width="1.5"/>
    <!-- Determined cute eyes -->
    <ellipse cx="48" cy="60" rx="5" ry="6" fill="#11181C"/>
    <ellipse cx="72" cy="60" rx="5" ry="6" fill="#11181C"/>
    <circle cx="46.5" cy="58" r="2.2" fill="#FFFFFF"/>
    <circle cx="70.5" cy="58" r="2.2" fill="#FFFFFF"/>
    <path d="M40 52 L54 55" stroke="#11181C" stroke-width="3" stroke-linecap="round"/>
    <path d="M80 52 L66 55" stroke="#11181C" stroke-width="3" stroke-linecap="round"/>
    <!-- Little shuriken -->
    <polygon points="94,30 98,37 105,36 99,42 103,49 95,45 90,51 92,43 85,39 93,38" fill="#ECEFF1" stroke="#37474F" stroke-width="2"/>
    <circle cx="95" cy="40" r="2.5" fill="#37474F"/>
  </svg>`,

  baby: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <defs>
      <radialGradient id="bg_bb" cx="50%" cy="40%" r="60%">
        <stop offset="0%" stop-color="#FFFDE7"/>
        <stop offset="100%" stop-color="#FFE082"/>
      </radialGradient>
    </defs>
    <circle cx="60" cy="60" r="58" fill="url(#bg_bb)" stroke="#F59E0B" stroke-width="3"/>
    <!-- Baby romper & bib -->
    <path d="M26 114 C30 88 90 88 94 114 Z" fill="#4FC3F7" stroke="#3B2314" stroke-width="3"/>
    <path d="M41 90 C43 108 77 108 79 90 Z" fill="#FFFDF5" stroke="#3B2314" stroke-width="2.5"/>
    <text x="60" y="102" font-size="11" font-weight="900" fill="#F59E0B" text-anchor="middle">★</text>
    <!-- Chubby ears -->
    <circle cx="30" cy="64" r="7.5" fill="#FFE0C8" stroke="#3B2314" stroke-width="2.5"/>
    <circle cx="90" cy="64" r="7.5" fill="#FFE0C8" stroke="#3B2314" stroke-width="2.5"/>
    <!-- Chubby round head -->
    <ellipse cx="60" cy="62" rx="30" ry="27" fill="#FFE7D1" stroke="#3B2314" stroke-width="3"/>
    <!-- Cute top curl -->
    <path d="M56 36 C50 22 68 18 66 32 C65 36 60 36 58 33" fill="none" stroke="#3B2314" stroke-width="4" stroke-linecap="round"/>
    <!-- Big innocent eyes -->
    <circle cx="47" cy="60" r="6" fill="#2A1810"/>
    <circle cx="73" cy="60" r="6" fill="#2A1810"/>
    <circle cx="45" cy="58" r="2.4" fill="#FFFFFF"/>
    <circle cx="71" cy="58" r="2.4" fill="#FFFFFF"/>
    <circle cx="49" cy="62.5" r="1.1" fill="#FFFFFF"/>
    <circle cx="75" cy="62.5" r="1.1" fill="#FFFFFF"/>
    <!-- Rosy cheeks -->
    <ellipse cx="38" cy="69" rx="6" ry="3.8" fill="#FF8A80" opacity="0.75"/>
    <ellipse cx="82" cy="69" rx="6" ry="3.8" fill="#FF8A80" opacity="0.75"/>
    <!-- Pacifier -->
    <ellipse cx="60" cy="75" rx="9" ry="7" fill="#FF7043" stroke="#3B2314" stroke-width="2.5"/>
    <circle cx="60" cy="75" r="4" fill="#FFD54F" stroke="#3B2314" stroke-width="2"/>
    <circle cx="60" cy="80" r="4.5" fill="none" stroke="#FFF8E1" stroke-width="2.5"/>
  </svg>`
};

export const COVER_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 300">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#38BDF8"/>
      <stop offset="55%" stop-color="#BAE6FD"/>
      <stop offset="100%" stop-color="#FEF3C7"/>
    </linearGradient>
    <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0284C7"/>
      <stop offset="100%" stop-color="#0369A1"/>
    </linearGradient>
    <linearGradient id="island" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#86EFAC"/>
      <stop offset="100%" stop-color="#22C55E"/>
    </linearGradient>
    <linearGradient id="goldCoin" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FEF08A"/>
      <stop offset="50%" stop-color="#F59E0B"/>
      <stop offset="100%" stop-color="#B45309"/>
    </linearGradient>
    <filter id="softShadow" x="-15%" y="-15%" width="130%" height="130%">
      <feDropShadow dx="0" dy="6" stdDeviation="5" flood-color="#1E3A5F" flood-opacity="0.28"/>
    </filter>
  </defs>
  <!-- Sky -->
  <rect width="640" height="300" fill="url(#sky)"/>
  <!-- Sunburst -->
  <circle cx="545" cy="58" r="36" fill="#FDE047" opacity="0.95"/>
  <circle cx="545" cy="58" r="48" fill="#FEF08A" opacity="0.35"/>
  <!-- Fluffy clouds -->
  <g fill="#FFFFFF" opacity="0.92">
    <ellipse cx="95" cy="56" rx="42" ry="18"/>
    <ellipse cx="122" cy="46" rx="28" ry="18"/>
    <ellipse cx="72" cy="52" rx="24" ry="14"/>
    <ellipse cx="385" cy="44" rx="34" ry="14"/>
    <ellipse cx="408" cy="36" rx="24" ry="14"/>
  </g>
  <!-- Ocean -->
  <path d="M0 195 Q160 182 320 195 T640 195 L640 300 L0 300 Z" fill="url(#sea)"/>
  <!-- Ocean sparkles -->
  <g stroke="#7DD3FC" stroke-width="2.5" stroke-linecap="round" opacity="0.55">
    <line x1="40" y1="245" x2="88" y2="245"/>
    <line x1="510" y1="262" x2="575" y2="262"/>
    <line x1="250" y1="278" x2="310" y2="278"/>
  </g>
  <!-- Main lush island -->
  <ellipse cx="320" cy="218" rx="265" ry="64" fill="#15803D"/>
  <ellipse cx="320" cy="208" rx="258" ry="58" fill="url(#island)" stroke="#166534" stroke-width="3"/>

  <!-- Iconic landmarks silhouette/illustrations -->
  <!-- Mt. Fuji (Left) -->
  <g transform="translate(95,120)">
    <polygon points="0,78 58,8 116,78" fill="#60A5FA" stroke="#1E3A8A" stroke-width="2.5"/>
    <polygon points="36,34 58,8 80,34 68,28 58,36 48,28" fill="#FFFFFF"/>
    <!-- Red Torii -->
    <rect x="44" y="64" width="4" height="18" fill="#DC2626"/>
    <rect x="68" y="64" width="4" height="18" fill="#DC2626"/>
    <path d="M37 64 Q58 58 79 64" stroke="#DC2626" stroke-width="5" fill="none"/>
    <line x1="42" y1="70" x2="74" y2="70" stroke="#DC2626" stroke-width="3"/>
  </g>

  <!-- Taipei 101 (Center-Left) -->
  <g transform="translate(245,48)" filter="url(#softShadow)">
    <rect x="28" y="0" width="4" height="24" fill="#0F766E"/>
    <polygon points="18,24 42,24 46,44 14,44" fill="#14B8A6" stroke="#115E59" stroke-width="2"/>
    <polygon points="16,44 44,44 48,66 12,66" fill="#2DD4BF" stroke="#115E59" stroke-width="2"/>
    <polygon points="14,66 46,66 50,90 10,90" fill="#14B8A6" stroke="#115E59" stroke-width="2"/>
    <polygon points="12,90 48,90 52,116 8,116" fill="#2DD4BF" stroke="#115E59" stroke-width="2"/>
    <rect x="12" y="116" width="36" height="34" fill="#0D9488" stroke="#115E59" stroke-width="2"/>
    <!-- Windows -->
    <g fill="#FEF08A" opacity="0.85">
      <rect x="22" y="50" width="6" height="8"/><rect x="32" y="50" width="6" height="8"/>
      <rect x="20" y="72" width="7" height="9"/><rect x="33" y="72" width="7" height="9"/>
      <rect x="18" y="96" width="8" height="10"/><rect x="34" y="96" width="8" height="10"/>
    </g>
  </g>

  <!-- Pagoda / Temple (Center-Right) -->
  <g transform="translate(345,105)" filter="url(#softShadow)">
    <rect x="20" y="55" width="46" height="36" fill="#FEF3C7" stroke="#92400E" stroke-width="2"/>
    <path d="M8 58 Q43 38 78 58 Z" fill="#DC2626" stroke="#7F1D1D" stroke-width="2"/>
    <rect x="27" y="34" width="32" height="18" fill="#FEF3C7" stroke="#92400E" stroke-width="2"/>
    <path d="M16 37 Q43 20 70 37 Z" fill="#DC2626" stroke="#7F1D1D" stroke-width="2"/>
    <rect x="38" y="68" width="10" height="23" rx="3" fill="#B45309"/>
  </g>

  <!-- Modern Skyscraper / Golden Bridge (Right) -->
  <g transform="translate(455,98)" filter="url(#softShadow)">
    <rect x="12" y="25" width="34" height="72" rx="4" fill="#F97316" stroke="#9A3412" stroke-width="2.5"/>
    <rect x="44" y="42" width="28" height="55" rx="4" fill="#FACC15" stroke="#A16207" stroke-width="2.5"/>
    <g fill="#FFFBEB">
      <rect x="19" y="34" width="7" height="8"/><rect x="32" y="34" width="7" height="8"/>
      <rect x="19" y="48" width="7" height="8"/><rect x="32" y="48" width="7" height="8"/>
      <rect x="19" y="62" width="7" height="8"/><rect x="32" y="62" width="7" height="8"/>
      <rect x="50" y="50" width="6" height="7"/><rect x="60" y="50" width="6" height="7"/>
      <rect x="50" y="64" width="6" height="7"/><rect x="60" y="64" width="6" height="7"/>
    </g>
  </g>

  <!-- Winding Game Board Road Tiles -->
  <g filter="url(#softShadow)">
    <ellipse cx="320" cy="215" rx="212" ry="38" fill="none" stroke="#FEF9C3" stroke-width="26"/>
    <ellipse cx="320" cy="215" rx="212" ry="38" fill="none" stroke="#F59E0B" stroke-width="26" stroke-dasharray="28 10"/>
    <ellipse cx="320" cy="215" rx="212" ry="38" fill="none" stroke="#FFFBEB" stroke-width="19" stroke-dasharray="24 14"/>
  </g>

  <!-- Glossy 3D Dice (Left foreground) -->
  <g transform="translate(95,212) rotate(-14)" filter="url(#softShadow)">
    <rect x="0" y="0" width="54" height="54" rx="13" fill="#FFFDF7" stroke="#B91C1C" stroke-width="3.5"/>
    <circle cx="15" cy="15" r="5" fill="#DC2626"/>
    <circle cx="39" cy="15" r="5" fill="#DC2626"/>
    <circle cx="27" cy="27" r="5.5" fill="#F59E0B"/>
    <circle cx="15" cy="39" r="5" fill="#DC2626"/>
    <circle cx="39" cy="39" r="5" fill="#DC2626"/>
  </g>

  <!-- Second Dice (Right foreground) -->
  <g transform="translate(490,210) rotate(12)" filter="url(#softShadow)">
    <rect x="0" y="0" width="50" height="50" rx="12" fill="#FFFDF7" stroke="#1D4ED8" stroke-width="3.5"/>
    <circle cx="25" cy="25" r="8" fill="#DC2626"/>
  </g>

  <!-- Floating Gold Coins -->
  <g filter="url(#softShadow)">
    <circle cx="176" cy="242" r="16" fill="url(#goldCoin)" stroke="#92400E" stroke-width="2.5"/>
    <rect x="171" y="237" width="10" height="10" fill="#FEF9C3" stroke="#92400E" stroke-width="1.5"/>
    <circle cx="445" cy="246" r="14" fill="url(#goldCoin)" stroke="#92400E" stroke-width="2.5"/>
    <rect x="441" y="242" width="8" height="8" fill="#FEF9C3" stroke="#92400E" stroke-width="1.5"/>
    <circle cx="320" cy="256" r="18" fill="url(#goldCoin)" stroke="#92400E" stroke-width="2.5"/>
    <text x="320" y="263" font-size="18" font-weight="900" fill="#78350F" text-anchor="middle">$</text>
  </g>

  <!-- Sparkles -->
  <g fill="#FEF08A">
    <polygon points="210,75 213,83 221,86 213,89 210,97 207,89 199,86 207,83"/>
    <polygon points="440,68 442,74 448,76 442,78 440,84 438,78 432,76 438,74"/>
  </g>
</svg>`;

const avatarImageCache = {};

export function getCharDataUri(charId) {
  const svg = CHAR_SVGS[charId] || CHAR_SVGS.atu;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

export function getCharImage(charId) {
  if (!avatarImageCache[charId]) {
    const img = new Image();
    img.src = getCharDataUri(charId);
    avatarImageCache[charId] = img;
  }
  return avatarImageCache[charId];
}

export function preloadArt() {
  Object.keys(CHAR_SVGS).forEach(getCharImage);
}
