const fs = require('fs');
const path = require('path');

const productsDir = path.join(__dirname, '../public/products');
const assetsDir = path.join(__dirname, '../public/assets');

if (!fs.existsSync(productsDir)) fs.mkdirSync(productsDir, { recursive: true });
if (!fs.existsSync(assetsDir)) fs.mkdirSync(assetsDir, { recursive: true });

// SVG Generator Helper with editorial aesthetic (#F0EFED background, soft shadows, handmade crochet motifs)
function wrapSvg(content, width = 800, height = 800) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" height="100%">
  <defs>
    <radialGradient id="neutralBg" cx="50%" cy="45%" r="60%">
      <stop offset="0%" stop-color="#FBFBF9" />
      <stop offset="70%" stop-color="#F0EFED" />
      <stop offset="100%" stop-color="#E8E6E3" />
    </radialGradient>
    <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="16" stdDeviation="24" flood-color="#252421" flood-opacity="0.08" />
    </filter>
    <filter id="delicateShadow" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="8" stdDeviation="12" flood-color="#252421" flood-opacity="0.06" />
    </filter>
    <pattern id="stitchTexture" width="16" height="16" patternUnits="userSpaceOnUse">
      <path d="M 0 8 Q 4 4 8 8 T 16 8" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="1.5" stroke-linecap="round" />
    </pattern>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#neutralBg)" />
  ${content}
</svg>`;
}

// 1. Forever Rose Bouquet
const roseBouquetSvg = wrapSvg(`
  <g transform="translate(400, 420)" filter="url(#softShadow)">
    <!-- Bouquet Wrapping Paper -->
    <path d="M -160 120 L -60 300 Q 0 320 60 300 L 160 120 Q 200 -100 0 -120 Q -200 -100 -160 120 Z" fill="#E6DFC8" stroke="#D4CCB4" stroke-width="2" />
    <path d="M -90 140 L 0 310 L 90 140 Z" fill="#DDD5BD" opacity="0.6" />
    
    <!-- Ribbons & Yarn Bow -->
    <path d="M -30 200 Q 0 220 30 200 Q 60 250 10 270 Q 0 200 -30 200 Z" fill="#B51F2A" />
    <path d="M 30 200 Q 0 220 -30 200 Q -60 250 -10 270 Q 0 200 30 200 Z" fill="#B51F2A" />
    <circle cx="0" cy="205" r="12" fill="#8E141E" />
    
    <!-- Crochet Leaves -->
    <path d="M -130 -40 Q -180 -100 -120 -130 Q -80 -90 -130 -40 Z" fill="#6A8060" />
    <path d="M 130 -40 Q 180 -100 120 -130 Q 80 -90 130 -40 Z" fill="#6A8060" />
    <path d="M 0 -180 Q 40 -230 0 -250 Q -40 -230 0 -180 Z" fill="#5F7555" />

    <!-- Roses in Handcrafted Crochet Petals -->
    <!-- Center Grand Rose -->
    <g transform="translate(0, -60)">
      <circle cx="0" cy="0" r="75" fill="#B51F2A" />
      <path d="M -60 0 C -60 -40, -30 -65, 0 -65 C 30 -65, 60 -40, 60 0 C 60 40, 30 65, 0 65 C -30 65, -60 40, -60 0" fill="#9C1822" />
      <path d="M -40 -10 Q 0 -50 40 -10 Q 20 40 -40 -10" fill="#B51F2A" stroke="#7A111A" stroke-width="3" />
      <path d="M -25 0 Q 0 -25 25 0 Q 10 25 -25 0" fill="#C92A36" />
      <circle cx="0" cy="0" r="12" fill="#7A111A" />
    </g>

    <!-- Top Left Rose -->
    <g transform="translate(-75, -130)">
      <circle cx="0" cy="0" r="55" fill="#9C1822" />
      <path d="M -35 -10 Q 0 -40 35 -10 Q 10 35 -35 -10" fill="#B51F2A" stroke="#7A111A" stroke-width="2" />
      <circle cx="0" cy="0" r="10" fill="#7A111A" />
    </g>

    <!-- Top Right Rose -->
    <g transform="translate(75, -130)">
      <circle cx="0" cy="0" r="55" fill="#B51F2A" />
      <path d="M -35 -10 Q 0 -40 35 -10 Q 10 35 -35 -10" fill="#C92A36" stroke="#9C1822" stroke-width="2" />
      <circle cx="0" cy="0" r="10" fill="#7A111A" />
    </g>

    <!-- Left Rose -->
    <g transform="translate(-100, -20)">
      <circle cx="0" cy="0" r="50" fill="#C92A36" />
      <path d="M -30 0 Q 0 -30 30 0 Q 10 30 -30 0" fill="#B51F2A" stroke="#7A111A" stroke-width="2" />
    </g>

    <!-- Right Rose -->
    <g transform="translate(100, -20)">
      <circle cx="0" cy="0" r="50" fill="#9C1822" />
      <path d="M -30 0 Q 0 -30 30 0 Q 10 30 -30 0" fill="#B51F2A" stroke="#7A111A" stroke-width="2" />
    </g>
    
    <!-- Subtle Stitches Overlay -->
    <circle cx="0" cy="-60" r="70" fill="url(#stitchTexture)" />
  </g>
