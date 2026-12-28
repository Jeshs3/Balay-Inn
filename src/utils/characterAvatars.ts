// Vector Character Avatars for BalayInn profiles
// Playful, modern character avatars for students, young professionals, hosts, and explorers.

export interface CharacterAvatarInfo {
  id: string;
  name: string;
  tag: string;
  bgColor: string;
  svgDataUri: string;
}

export const CHARACTER_AVATARS: CharacterAvatarInfo[] = [
  {
    id: 'student-maria',
    name: 'Maria (Student)',
    tag: 'Cebu Tech Student',
    bgColor: '#10B981',
    svgDataUri: `data:image/svg+xml;utf8,${encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
        <circle cx="50" cy="50" r="48" fill="#D1FAE5" stroke="#10B981" stroke-width="3"/>
        <!-- Hair Back -->
        <path d="M25 45 C20 65 25 80 32 88 C32 88 50 92 68 88 C75 80 80 65 75 45 Z" fill="#2D3748"/>
        <!-- Head -->
        <ellipse cx="50" cy="52" rx="22" ry="24" fill="#FBD38D"/>
        <!-- Hair Front -->
        <path d="M26 44 C34 26 66 26 74 44 C66 38 56 36 50 38 C44 36 34 38 26 44 Z" fill="#2D3748"/>
        <!-- Headband -->
        <path d="M28 39 Q50 30 72 39" stroke="#059669" stroke-width="4" fill="none" stroke-linecap="round"/>
        <!-- Eyes & Glasses -->
        <circle cx="42" cy="52" r="6" fill="none" stroke="#065F46" stroke-width="2.5"/>
        <circle cx="58" cy="52" r="6" fill="none" stroke="#065F46" stroke-width="2.5"/>
        <line x1="48" y1="52" x2="52" y2="52" stroke="#065F46" stroke-width="2.5"/>
        <circle cx="42" cy="52" r="2.5" fill="#1A202C"/>
        <circle cx="58" cy="52" r="2.5" fill="#1A202C"/>
        <!-- Cheeks -->
        <circle cx="36" cy="58" r="3.5" fill="#FEB2B2" opacity="0.6"/>
        <circle cx="64" cy="58" r="3.5" fill="#FEB2B2" opacity="0.6"/>
        <!-- Smile -->
        <path d="M44 62 Q50 67 56 62" stroke="#C53030" stroke-width="2.5" fill="none" stroke-linecap="round"/>
        <!-- Collar -->
        <path d="M35 84 L50 78 L65 84 L50 96 Z" fill="#047857"/>
      </svg>
    `)}`,
  },
  {
    id: 'host-carlos',
    name: 'Carlos (Host)',
    tag: 'Property Manager',
    bgColor: '#3B82F6',
    svgDataUri: `data:image/svg+xml;utf8,${encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
        <circle cx="50" cy="50" r="48" fill="#DBEAFE" stroke="#3B82F6" stroke-width="3"/>
        <!-- Shoulders/Collar -->
        <path d="M22 88 C25 74 38 72 50 72 C62 72 75 74 78 88 Z" fill="#1E40AF"/>
        <path d="M42 72 L50 82 L58 72 Z" fill="#FFFFFF"/>
        <!-- Head -->
        <ellipse cx="50" cy="48" rx="21" ry="23" fill="#ECC94B"/>
        <!-- Hair Side-part -->
        <path d="M29 44 C28 28 55 24 71 35 C73 40 70 42 66 43 C56 32 38 35 29 44 Z" fill="#1A202C"/>
        <!-- Eyes -->
        <circle cx="43" cy="48" r="2.5" fill="#1A202C"/>
        <circle cx="57" cy="48" r="2.5" fill="#1A202C"/>
        <!-- Eyebrows -->
        <path d="M39 42 Q43 40 47 42" stroke="#1A202C" stroke-width="2" fill="none" stroke-linecap="round"/>
        <path d="M53 42 Q57 40 61 42" stroke="#1A202C" stroke-width="2" fill="none" stroke-linecap="round"/>
        <!-- Friendly Mustache & Smile -->
        <path d="M44 57 Q50 54 56 57" stroke="#1A202C" stroke-width="3" fill="none" stroke-linecap="round"/>
        <path d="M45 61 Q50 66 55 61" stroke="#C53030" stroke-width="2" fill="none" stroke-linecap="round"/>
      </svg>
    `)}`,
  },
  {
    id: 'techie-neo',
    name: 'Neo (Techie)',
    tag: 'Remote Worker',
    bgColor: '#8B5CF6',
    svgDataUri: `data:image/svg+xml;utf8,${encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
        <circle cx="50" cy="50" r="48" fill="#EDE9FE" stroke="#8B5CF6" stroke-width="3"/>
        <!-- Beanie & Hair -->
        <path d="M28 42 C30 25 70 25 72 42 Z" fill="#6D28D9"/>
        <rect x="26" y="38" width="48" height="7" rx="3" fill="#5B21B6"/>
        <!-- Head -->
        <ellipse cx="50" cy="54" rx="20" ry="21" fill="#F6AD55"/>
        <!-- Headphones -->
        <path d="M22 52 C22 30 78 30 78 52" stroke="#4C1D95" stroke-width="5" fill="none"/>
        <rect x="18" y="47" width="8" height="14" rx="4" fill="#7C3AED"/>
        <rect x="74" y="47" width="8" height="14" rx="4" fill="#7C3AED"/>
        <!-- Eyes with cool shades/glasses -->
        <rect x="36" y="49" width="11" height="7" rx="2" fill="#1E1B4B"/>
        <rect x="53" y="49" width="11" height="7" rx="2" fill="#1E1B4B"/>
        <line x1="47" y1="52" x2="53" y2="52" stroke="#1E1B4B" stroke-width="2"/>
        <!-- Smirk -->
        <path d="M46 63 Q52 66 56 62" stroke="#991B1B" stroke-width="2" fill="none" stroke-linecap="round"/>
        <!-- Hoodie -->
        <path d="M26 86 C28 75 40 73 50 73 C60 73 72 75 74 86 Z" fill="#4C1D95"/>
      </svg>
    `)}`,
  },
  {
    id: 'cat-bubu',
    name: 'Bubu (Mascot)',
    tag: 'Boarding House Cat',
    bgColor: '#F59E0B',
    svgDataUri: `data:image/svg+xml;utf8,${encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
        <circle cx="50" cy="50" r="48" fill="#FEF3C7" stroke="#F59E0B" stroke-width="3"/>
        <!-- Cat Ears -->
        <polygon points="26,45 35,22 47,38" fill="#F59E0B"/>
        <polygon points="30,42 36,27 44,38" fill="#FDE68A"/>
        <polygon points="74,45 65,22 53,38" fill="#F59E0B"/>
        <polygon points="70,42 64,27 56,38" fill="#FDE68A"/>
        <!-- Head -->
        <ellipse cx="50" cy="55" rx="24" ry="21" fill="#FBBF24"/>
        <!-- Eyes -->
        <ellipse cx="40" cy="52" rx="4" ry="5" fill="#1F2937"/>
        <circle cx="39" cy="50" r="1.5" fill="#FFFFFF"/>
        <ellipse cx="60" cy="52" rx="4" ry="5" fill="#1F2937"/>
        <circle cx="59" cy="50" r="1.5" fill="#FFFFFF"/>
        <!-- Cheeks -->
        <circle cx="32" cy="58" r="4" fill="#F87171" opacity="0.6"/>
        <circle cx="68" cy="58" r="4" fill="#F87171" opacity="0.6"/>
        <!-- Nose & Mouth -->
        <polygon points="48,58 52,58 50,61" fill="#EF4444"/>
        <path d="M45 63 Q50 67 50 62 Q50 67 55 63" stroke="#78350F" stroke-width="2" fill="none" stroke-linecap="round"/>
        <!-- Whiskers -->
        <line x1="22" y1="54" x2="34" y2="56" stroke="#78350F" stroke-width="1.8"/>
        <line x1="22" y1="62" x2="33" y2="60" stroke="#78350F" stroke-width="1.8"/>
        <line x1="78" y1="54" x2="66" y2="56" stroke="#78350F" stroke-width="1.8"/>
        <line x1="78" y1="62" x2="67" y2="60" stroke="#78350F" stroke-width="1.8"/>
        <!-- Bell Collar -->
        <path d="M35 73 Q50 78 65 73" stroke="#DC2626" stroke-width="4" fill="none"/>
        <circle cx="50" cy="77" r="3.5" fill="#F59E0B" stroke="#B45309" stroke-width="1"/>
      </svg>
    `)}`,
  },
  {
    id: 'traveler-sam',
    name: 'Sam (Explorer)',
    tag: 'Island Backpacker',
    bgColor: '#EC4899',
    svgDataUri: `data:image/svg+xml;utf8,${encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
        <circle cx="50" cy="50" r="48" fill="#FCE7F3" stroke="#EC4899" stroke-width="3"/>
        <!-- Cap with visor -->
        <path d="M26 40 C28 26 72 26 74 40 Z" fill="#DB2777"/>
        <path d="M24 38 Q50 32 76 38 Q82 44 76 44 Q50 37 24 44 Z" fill="#BE185D"/>
        <!-- Head -->
        <ellipse cx="50" cy="53" rx="20" ry="21" fill="#FBD38D"/>
        <!-- Eyes -->
        <circle cx="43" cy="52" r="2.5" fill="#1F2937"/>
        <circle cx="57" cy="52" r="2.5" fill="#1F2937"/>
        <!-- Cheeks -->
        <circle cx="37" cy="58" r="3" fill="#FB7185" opacity="0.6"/>
        <circle cx="63" cy="58" r="3" fill="#FB7185" opacity="0.6"/>
        <!-- Big Smile -->
        <path d="M43 62 Q50 68 57 62" stroke="#9F1239" stroke-width="2.5" fill="none" stroke-linecap="round"/>
        <!-- Shirt & Straps -->
        <path d="M26 84 C28 74 40 72 50 72 C60 72 72 74 74 84 Z" fill="#BE185D"/>
        <line x1="36" y1="73" x2="34" y2="86" stroke="#9D174D" stroke-width="4"/>
        <line x1="64" y1="73" x2="66" y2="86" stroke="#9D174D" stroke-width="4"/>
      </svg>
    `)}`,
  },
  {
    id: 'creative-ava',
    name: 'Ava (Artist)',
    tag: 'Design & Architecture',
    bgColor: '#14B8A6',
    svgDataUri: `data:image/svg+xml;utf8,${encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
        <circle cx="50" cy="50" r="48" fill="#CCFBF1" stroke="#14B8A6" stroke-width="3"/>
        <!-- Beret -->
        <ellipse cx="50" cy="34" rx="26" ry="12" fill="#0F766E"/>
        <circle cx="50" cy="22" r="2.5" fill="#0F766E"/>
        <!-- Hair -->
        <path d="M26 44 C24 64 26 80 32 86 C32 86 50 90 68 86 C74 80 76 64 74 44 Z" fill="#92400E"/>
        <!-- Head -->
        <ellipse cx="50" cy="52" rx="21" ry="22" fill="#FED7AA"/>
        <!-- Eyes -->
        <circle cx="42" cy="51" r="2.5" fill="#1F2937"/>
        <circle cx="58" cy="51" r="2.5" fill="#1F2937"/>
        <path d="M38 46 Q43 44 47 46" stroke="#78350F" stroke-width="2" fill="none"/>
        <path d="M53 46 Q57 44 62 46" stroke="#78350F" stroke-width="2" fill="none"/>
        <!-- Smile -->
        <path d="M45 61 Q50 66 55 61" stroke="#991B1B" stroke-width="2" fill="none" stroke-linecap="round"/>
        <!-- Striped Turtleneck -->
        <path d="M28 84 C30 74 40 73 50 73 C60 73 70 74 72 84 Z" fill="#0D9488"/>
        <line x1="32" y1="77" x2="68" y2="77" stroke="#FFFFFF" stroke-width="2"/>
        <line x1="30" y1="82" x2="70" y2="82" stroke="#FFFFFF" stroke-width="2"/>
      </svg>
    `)}`,
  },
  {
    id: 'officer-admin',
    name: 'Admin Team',
    tag: 'Verification Officer',
    bgColor: '#4682B4',
    svgDataUri: `data:image/svg+xml;utf8,${encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
        <circle cx="50" cy="50" r="48" fill="#DCFCE7" stroke="#4682B4" stroke-width="3"/>
        <!-- Cap with badge -->
        <path d="M26 38 C28 26 72 26 74 38 Z" fill="#1B365D"/>
        <polygon points="50,28 53,33 47,33" fill="#FACC15"/>
        <rect x="23" y="37" width="54" height="6" rx="2" fill="#0D2417"/>
        <!-- Head -->
        <ellipse cx="50" cy="53" rx="20" ry="22" fill="#FDE68A"/>
        <!-- Confident Eyes -->
        <circle cx="43" cy="52" r="2.5" fill="#1B365D"/>
        <circle cx="57" cy="52" r="2.5" fill="#1B365D"/>
        <!-- Confident Smile -->
        <path d="M45 62 Q50 66 55 62" stroke="#1B365D" stroke-width="2.5" fill="none" stroke-linecap="round"/>
        <!-- Uniform & Shield Badge -->
        <path d="M25 86 C27 75 38 73 50 73 C62 73 73 75 75 86 Z" fill="#1B365D"/>
        <polygon points="50,75 56,77 54,84 50,87 46,84 44,77" fill="#5B9BD5"/>
      </svg>
    `)}`,
  },
  {
    id: 'zen-traveler',
    name: 'Kai (Visayas Nomad)',
    tag: 'Digital Nomad',
    bgColor: '#0284C7',
    svgDataUri: `data:image/svg+xml;utf8,${encodeURIComponent(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
        <circle cx="50" cy="50" r="48" fill="#E0F2FE" stroke="#0284C7" stroke-width="3"/>
        <!-- Topknot / Bun -->
        <circle cx="50" cy="24" r="7" fill="#1E293B"/>
        <!-- Head -->
        <ellipse cx="50" cy="50" rx="21" ry="23" fill="#FBCFE8"/>
        <!-- Hair Strands -->
        <path d="M28 44 C34 32 66 32 72 44 Z" fill="#1E293B"/>
        <!-- Relaxed eyes -->
        <path d="M40 50 Q43 47 46 50" stroke="#1E293B" stroke-width="2.5" fill="none" stroke-linecap="round"/>
        <path d="M54 50 Q57 47 60 50" stroke="#1E293B" stroke-width="2.5" fill="none" stroke-linecap="round"/>
        <!-- Gentle smile -->
        <path d="M46 60 Q50 64 54 60" stroke="#9D174D" stroke-width="2" fill="none" stroke-linecap="round"/>
        <!-- Linen Shirt -->
        <path d="M26 86 C28 75 40 73 50 73 C60 73 72 75 74 86 Z" fill="#0369A1"/>
      </svg>
    `)}`,
  },
];

