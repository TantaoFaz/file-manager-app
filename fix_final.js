const fs = require('fs');
const appJs = fs.readFileSync('app.js', 'utf8');
fs.writeFileSync('app.js.backup5', appJs);

// Corrigir getFileIcon com ícones corretos
const newGetFileIcon = `getFileIcon(file) {
        if (file.isDirectory) {
            return \`<svg fill="#FFB84D" viewBox="0 0 24 24" width="60" height="60"><path d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z"/></svg>\`;
        }
        
        const ext = file.name.split('.').pop().toLowerCase();
        
        // Minecraft
        if (ext === 'mcworld') {
            return \`<svg viewBox="0 0 24 24" width="60" height="60">
                <rect x="3" y="3" width="18" height="18" rx="1" fill="#795548"/>
                <path d="M3 4C3 3.44772 3.44772 3 4 3H20C20.5523 3 21 3.44772 21 4V10H18V12H15V10H12V13H9V10H6V12H3V4Z" fill="#4CAF50"/>
                <rect x="3" y="20" width="18" height="1" fill="#5D4037"/>
            </svg>\`;
        }
        
        if (ext === 'mcpack' || ext === 'mcaddon') {
            return \`<svg viewBox="0 0 24 24" width="60" height="60">
                <rect x="3" y="13" width="7" height="7" rx="1" fill="#F44336" stroke="#C62828" stroke-width="1"/>
                <rect x="11" y="13" width="7" height="7" rx="1" fill="#4CAF50" stroke="#2E7D32" stroke-width="1"/>
                <rect x="11" y="5" width="7" height="7" rx="1" fill="#2196F3" stroke="#1565C0" stroke-width="1"/>
                <rect x="2" y="2" width="7" height="7" rx="1" fill="#FFC107" stroke="#F57C00" stroke-width="1"/>
            </svg>\`;
        }
        
        // ÁUDIO - Nota musical
        if (['mp3', 'wav', 'ogg', 'flac', 'm4a', 'aac', 'wma'].includes(ext)) {
            return \`<svg viewBox="0 0 24 24" width="60" height="60">
                <rect x="3" y="3" width="18" height="18" rx="2" fill="#9C27B0" stroke="#7B1FA2" stroke-width="1.5"/>
                <path d="M16 6v8.5c0 1.38-1.12 2.5-2.5 2.5S11 15.88 11 14.5s1.12-2.5 2.5-2.5c.57 0 1.08.19 1.5.51V9h3V6h-2z" fill="white"/>
                <circle cx="13.5" cy="14.5" r="1.5" fill="white"/>
            </svg>\`;
        }
        
        // VÍDEO - Câmera (placeholder, será substituído por thumbnail)
        if (['mp4', 'avi', 'mkv', 'mov', 'webm', '3gp', 'flv', 'm4v'].includes(ext)) {
            return \`<svg viewBox="0 0 24 24" width="60" height="60">
                <rect x="2" y="5" width="20" height="14" rx="2" fill="#E91E63" stroke="#C2185B" stroke-width="1.5"/>
                <circle cx="12" cy="12" r="4" fill="white" opacity="0.3"/>
                <path d="M10 9l6 3-6 3z" fill="white"/>
            </svg>\`;
        }
        
        // IMAGEM - Paisagem (placeholder, será substituído por thumbnail)
        if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg', 'ico'].includes(ext)) {
            return \`<svg viewBox="0 0 24 24" width="60" height="60">
                <rect x="2" y="3" width="20" height="18" rx="2" fill="#4CAF50" stroke="#388E3C" stroke-width="1.5"/>
                <circle cx="8" cy="9" r="2" fill="white" opacity="0.7"/>
                <path d="M2 17l5-5 3 3 4-4 8 8V21H2z" fill="white" opacity="0.5"/>
            </svg>\`;
        }
        
        // CÓDIGO
        if (['html', 'htm'].includes(ext)) {
            return \`<svg viewBox="0 0 24 24" width="60" height="60">
                <rect x="3" y="3" width="18" height="18" rx="2" fill="#E34F26"/>
                <text x="12" y="16" font-size="10" font-weight="bold" fill="white" text-anchor="middle">HTML</text>
            </svg>\`;
        }
        
        if (['css'].includes(ext)) {
            return \`<svg viewBox="0 0 24 24" width="60" height="60">
                <rect x="3" y="3" width="18" height="18" rx="2" fill="#1572B6"/>
                <text x="12" y="16" font-size="10" font-weight="bold" fill="white" text-anchor="middle">CSS</text>
            </svg>\`;
        }
        
        if (['js', 'json'].includes(ext)) {
            return \`<svg viewBox="0 0 24 24" width="60" height="60">
                <rect x="3" y="3" width="18" height="18" rx="2" fill="#F7DF1E"/>
                <text x="12" y="16" font-size="10" font-weight="bold" fill="#000" text-anchor="middle">JS</text>
            </svg>\`;
        }
        
        if (['py'].includes(ext)) {
            return \`<svg viewBox="0 0 24 24" width="60" height="60">
                <rect x="3" y="3" width="18" height="18" rx="2" fill="#3776AB"/>
                <text x="12" y="16" font-size="9" font-weight="bold" fill="white" text-anchor="middle">PY</text>
            </svg>\`;
        }
        
        if (['java'].includes(ext)) {
            return \`<svg viewBox="0 0 24 24" width="60" height="60">
                <rect x="3" y="3" width="18" height="18" rx="2" fill="#007396"/>
                <text x="12" y="16" font-size="8" font-weight="bold" fill="white" text-anchor="middle">JAVA</text>
            </svg>\`;
        }
        
        // ARQUIVOS
        if (['apk'].includes(ext)) {
            return \`<svg viewBox="0 0 24 24" width="60" height="60">
                <rect x="3" y="3" width="18" height="18" rx="2" fill="#3DDC84"/>
                <text x="12" y="16" font-size="9" font-weight="bold" fill="white" text-anchor="middle">APK</text>
            </svg>\`;
        }
        
        if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) {
            return \`<svg viewBox="0 0 24 24" width="60" height="60">
                <rect x="3" y="3" width="18" height="18" rx="2" fill="#95A5A6"/>
                <rect x="10" y="6" width="4" height="2" fill="white"/>
                <rect x="10" y="9" width="4" height="2" fill="white"/>
                <rect x="10" y="12" width="4" height="2" fill="white"/>
                <rect x="10" y="15" width="4" height="2" fill="white"/>
            </svg>\`;
        }
        
        if (['pdf'].includes(ext)) {
            return \`<svg viewBox="0 0 24 24" width="60" height="60">
                <rect x="3" y="3" width="18" height="18" rx="2" fill="#E74C3C"/>
                <text x="12" y="16" font-size="9" font-weight="bold" fill="white" text-anchor="middle">PDF</text>
            </svg>\`;
        }
        
        if (['txt', 'log'].includes(ext)) {
            return \`<svg viewBox="0 0 24 24" width="60" height="60">
                <rect x="4" y="2" width="16" height="20" rx="1" fill="white" stroke="#607D8B" stroke-width="1.5"/>
                <line x1="7" y1="7" x2="17" y2="7" stroke="#607D8B" stroke-width="1"/>
                <line x1="7" y1="11" x2="17" y2="11" stroke="#607D8B" stroke-width="1"/>
                <line x1="7" y1="15" x2="14" y2="15" stroke="#607D8B" stroke-width="1"/>
            </svg>\`;
        }
        
        // PADRÃO
        return \`<svg fill="#95A5A6" viewBox="0 0 24 24" width="60" height="60">
            <path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/>
        </svg>\`;
    }`;