`);

// 2. Pastel Mixed Bouquet
const pastelBouquetSvg = wrapSvg(`
  <g transform="translate(400, 420)" filter="url(#softShadow)">
    <!-- Kraft Wrapping -->
    <path d="M -150 100 L -50 310 Q 0 325 50 310 L 150 100 Q 190 -110 0 -130 Q -190 -110 -150 100 Z" fill="#F4EADB" stroke="#E3D7C4" stroke-width="2" />
    <path d="M -15 220 L 0 310 L 15 220 Z" fill="#E8DEC9" />
    <!-- Twine Bow -->
    <ellipse cx="0" cy="210" rx="15" ry="10" fill="#C2B299" />
    
    <!-- Lavender Blossom Sprig -->
    <g transform="translate(-80, -160)">
      <circle cx="0" cy="0" r="18" fill="#B8A7D9" />
      <circle cx="10" cy="-20" r="16" fill="#CBBDE6" />
      <circle cx="-10" cy="-25" r="16" fill="#A894D0" />
      <circle cx="0" cy="-45" r="14" fill="#B8A7D9" />
    </g>

    <!-- Daisy (Center) -->
    <g transform="translate(0, -60)">
      <g stroke="#E8E5DF" stroke-width="2">
        <ellipse cx="0" cy="-45" rx="14" ry="24" fill="#FAF9F5" />
        <ellipse cx="32" cy="-32" rx="14" ry="24" transform="rotate(45 32 -32)" fill="#FAF9F5" />
        <ellipse cx="45" cy="0" rx="24" ry="14" fill="#FAF9F5" />
        <ellipse cx="32" cy="32" rx="14" ry="24" transform="rotate(-45 32 32)" fill="#FAF9F5" />
        <ellipse cx="0" cy="45" rx="14" ry="24" fill="#FAF9F5" />
        <ellipse cx="-32" cy="32" rx="14" ry="24" transform="rotate(45 -32 32)" fill="#FAF9F5" />
        <ellipse cx="-45" cy="0" rx="24" ry="14" fill="#FAF9F5" />
        <ellipse cx="-32" cy="-32" rx="14" ry="24" transform="rotate(-45 -32 -32)" fill="#FAF9F5" />
      </g>
      <circle cx="0" cy="0" r="26" fill="#E8B84B" stroke="#D19E30" stroke-width="2" />
    </g>

    <!-- Blush Pink Peony (Right) -->
    <g transform="translate(80, -80)">
      <circle cx="0" cy="0" r="55" fill="#E8A598" />
      <circle cx="0" cy="-5" r="42" fill="#F4BCB2" stroke="#D68B7D" stroke-width="2" />
      <circle cx="0" cy="-8" r="28" fill="#F8CFC7" />
    </g>

    <!-- Baby Blue Hydrangea Cluster (Left) -->
    <g transform="translate(-80, -40)">
      <circle cx="-15" cy="-15" r="20" fill="#9BB7D4" />
      <circle cx="15" cy="-15" r="22" fill="#B0C8E0" />
      <circle cx="0" cy="15" r="22" fill="#89A8C7" />
    </g>
  </g>
