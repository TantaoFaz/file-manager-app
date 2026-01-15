// Backup do app.js original
const fs = require('fs');
const appJs = fs.readFileSync('app.js', 'utf8');
fs.writeFileSync('app.js.backup3', appJs);

// Nova função loadThumbnail
const newLoadThumbnail = `
    async loadThumbnail(file, item) {
        const ext = file.name.split('.').pop().toLowerCase();
        const iconDiv = item.querySelector('.file-icon');

        if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'].includes(ext)) {
            try {
                // Ler arquivo como base64
                const base64 = await this.executeTermux(\`base64 "\${file.path}" | tr -d '\\n'\`);
                const mimeTypes = {
                    'jpg': 'image/jpeg',
                    'jpeg': 'image/jpeg',
                    'png': 'image/png',
                    'gif': 'image/gif',
                    'webp': 'image/webp',
                    'bmp': 'image/bmp'
                };
                const mime = mimeTypes[ext] || 'image/jpeg';
                
                iconDiv.innerHTML = \`<img src="data:\${mime};base64,\${base64}" 
                    style="width: 70px; height: 70px; object-fit: cover; border-radius: 4px;" 
                    onerror="this.style.display='none'">\`;
            } catch (error) {
                console.log('Erro ao carregar thumbnail:', error);
            }
        } else if (['mp4', 'avi', 'mkv', 'mov', 'webm'].includes(ext)) {
            // Para vídeos, mostrar ícone de play estilizado
            iconDiv.innerHTML = \`
                <div style="position: relative; width: 70px; height: 70px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); border-radius: 8px; display: flex; align-items: center; justify-content: center; box-shadow: 0 2px 8px rgba(0,0,0,0.2);">
                    <svg viewBox="0 0 24 24" width="35" height="35">
                        <path d="M8 5v14l11-7z" fill="white" opacity="0.95"/>
                    </svg>
                </div>
            \`;
        }
    }
`;

// Substituir a função antiga pela nova
const regex = /async loadThumbnail\(file, item\) \{[\s\S]*?\n    \}/;
const newAppJs = appJs.replace(regex, newLoadThumbnail.trim());

fs.writeFileSync('app.js', newAppJs);
console.log('✓ Função loadThumbnail corrigida!');
