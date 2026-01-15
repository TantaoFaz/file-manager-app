// Cole isso temporariamente no final do app.js para testar

// Adicionar na função getFileIcon, depois da parte do Minecraft:

// Áudio - Nota musical
if (['mp3', 'wav', 'ogg', 'flac', 'm4a'].includes(ext)) {
    return `<svg viewBox="0 0 24 24" width="60" height="60">
        <rect x="3" y="3" width="18" height="18" rx="2" fill="#9C27B0" stroke="#7B1FA2" stroke-width="1.5"/>
        <path d="M16 6v8.5c0 1.38-1.12 2.5-2.5 2.5S11 15.88 11 14.5s1.12-2.5 2.5-2.5c.57 0 1.08.19 1.5.51V9h3V6h-2z" fill="white"/>
        <circle cx="13.5" cy="14.5" r="1.5" fill="white"/>
    </svg>`;
}