`);

// 3. Individually Wrapped Flower (Solitary Tulip / Sunflower)
const singleFlowerSvg = wrapSvg(`
  <g transform="translate(400, 420)" filter="url(#softShadow)">
    <!-- Cellophane Cone Sleeve -->
    <path d="M -80 0 L -25 320 Q 0 330 25 320 L 80 0 Q 110 -140 0 -160 Q -110 -140 -80 0 Z" fill="rgba(255,255,255,0.7)" stroke="#E0DDD7" stroke-width="2" />
    <!-- Jute String -->
    <rect x="-30" y="180" width="60" height="8" rx="4" fill="#C2B299" />
    <path d="M 0 188 Q 30 230 40 280" fill="none" stroke="#C2B299" stroke-width="3" />
    
    <!-- Crochet Green Stem -->
    <path d="M 0 180 L 0 -40" stroke="#5D7353" stroke-width="10" stroke-linecap="round" />
    <path d="M 0 40 Q 40 20 50 -20 Q 20 -20 0 10" fill="#6A8060" />

    <!-- Peach Tulip Head -->
    <g transform="translate(0, -90)">
      <!-- Back Petal -->
      <ellipse cx="0" cy="-10" rx="45" ry="65" fill="#DE7A68" />
      <!-- Left Petal -->
      <path d="M -45 10 C -55 -40, -20 -70, 0 -80 C -10 -40, -10 10, -45 10 Z" fill="#E88C7D" stroke="#C86754" stroke-width="2" />
      <!-- Right Petal -->
      <path d="M 45 10 C 55 -40, 20 -70, 0 -80 C 10 -40, 10 10, 45 10 Z" fill="#F09E90" stroke="#C86754" stroke-width="2" />
      <!-- Center Front Petal -->
      <ellipse cx="0" cy="5" rx="35" ry="55" fill="#F4ABA0" />
    </g>
  </g>
`);

// 4. Crochet Bag Charm (Strawberry & Daisy Charm with Brass Clasp)
const bagCharmSvg = wrapSvg(`
  <g transform="translate(400, 380)" filter="url(#softShadow)">
    <!-- Antique Brass Clasp & Ring -->
    <circle cx="0" cy="-220" r="30" fill="none" stroke="#B89758" stroke-width="8" />
    <rect x="-8" y="-190" width="16" height="35" rx="4" fill="#9E7F42" />
    <circle cx="0" cy="-150" r="16" fill="none" stroke="#B89758" stroke-width="5" />
    
    <!-- Braided Cord -->
    <path d="M 0 -134 Q 10 -80 0 -30" fill="none" stroke="#6E6B65" stroke-width="6" stroke-dasharray="4,4" />

    <!-- Cute Red Crochet Strawberry -->
    <g transform="translate(-25, 60)">
      <path d="M -50 -40 C -60 40, -20 90, 0 110 C 20 90, 60 40, 50 -40 C 35 -60, -35 -60, -50 -40 Z" fill="#B51F2A" stroke="#8E141E" stroke-width="3" />
      <!-- Strawberry Seeds (French Knots) -->
      <circle cx="-20" cy="-10" r="3.5" fill="#FFEAA7" />
      <circle cx="15" cy="-15" r="3.5" fill="#FFEAA7" />
      <circle cx="-5" cy="15" r="3.5" fill="#FFEAA7" />
      <circle cx="22" cy="30" r="3.5" fill="#FFEAA7" />
      <circle cx="-18" cy="45" r="3.5" fill="#FFEAA7" />
      <circle cx="5" cy="70" r="3.5" fill="#FFEAA7" />
      <!-- Calyx Leaf Cap -->
      <path d="M 0 -55 Q -30 -40 -40 -30 Q -20 -60 0 -60 Q 20 -60 40 -30 Q 30 -40 0 -55 Z" fill="#5F7555" />
    </g>

    <!-- Mini Daisy Dangling Charm -->
    <g transform="translate(65, 0)">
      <path d="M -30 -80 L 0 -20" stroke="#B89758" stroke-width="3" stroke-dasharray="3,3" />
      <circle cx="0" cy="0" r="32" fill="#FFFFFF" stroke="#E5E2DC" stroke-width="2" />
      <circle cx="0" cy="0" r="14" fill="#E8B84B" />
    </g>
  </g>