/**
 * Returns character avatar info matching the ID, or fallback to the student avatar.
 */
export function getCharacterAvatar(idOrUrl?: string): CharacterAvatarInfo {
  if (!idOrUrl) return CHARACTER_AVATARS[0];
  const found = CHARACTER_AVATARS.find(c => c.id === idOrUrl || idOrUrl.includes(c.id));
  if (found) return found;
  // If id contains 'host', give host avatar
  if (idOrUrl.includes('host') || idOrUrl.includes('carlos')) return CHARACTER_AVATARS[1];
  // If id contains 'admin', give admin avatar
  if (idOrUrl.includes('admin')) return CHARACTER_AVATARS[6];
  return CHARACTER_AVATARS[0];
}

/**
 * Returns true if the avatar string is a real uploaded photo URL rather than a built-in SVG preset.
 */
export function isCustomPhotoUrl(avatar?: string): boolean {
  if (!avatar) return false;
  const trimmed = avatar.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('data:image/svg')) return false;
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('data:image/') ||
    trimmed.startsWith('blob:')
  );
}

/**
 * Returns a safe image URL for the given user's avatar (supports Supabase Storage URLs,
 * OAuth photo URLs, base64 image data URLs, and built-in character SVG presets).
 */
export function getAvatarUrl(avatar?: string, role?: string): string {
  const trimmed = (avatar || '').trim();
  if (
    trimmed &&
    (trimmed.startsWith('https://') ||
      trimmed.startsWith('http://') ||
      trimmed.startsWith('data:image/') ||
      trimmed.startsWith('blob:'))
  ) {
    return trimmed;
  }
  if (trimmed && CHARACTER_AVATARS.some(c => c.id === trimmed)) {
    return getCharacterAvatar(trimmed).svgDataUri;
  }
  if (role === 'host') return CHARACTER_AVATARS[1].svgDataUri;
  if (role === 'admin') return CHARACTER_AVATARS[6].svgDataUri;
  return CHARACTER_AVATARS[0].svgDataUri;
}
