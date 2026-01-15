const fs = require('fs');
const appJs = fs.readFileSync('app.js', 'utf8');
fs.writeFileSync('app.js.backup4', appJs);

// Adicionar função para redimensionar imagens no construtor
const newConstructor = `constructor() {
        this.currentPath = '/storage/emulated/0';
        this.history = [];
        this.historyIndex = -1;
        this.selectedFiles = new Set();
        this.clipboard = null;
        this.clipboardMode = null;
        this.viewMode = 'grid';
        this.currentFiles = [];
        this.thumbnailCache = new Map();
        this.thumbnailQueue = [];
        this.isLoadingThumbnails = false;
        this.init();
    }`;

// Nova função renderFiles que carrega thumbnails em lote
const newRenderFiles = `renderFiles(files) {
        const grid = document.getElementById('fileGrid');
        if (!grid) return;
        
        grid.innerHTML = '';
        
        if (files.length === 0) {
            grid.innerHTML = '<div style="padding: 20px; text-align: center; color: #999;">Pasta vazia</div>';
            return;
        }

        const fragment = document.createDocumentFragment();
        this.thumbnailQueue = []; // Limpar fila

        files.forEach(file => {
            const item = document.createElement('div');
            item.className = 'file-item';
            item.dataset.path = file.path;
            item.dataset.isDir = file.isDirectory;
            item.dataset.name = file.name;

            const icon = this.getFileIcon(file);
            const size = file.isDirectory ? '' : this.formatSize(file.size);

            item.innerHTML = \`
                <div class="file-icon">\${icon}</div>
                <div class="file-name">\${this.escapeHtml(file.name)}</div>
                \${size ? \`<div class="file-meta">\${size}</div>\` : '<div class="file-meta">Pasta</div>'}
            \`;
            
            item.addEventListener('click', (e) => this.handleFileClick(e, file, item));
            item.addEventListener('dblclick', () => this.openFileFromItem(file));
            
            fragment.appendChild(item);
            
            // Adicionar à fila de thumbnails
            if (this.needsThumbnail(file)) {
                this.thumbnailQueue.push({ file, item });
            }
        });

        grid.appendChild(fragment);
        
        // Processar fila de thumbnails
        this.processThumbnailQueue();
    }`;

// Nova função para processar fila de thumbnails
const newProcessQueue = `async processThumbnailQueue() {
        if (this.isLoadingThumbnails || this.thumbnailQueue.length === 0) return;
        
        this.isLoadingThumbnails = true;
        const batchSize = 5; // Carregar 5 por vez
        
        while (this.thumbnailQueue.length > 0) {
            const batch = this.thumbnailQueue.splice(0, batchSize);
            await Promise.all(batch.map(({ file, item }) => this.loadThumbnail(file, item)));
        }
        
        this.isLoadingThumbnails = false;
    }`;

// Nova função loadThumbnail otimizada
const newLoadThumbnail = `async loadThumbnail(file, item) {
        const ext = file.name.split('.').pop().toLowerCase();
        const iconDiv = item.querySelector('.file-icon');
        if (!iconDiv) return;

        // Verificar cache
        if (this.thumbnailCache.has(file.path)) {
            iconDiv.innerHTML = this.thumbnailCache.get(file.path);
            return;
        }

        if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'].includes(ext)) {
            try {
                // Usar ImageMagick para criar thumbnail menor (mais rápido)
                const base64 = await this.executeTermux(\`convert "\${file.path}" -resize 100x100 -quality 60 jpg:- | base64 | tr -d '\\n'\`);
                
                if (base64 && base64.length > 100) {
                    const html = \`<img src="data:image/jpeg;base64,\${base64}" style="width: 70px; height: 70px; object-fit: cover; border-radius: 4px;">\`;
                    this.thumbnailCache.set(file.path, html);
                    iconDiv.innerHTML = html;
                }
            } catch (error) {
                // Fallback: tentar sem convert
                try {
                    const base64 = await this.executeTermux(\`base64 "\${file.path}" | head -c 50000 | tr -d '\\n'\`);
                    const mimeTypes = {
                        'jpg': 'image/jpeg', 'jpeg': 'image/jpeg', 'png': 'image/png',
                        'gif': 'image/gif', 'webp': 'image/webp', 'bmp': 'image/bmp'
                    };
                    const mime = mimeTypes[ext] || 'image/jpeg';
                    const html = \`<img src="data:\${mime};base64,\${base64}" style="width: 70px; height: 70px; object-fit: cover; border-radius: 4px;">\`;
                    iconDiv.innerHTML = html;
                } catch (e) {
                    console.log('Erro ao carregar:', file.name);
                }
            }
        } else if (['mp4', 'avi', 'mkv', 'mov', 'webm'].includes(ext)) {
            try {
                // Extrair frame do vídeo
                const base64 = await this.executeTermux(\`ffmpeg -i "\${file.path}" -ss 00:00:01 -vframes 1 -vf scale=100:100 -f image2pipe -c:v mjpeg - 2>/dev/null | base64 | tr -d '\\n'\`);
                
                if (base64 && base64.length > 100) {
                    const html = \`<img src="data:image/jpeg;base64,\${base64}" style="width: 70px; height: 70px; object-fit: cover; border-radius: 4px;">\`;
                    this.thumbnailCache.set(file.path, html);
                    iconDiv.innerHTML = html;
                } else {
                    throw new Error('Sem ffmpeg');
                }
            } catch (error) {
                // Fallback: ícone bonito de vídeo
                const html = \`<div style="position: relative; width: 70px; height: 70px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); border-radius: 8px; display: flex; align-items: center; justify-content: center; box-shadow: 0 2px 8px rgba(0,0,0,0.2);"><svg viewBox="0 0 24 24" width="35" height="35"><path d="M8 5v14l11-7z" fill="white" opacity="0.95"/></svg></div>\`;
                iconDiv.innerHTML = html;
            }
        }
    }`;

let newContent = appJs;

// Substituir constructor
newContent = newContent.replace(/constructor\(\) \{[\s\S]*?this\.init\(\);\s*\}/, newConstructor);

// Substituir renderFiles
newContent = newContent.replace(/renderFiles\(files\) \{[\s\S]*?\n    \}(?=\n\n    needsThumbnail)/, newRenderFiles);

// Adicionar processThumbnailQueue antes de needsThumbnail
const needsThumbIndex = newContent.indexOf('    needsThumbnail(file)');
newContent = newContent.slice(0, needsThumbIndex) + newProcessQueue + '\n\n' + newContent.slice(needsThumbIndex);

// Substituir loadThumbnail
newContent = newContent.replace(/async loadThumbnail\(file, item\) \{[\s\S]*?\n    \}(?=\n\n    getFileIcon)/, newLoadThumbnail);

fs.writeFileSync('app.js', newContent);
console.log('✓ Thumbnails otimizados - carrega em lote e mais rápido!');