`);

// 5. Mini Animal Plushie (Fawn Honey Bear)
const animalPlushieSvg = wrapSvg(`
  <g transform="translate(400, 420)" filter="url(#softShadow)">
    <!-- Ears -->
    <circle cx="-75" cy="-115" r="35" fill="#C29668" stroke="#A87B4E" stroke-width="3" />
    <circle cx="-75" cy="-115" r="20" fill="#E6CDB2" />
    <circle cx="75" cy="-115" r="35" fill="#C29668" stroke="#A87B4E" stroke-width="3" />
    <circle cx="75" cy="-115" r="20" fill="#E6CDB2" />

    <!-- Body -->
    <ellipse cx="0" cy="80" rx="95" ry="110" fill="#C29668" stroke="#A87B4E" stroke-width="4" />
    <!-- Tummy Patch -->
    <ellipse cx="0" cy="90" rx="60" ry="70" fill="#EBD8C3" />

    <!-- Feet -->
    <ellipse cx="-65" cy="175" rx="35" ry="25" fill="#A87B4E" />
    <ellipse cx="65" cy="175" rx="35" ry="25" fill="#A87B4E" />

    <!-- Arms -->
    <ellipse cx="-90" cy="60" rx="25" ry="40" transform="rotate(25 -90 60)" fill="#C29668" stroke="#A87B4E" stroke-width="3" />
    <ellipse cx="90" cy="60" rx="25" ry="40" transform="rotate(-25 90 60)" fill="#C29668" stroke="#A87B4E" stroke-width="3" />

    <!-- Head -->
    <circle cx="0" cy="-40" r="95" fill="#C29668" stroke="#A87B4E" stroke-width="4" />
    
    <!-- Snout -->
    <ellipse cx="0" cy="-20" rx="42" ry="32" fill="#EBD8C3" />
    <ellipse cx="0" cy="-30" rx="14" ry="10" fill="#252421" />
    <path d="M 0 -20 L 0 -10 Q -10 -5 -15 -10 M 0 -10 Q 10 -5 15 -10" fill="none" stroke="#252421" stroke-width="3" stroke-linecap="round" />

    <!-- Safety Bead Eyes with Sparkle -->
    <circle cx="-42" cy="-55" r="9" fill="#1C1B1A" />
    <circle cx="-40" cy="-57" r="3" fill="#FFFFFF" />
    <circle cx="42" cy="-55" r="9" fill="#1C1B1A" />
    <circle cx="44" cy="-57" r="3" fill="#FFFFFF" />

    <!-- Pink Cheeks -->
    <ellipse cx="-58" cy="-25" rx="14" ry="9" fill="#E89688" opacity="0.6" />
    <ellipse cx="58" cy="-25" rx="14" ry="9" fill="#E89688" opacity="0.6" />

    <!-- Cozy Red Scarf -->
    <path d="M -75 25 Q 0 45 75 25 Q 50 65 0 60 Q -50 65 -75 25 Z" fill="#B51F2A" stroke="#8E141E" stroke-width="2" />
    <rect x="25" y="45" width="22" height="55" rx="4" fill="#B51F2A" />
  </g>
`);

// 6. Emotional Support Companion (Sprout / Potato with sign)
const companionSvg = wrapSvg(`
  <g transform="translate(400, 420)" filter="url(#softShadow)">
    <!-- Potato Body -->
    <path d="M -90 -40 C -110 50, -80 130, 0 140 C 80 130, 110 50, 90 -40 C 75 -120, -75 -120, -90 -40 Z" fill="#D2A679" stroke="#B88A58" stroke-width="4" />

    <!-- Sprout on Head -->
    <path d="M 0 -115 Q -10 -150 -35 -160 Q -15 -140 0 -125 Q 15 -140 35 -160 Q 10 -150 0 -115" fill="#6A8060" stroke="#4F6346" stroke-width="2" />

    <!-- Eyes & Rosy Cheeks -->
    <circle cx="-35" cy="-35" r="7" fill="#252421" />
    <circle cx="-33" cy="-37" r="2.5" fill="#FFFFFF" />
    <circle cx="35" cy="-35" r="7" fill="#252421" />
    <circle cx="37" cy="-37" r="2.5" fill="#FFFFFF" />
    
    <ellipse cx="-48" cy="-18" rx="12" ry="7" fill="#E89688" opacity="0.7" />
    <ellipse cx="48" cy="-18" rx="12" ry="7" fill="#E89688" opacity="0.7" />

    <!-- Sweet Smile -->
    <path d="M -12 -12 Q 0 -2 12 -12" fill="none" stroke="#252421" stroke-width="3" stroke-linecap="round" />

    <!-- Tiny Crochet Hands holding sign -->
    <!-- Cardboard Sign -->
    <g transform="translate(0, 50)">
      <rect x="-115" y="-30" width="230" height="70" rx="8" fill="#FFFDF8" stroke="#C2B299" stroke-width="2" filter="url(#delicateShadow)" />
      <text x="0" y="-8" font-family="'Playfair Display', Georgia, serif" font-size="16" font-style="italic" fill="#252421" text-anchor="middle">You are blooming</text>
      <text x="0" y="16" font-family="'Playfair Display', Georgia, serif" font-size="18" font-weight="bold" fill="#B51F2A" text-anchor="middle">Wonderfully</text>
      <!-- Tiny Felt Red Heart -->
      <path d="M 0 28 C -5 23 -12 25 -12 30 C -12 35 0 42 0 42 C 0 42 12 35 12 30 C 12 25 5 23 0 28 Z" fill="#B51F2A" transform="translate(0, -6)" />
    </g>

    <circle cx="-95" cy="50" r="14" fill="#D2A679" stroke="#B88A58" stroke-width="2" />
    <circle cx="95" cy="50" r="14" fill="#D2A679" stroke="#B88A58" stroke-width="2" />
  </g>