// Corrigir loadThumbnail com cache persistente e ícone de play
const newLoadThumbnail = `async loadThumbnail(file, item) {
        const ext = file.name.split('.').pop().toLowerCase();
        const iconDiv = item.querySelector('.file-icon');
        if (!iconDiv) return;

        // Verificar cache
        if (this.thumbnailCache.has(file.path)) {
            iconDiv.innerHTML = this.thumbnailCache.get(file.path);
            return;
        }

        const isImage = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'].includes(ext);
        const isVideo = ['mp4', 'avi', 'mkv', 'mov', 'webm', '3gp', 'flv', 'm4v'].includes(ext);

        if (isImage) {
            try {
                const base64 = await this.executeTermux(\`convert "\${file.path}" -resize 100x100 -quality 60 jpg:- 2>/dev/null | base64 | tr -d '\\n'\`);
                
                if (base64 && base64.length > 100) {
                    const html = \`<img src="data:image/jpeg;base64,\${base64}" style="width: 70px; height: 70px; object-fit: cover; border-radius: 4px;">\`;
                    this.thumbnailCache.set(file.path, html);
                    iconDiv.innerHTML = html;
                } else {
                    throw new Error('Convert falhou');
                }
            } catch (error) {
                try {
                    const base64 = await this.executeTermux(\`base64 "\${file.path}" | head -c 80000 | tr -d '\\n'\`);
                    const mimeTypes = {'jpg':'image/jpeg','jpeg':'image/jpeg','png':'image/png','gif':'image/gif','webp':'image/webp','bmp':'image/bmp'};
                    const mime = mimeTypes[ext] || 'image/jpeg';
                    const html = \`<img src="data:\${mime};base64,\${base64}" style="width: 70px; height: 70px; object-fit: cover; border-radius: 4px;">\`;
                    this.thumbnailCache.set(file.path, html);
                    iconDiv.innerHTML = html;
                } catch (e) {
                    console.log('Erro:', file.name);
                }
            }
        } else if (isVideo) {
            try {
                const base64 = await this.executeTermux(\`ffmpeg -i "\${file.path}" -ss 00:00:01 -vframes 1 -vf scale=100:100 -f image2pipe -c:v mjpeg - 2>/dev/null | base64 | tr -d '\\n'\`);
                
                if (base64 && base64.length > 100) {
                    // Thumbnail com ícone de play sobreposto
                    const html = \`<div style="position: relative; width: 70px; height: 70px;">
                        <img src="data:image/jpeg;base64,\${base64}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 4px;">
                        <div style="position: absolute; bottom: 4px; right: 4px; background: rgba(0,0,0,0.7); border-radius: 50%; width: 24px; height: 24px; display: flex; align-items: center; justify-content: center;">
                            <svg viewBox="0 0 24 24" width="14" height="14">
                                <path d="M8 5v14l11-7z" fill="white"/>
                            </svg>
                        </div>
                    </div>\`;
                    this.thumbnailCache.set(file.path, html);
                    iconDiv.innerHTML = html;
                } else {
                    throw new Error('FFmpeg falhou');
                }
            } catch (error) {
                // Manter ícone padrão de vídeo
            }
        }
    }`;

let newContent = appJs;

// Substituir funções
newContent = newContent.replace(/getFileIcon\(file\) \{[\s\S]*?\n    \}/m, newGetFileIcon);
newContent = newContent.replace(/async loadThumbnail\(file, item\) \{[\s\S]*?\n    \}/m, newLoadThumbnail);

fs.writeFileSync('app.js', newContent);
console.log('✓ Corrigido: Cache persistente + Ícones corretos + Play nos vídeos!');