`);

// 7. Matching Couple Plushies (Duo of Bunnies with magnetic heart)
const couplePlushiesSvg = wrapSvg(`
  <g transform="translate(400, 430)" filter="url(#softShadow)">
    <!-- Left Bunny (Cream) -->
    <g transform="translate(-85, 0)">
      <!-- Long Crochet Ears -->
      <ellipse cx="-25" cy="-145" rx="18" ry="55" transform="rotate(-15 -25 -145)" fill="#F5EFE6" stroke="#DED5C7" stroke-width="3" />
      <ellipse cx="-25" cy="-145" rx="10" ry="40" transform="rotate(-15 -25 -145)" fill="#F4CBC6" />
      <ellipse cx="15" cy="-150" rx="18" ry="55" fill="#F5EFE6" stroke="#DED5C7" stroke-width="3" />
      <ellipse cx="15" cy="-150" rx="10" ry="40" fill="#F4CBC6" />

      <!-- Body & Head -->
      <ellipse cx="0" cy="55" rx="65" ry="75" fill="#F5EFE6" stroke="#DED5C7" stroke-width="3" />
      <circle cx="0" cy="-45" r="65" fill="#F5EFE6" stroke="#DED5C7" stroke-width="3" />
      
      <circle cx="-25" cy="-50" r="6" fill="#252421" />
      <circle cx="20" cy="-50" r="6" fill="#252421" />
      <polygon points="-5,-35 5,-35 0,-28" fill="#E89688" />
      <ellipse cx="-35" cy="-30" rx="9" ry="6" fill="#F4CBC6" />
    </g>

    <!-- Right Bunny (Mocha) -->
    <g transform="translate(85, 0)">
      <!-- Long Ears -->
      <ellipse cx="-15" cy="-150" rx="18" ry="55" fill="#C4A893" stroke="#A88B74" stroke-width="3" />
      <ellipse cx="-15" cy="-150" rx="10" ry="40" fill="#E6D3C5" />
      <ellipse cx="25" cy="-145" rx="18" ry="55" transform="rotate(15 25 -145)" fill="#C4A893" stroke="#A88B74" stroke-width="3" />
      <ellipse cx="25" cy="-145" rx="10" ry="40" transform="rotate(15 25 -145)" fill="#E6D3C5" />

      <!-- Body & Head -->
      <ellipse cx="0" cy="55" rx="65" ry="75" fill="#C4A893" stroke="#A88B74" stroke-width="3" />
      <circle cx="0" cy="-45" r="65" fill="#C4A893" stroke="#A88B74" stroke-width="3" />
      
      <circle cx="-20" cy="-50" r="6" fill="#252421" />
      <circle cx="25" cy="-50" r="6" fill="#252421" />
      <polygon points="-5,-35 5,-35 0,-28" fill="#8C5C42" />
      <ellipse cx="35" cy="-30" rx="9" ry="6" fill="#E89688" opacity="0.6" />
    </g>

    <!-- Magnetic Red Heart between them -->
    <g transform="translate(0, 30)">
      <path d="M 0 -20 C -25 -45, -55 -20, -55 10 C -55 35, 0 65, 0 65 C 0 65, 55 35, 55 10 C 55 -20, 25 -45, 0 -20 Z" fill="#B51F2A" stroke="#8E141E" stroke-width="3" filter="url(#delicateShadow)" />
      <!-- Stitch detail on heart -->
      <path d="M -20 -5 Q 0 10 20 -5" fill="none" stroke="rgba(255,255,255,0.4)" stroke-width="2" stroke-dasharray="3,3" />
    </g>
  </g>
`);

// 8. Christmas Ornament Set
const ornamentSetSvg = wrapSvg(`
  <g transform="translate(400, 400)" filter="url(#softShadow)">
    <!-- Wooden Display branch -->
    <path d="M -220 -150 Q 0 -130 220 -160" fill="none" stroke="#7A624E" stroke-width="12" stroke-linecap="round" />

    <!-- 1. Red Bauble -->
    <g transform="translate(-130, 20)">
      <line x1="0" y1="-160" x2="0" y2="-45" stroke="#C2B299" stroke-width="2" />
      <circle cx="0" cy="0" r="45" fill="#B51F2A" stroke="#8E141E" stroke-width="3" />
      <path d="M -40 0 Q 0 -30 40 0 Q 0 30 -40 0" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-dasharray="4,4" />
      <rect x="-8" y="-52" width="16" height="10" rx="3" fill="#D4AF37" />
    </g>

    <!-- 2. White Snowflake -->
    <g transform="translate(-40, 70)">
      <line x1="0" y1="-210" x2="0" y2="-40" stroke="#C2B299" stroke-width="2" />
      <g stroke="#FAF9F5" stroke-width="5" stroke-linecap="round">
        <line x1="0" y1="-40" x2="0" y2="40" />
        <line x1="-35" y1="-20" x2="35" y2="20" />
        <line x1="-35" y1="20" x2="35" y2="-20" />
      </g>
      <circle cx="0" cy="0" r="10" fill="#E8B84B" />
    </g>

    <!-- 3. Mini Pine Bell -->
    <g transform="translate(50, 10)">
      <line x1="0" y1="-150" x2="0" y2="-40" stroke="#C2B299" stroke-width="2" />
      <path d="M 0 -40 C -30 -30, -35 15, -45 30 L 45 30 C 35 15, 30 -30, 0 -40 Z" fill="#3D5A45" stroke="#2B4031" stroke-width="3" />
      <circle cx="0" cy="35" r="9" fill="#D4AF37" />
      <circle cx="0" cy="-35" r="6" fill="#B51F2A" />
    </g>

    <!-- 4. Gingerbread Star -->
    <g transform="translate(140, 60)">
      <line x1="0" y1="-200" x2="0" y2="-40" stroke="#C2B299" stroke-width="2" />
      <polygon points="0,-45 13,-14 45,-14 20,7 29,38 0,20 -29,38 -20,7 -45,-14 -13,-14" fill="#C29668" stroke="#FAF9F5" stroke-width="3" />
    </g>
  </g>
`);

// 9. Mini Christmas Tree
const christmasTreeSvg = wrapSvg(`
  <g transform="translate(400, 420)" filter="url(#softShadow)">
    <!-- Wooden Pot / Base -->
    <path d="M -50 180 L -40 250 Q 0 260 40 250 L 50 180 Z" fill="#8B5A2B" stroke="#6F441F" stroke-width="3" />
    <!-- Trunk -->
    <rect x="-18" y="140" width="36" height="45" fill="#5A3A1A" />

    <!-- Tier 3 (Bottom) -->
    <path d="M -130 140 Q 0 110 130 140 L 95 80 Q 0 60 -95 80 Z" fill="#2E4F38" stroke="#1E3826" stroke-width="3" />
    <!-- Pearl Ornaments -->
    <circle cx="-80" cy="120" r="7" fill="#B51F2A" />
    <circle cx="0" cy="115" r="7" fill="#FAF9F5" />
    <circle cx="80" cy="120" r="7" fill="#D4AF37" />

    <!-- Tier 2 (Middle) -->
    <path d="M -105 80 Q 0 50 105 80 L 75 20 Q 0 5 -75 20 Z" fill="#385F44" stroke="#25422F" stroke-width="3" />
    <circle cx="-50" cy="60" r="7" fill="#FAF9F5" />
    <circle cx="45" cy="55" r="7" fill="#B51F2A" />

    <!-- Tier 1 (Top) -->
    <path d="M -75 20 Q 0 -5 75 20 L 0 -60 Z" fill="#467353" stroke="#2E5039" stroke-width="3" />
    <circle cx="0" cy="-5" r="7" fill="#D4AF37" />

    <!-- Golden Star Topper -->
    <g transform="translate(0, -75)">
      <polygon points="0,-25 7,-7 25,-7 11,4 16,21 0,10 -16,21 -11,4 -25,-7 -7,-7" fill="#F4C430" stroke="#D4AF37" stroke-width="2" />
    </g>
  </g>
`);

// 10. Secret Santa Gift Box (Kraft Hamper with Red Yarn Bow)
const giftBoxSvg = wrapSvg(`
  <g transform="translate(400, 420)" filter="url(#softShadow)">
    <!-- Box Body -->
    <rect x="-130" y="-30" width="260" height="200" rx="10" fill="#EAD9C3" stroke="#D1BEA4" stroke-width="3" />
    
    <!-- Box Lid -->
    <rect x="-145" y="-80" width="290" height="60" rx="8" fill="#F3E5D3" stroke="#D1BEA4" stroke-width="3" />
    
    <!-- Vertical Red Ribbon -->
    <rect x="-24" y="-80" width="48" height="250" fill="#B51F2A" />
    <rect x="-18" y="-80" width="36" height="250" fill="#C92A36" />

    <!-- Horizontal Ribbon on Lid -->
    <rect x="-145" y="-60" width="290" height="20" fill="#B51F2A" opacity="0.4" />

    <!-- Voluminous Handcrafted Red Yarn Bow on Top -->
    <g transform="translate(0, -90)">
      <!-- Left Loop -->
      <path d="M 0 0 C -50 -40, -110 -20, -90 20 C -75 50, -20 20, 0 0 Z" fill="#B51F2A" stroke="#8E141E" stroke-width="3" />
      <path d="M 0 0 C -40 -30, -85 -15, -70 15 Z" fill="#9C1822" />

      <!-- Right Loop -->
      <path d="M 0 0 C 50 -40, 110 -20, 90 20 C 75 50, 20 20, 0 0 Z" fill="#B51F2A" stroke="#8E141E" stroke-width="3" />
      <path d="M 0 0 C 40 -30, 85 -15, 70 15 Z" fill="#C92A36" />

      <!-- Tails -->
      <path d="M -15 10 Q -60 70 -40 120 Q -25 90 -5 20 Z" fill="#B51F2A" />
      <path d="M 15 10 Q 60 70 40 120 Q 25 90 5 20 Z" fill="#9C1822" />

      <!-- Center Knot -->
      <ellipse cx="0" cy="5" rx="20" ry="16" fill="#8E141E" stroke="#5E0D14" stroke-width="2" />
    </g>

    <!-- Gift Tag dangling -->
    <g transform="translate(65, -30) rotate(15)">
      <polygon points="0,0 45,0 55,20 45,40 0,40" fill="#FFFDF8" stroke="#D1BEA4" stroke-width="2" />
      <circle cx="10" cy="20" r="4" fill="#B88A58" />
      <text x="25" y="24" font-family="'Playfair Display', Georgia, serif" font-size="11" fill="#B51F2A" font-weight="bold">FOR YOU</text>
    </g>
  </g>
`);

// 11. Signature Wool Ball (Realistic Central Red Ball for Scroll Animation)
const woolBallSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">
  <defs>
    <radialGradient id="wool3d" cx="38%" cy="32%" r="65%">
      <stop offset="0%" stop-color="#E83C49" />
      <stop offset="35%" stop-color="#B51F2A" />
      <stop offset="70%" stop-color="#80121B" />
      <stop offset="100%" stop-color="#4A070D" />
    </radialGradient>
    <filter id="woolShadow" x="-20%" y="-20%" width="150%" height="150%">
      <feDropShadow dx="0" dy="28" stdDeviation="36" flood-color="#252421" flood-opacity="0.22" />
    </filter>
    <pattern id="woolPurlTexture" width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(25)">
      <path d="M 0 12 Q 6 4 12 12 T 24 12" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="2" stroke-linecap="round" />
      <path d="M 0 6 Q 6 14 12 6 T 24 6" fill="none" stroke="rgba(0,0,0,0.15)" stroke-width="2" stroke-linecap="round" />
    </pattern>
  </defs>

  <!-- Ground Ambient Contact Shadow -->
  <ellipse cx="300" cy="520" rx="190" ry="32" fill="#252421" opacity="0.12" filter="blur(16px)" />
  <ellipse cx="300" cy="510" rx="130" ry="20" fill="#252421" opacity="0.18" filter="blur(8px)" />

  <!-- The Wool Ball -->
  <g id="woolBallCore" filter="url(#woolShadow)">
    <circle cx="300" cy="290" r="190" fill="url(#wool3d)" />
    
    <!-- Dense Realistic Wound Yarn Strands -->
    <!-- Winding Curves Layer 1 -->
    <path d="M 140 230 C 180 150, 320 140, 420 200 C 470 230, 480 320, 440 380 C 400 440, 260 460, 180 400 C 130 360, 120 270, 160 210" fill="none" stroke="#D12634" stroke-width="9" stroke-linecap="round" opacity="0.85" />
    <path d="M 170 200 C 230 130, 380 140, 450 220 C 490 270, 470 370, 410 420 C 340 470, 210 440, 150 360 C 110 300, 130 220, 190 170" fill="none" stroke="#7A1018" stroke-width="8" stroke-linecap="round" opacity="0.9" />

    <!-- Winding Curves Layer 2 -->
    <path d="M 190 160 C 270 120, 410 150, 460 240 C 490 310, 450 400, 370 440 C 280 480, 170 420, 130 330 C 100 250, 150 160, 230 140" fill="none" stroke="#E63946" stroke-width="7" stroke-linecap="round" opacity="0.75" />
    <path d="M 210 140 C 310 110, 440 180, 465 280 C 480 360, 410 440, 320 460 C 220 470, 140 390, 135 290 C 130 200, 200 130, 290 125" fill="none" stroke="#8E141E" stroke-width="8" stroke-linecap="round" opacity="0.95" />

    <!-- Winding Curves Cross Band Layer 3 -->
    <path d="M 120 300 C 140 190, 260 130, 370 160 C 460 190, 480 290, 450 370 C 410 440, 290 460, 200 420 C 140 390, 110 330, 125 270" fill="none" stroke="#BA222D" stroke-width="9" stroke-linecap="round" />
    <path d="M 240 130 C 350 135, 460 220, 460 320 C 450 410, 340 460, 240 445 C 160 425, 125 340, 145 250 C 165 170, 250 125, 340 135" fill="none" stroke="#F05D68" stroke-width="6" stroke-linecap="round" opacity="0.7" />

    <!-- Subtle Wool Texture Texture Overlay -->
    <circle cx="300" cy="290" r="188" fill="url(#woolPurlTexture)" clip-path="url(#ballClip)" />
    
    <!-- Top-Left Soft Specular Highlight -->
    <ellipse cx="230" cy="210" rx="75" ry="50" transform="rotate(-30 230 210)" fill="#FFFFFF" opacity="0.14" filter="blur(10px)" />
  </g>
</svg>`;

const files = [
  { name: 'forever-rose-bouquet.svg', content: roseBouquetSvg },
  { name: 'pastel-mixed-bouquet.svg', content: pastelBouquetSvg },
  { name: 'individually-wrapped-flower.svg', content: singleFlowerSvg },
  { name: 'crochet-bag-charm.svg', content: bagCharmSvg },
  { name: 'mini-animal-plushie.svg', content: animalPlushieSvg },
  { name: 'emotional-support-companion.svg', content: companionSvg },
  { name: 'matching-couple-plushies.svg', content: couplePlushiesSvg },
  { name: 'christmas-ornament-set.svg', content: ornamentSetSvg },
  { name: 'mini-christmas-tree.svg', content: christmasTreeSvg },
  { name: 'secret-santa-gift-box.svg', content: giftBoxSvg },
];

files.forEach(f => {
  fs.writeFileSync(path.join(productsDir, f.name), f.content);
  console.log('Created product image:', f.name);
});

fs.writeFileSync(path.join(assetsDir, 'wool-ball.svg'), woolBallSvg);
console.log('Created signature wool ball asset: public/assets/wool-ball.svg');

