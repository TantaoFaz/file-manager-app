class FileManager {
    constructor() {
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
    }

    init() {
        this.loadDirectory(this.currentPath);
        this.setupEventListeners();
        this.requestPermissions();
    }

    async requestPermissions() {
        if (typeof Android !== 'undefined') {
            try {
                await Android.requestStoragePermission();
            } catch (e) {
                console.log('Permissao nao disponivel');
            }
        }
    }

    setupEventListeners() {
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.searchFiles(e.target.value);
            });
        }

        const fileInput = document.getElementById('fileInput');
        if (fileInput) {
            fileInput.addEventListener('change', (e) => {
                this.handleFileUpload(e.target.files);
            });
        }

        document.addEventListener('click', (e) => {
            if (!e.target.closest('.context-menu')) {
                this.hideContextMenu();
            }
        });

        const fileGrid = document.getElementById('fileGrid');
        if (fileGrid) {
            fileGrid.addEventListener('contextmenu', (e) => {
                e.preventDefault();
                const fileItem = e.target.closest('.file-item');
                if (fileItem) {
                    this.showContextMenu(e.pageX, e.pageY, fileItem);
                }
            });
        }
    }

    async loadDirectory(path) {
        try {
            console.log('Carregando diretorio:', path);
            const response = await this.executeTermux(`ls -la "${path}" 2>&1`);

            const files = this.parseLS(response, path);
            console.log('Arquivos parseados:', files.length);

            this.currentFiles = files;
            this.renderFiles(files);
            this.currentPath = path;
            this.updateBreadcrumb();
            this.updateHistory(path);
            this.updateStatus(files.length);
        } catch (error) {
            console.error('Erro ao carregar diretorio:', error);
            this.showError('Erro ao carregar diretorio: ' + error.message);
        }
    }

    async executeTermux(command) {
        return new Promise((resolve, reject) => {
            if (typeof Android !== 'undefined' && Android.executeCommand) {
                const result = Android.executeCommand(command);
                resolve(result);
            } else {
                const xhr = new XMLHttpRequest();
                xhr.open('POST', 'http://localhost:8080/execute', true);
                xhr.setRequestHeader('Content-Type', 'application/json');
                xhr.timeout = 5000; // Timeout de 5s

                xhr.onload = function() {
                    if (xhr.status === 200) {
                        resolve(xhr.responseText);
                    } else {
                        reject(new Error('Comando falhou: ' + xhr.status));
                    }
                };

                xhr.onerror = () => reject(new Error('Erro de conexao'));
                xhr.ontimeout = () => reject(new Error('Timeout'));

                xhr.send(JSON.stringify({ command: command }));
            }
        });
    }

    parseLS(output, basePath) {
        const lines = output.trim().split('\n');
        const files = [];

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            if (!line || line.startsWith('total')) continue;

            const parts = line.split(/\s+/);
            if (parts.length < 9) continue;

            const permissions = parts[0];
            const size = parts[4];
            const name = parts.slice(8).join(' ');

            if (name === '.' || name === '..') continue;

            const isDir = permissions.startsWith('d');

            files.push({
                name: name,
                path: basePath + '/' + name,
                isDirectory: isDir,
                size: isDir ? null : parseInt(size),
                permissions: permissions,
                modified: parts[5] + ' ' + parts[6] + ' ' + parts[7]
            });
        }

        return files.sort((a, b) => {
            if (a.isDirectory && !b.isDirectory) return -1;
            if (!a.isDirectory && b.isDirectory) return 1;
            return a.name.localeCompare(b.name);
        });
    }

    renderFiles(files) {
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

            item.innerHTML = `
                <div class="file-icon">${icon}</div>
                <div class="file-name">${this.escapeHtml(file.name)}</div>
                ${size ? `<div class="file-meta">${size}</div>` : '<div class="file-meta">Pasta</div>'}
            `;
            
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
    }

async processThumbnailQueue() {
        if (this.isLoadingThumbnails || this.thumbnailQueue.length === 0) return;
        
        this.isLoadingThumbnails = true;
        const batchSize = 5; // Carregar 5 por vez
        
        while (this.thumbnailQueue.length > 0) {
            const batch = this.thumbnailQueue.splice(0, batchSize);
            await Promise.all(batch.map(({ file, item }) => this.loadThumbnail(file, item)));
        }
        
        this.isLoadingThumbnails = false;
    }

    needsThumbnail(file) {
        const ext = file.name.split('.').pop().toLowerCase();
        return ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'mp4', 'avi', 'mkv', 'mov', 'webm'].includes(ext);
    }

    async loadThumbnail(file, item) {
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
                const base64 = await this.executeTermux(`convert "${file.path}" -resize 100x100 -quality 60 jpg:- 2>/dev/null | base64 | tr -d '\n'`);
                
                if (base64 && base64.length > 100) {
                    const html = `<img src="data:image/jpeg;base64,${base64}" style="width: 70px; height: 70px; object-fit: cover; border-radius: 4px;">`;
                    this.thumbnailCache.set(file.path, html);
                    iconDiv.innerHTML = html;
                } else {
                    throw new Error('Convert falhou');
                }
            } catch (error) {
                try {
                    const base64 = await this.executeTermux(`base64 "${file.path}" | head -c 80000 | tr -d '\n'`);
                    const mimeTypes = {'jpg':'image/jpeg','jpeg':'image/jpeg','png':'image/png','gif':'image/gif','webp':'image/webp','bmp':'image/bmp'};
                    const mime = mimeTypes[ext] || 'image/jpeg';
                    const html = `<img src="data:${mime};base64,${base64}" style="width: 70px; height: 70px; object-fit: cover; border-radius: 4px;">`;
                    this.thumbnailCache.set(file.path, html);
                    iconDiv.innerHTML = html;
                } catch (e) {
                    console.log('Erro:', file.name);
                }
            }
        } else if (isVideo) {
            try {
                const base64 = await this.executeTermux(`ffmpeg -i "${file.path}" -ss 00:00:01 -vframes 1 -vf scale=100:100 -f image2pipe -c:v mjpeg - 2>/dev/null | base64 | tr -d '\n'`);
                
                if (base64 && base64.length > 100) {
                    // Thumbnail com ícone de play sobreposto
                    const html = `<div style="position: relative; width: 70px; height: 70px;">
                        <img src="data:image/jpeg;base64,${base64}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 4px;">
                        <div style="position: absolute; bottom: 4px; right: 4px; background: rgba(0,0,0,0.7); border-radius: 50%; width: 24px; height: 24px; display: flex; align-items: center; justify-content: center;">
                            <svg viewBox="0 0 24 24" width="14" height="14">
                                <path d="M8 5v14l11-7z" fill="white"/>
                            </svg>
                        </div>
                    </div>`;
                    this.thumbnailCache.set(file.path, html);
                    iconDiv.innerHTML = html;
                } else {
                    throw new Error('FFmpeg falhou');
                }
            } catch (error) {
                // Manter ícone padrão de vídeo
            }
        }
    }

    getFileIcon(file) {
        if (file.isDirectory) {
            return `<svg fill="#FFB84D" viewBox="0 0 24 24" width="60" height="60"><path d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z"/></svg>`;
        }
        
        const ext = file.name.split('.').pop().toLowerCase();
        
        // Minecraft
        if (ext === 'mcworld') {
            return `<svg viewBox="0 0 24 24" width="60" height="60">
                <rect x="3" y="3" width="18" height="18" rx="1" fill="#795548"/>
                <path d="M3 4C3 3.44772 3.44772 3 4 3H20C20.5523 3 21 3.44772 21 4V10H18V12H15V10H12V13H9V10H6V12H3V4Z" fill="#4CAF50"/>
                <rect x="3" y="20" width="18" height="1" fill="#5D4037"/>
            </svg>`;
        }
        
        if (ext === 'mcpack' || ext === 'mcaddon') {
            return `<svg viewBox="0 0 24 24" width="60" height="60">
                <rect x="3" y="13" width="7" height="7" rx="1" fill="#F44336" stroke="#C62828" stroke-width="1"/>
                <rect x="11" y="13" width="7" height="7" rx="1" fill="#4CAF50" stroke="#2E7D32" stroke-width="1"/>
                <rect x="11" y="5" width="7" height="7" rx="1" fill="#2196F3" stroke="#1565C0" stroke-width="1"/>
                <rect x="2" y="2" width="7" height="7" rx="1" fill="#FFC107" stroke="#F57C00" stroke-width="1"/>
            </svg>`;
        }
        
        // ÁUDIO - Nota musical
        if (['mp3', 'wav', 'ogg', 'flac', 'm4a', 'aac', 'wma'].includes(ext)) {
            return `<svg viewBox="0 0 24 24" width="60" height="60">
                <rect x="3" y="3" width="18" height="18" rx="2" fill="#9C27B0" stroke="#7B1FA2" stroke-width="1.5"/>
                <path d="M16 6v8.5c0 1.38-1.12 2.5-2.5 2.5S11 15.88 11 14.5s1.12-2.5 2.5-2.5c.57 0 1.08.19 1.5.51V9h3V6h-2z" fill="white"/>
                <circle cx="13.5" cy="14.5" r="1.5" fill="white"/>
            </svg>`;
        }
        
        // VÍDEO - Câmera (placeholder, será substituído por thumbnail)
        if (['mp4', 'avi', 'mkv', 'mov', 'webm', '3gp', 'flv', 'm4v'].includes(ext)) {
            return `<svg viewBox="0 0 24 24" width="60" height="60">
                <rect x="2" y="5" width="20" height="14" rx="2" fill="#E91E63" stroke="#C2185B" stroke-width="1.5"/>
                <circle cx="12" cy="12" r="4" fill="white" opacity="0.3"/>
                <path d="M10 9l6 3-6 3z" fill="white"/>
            </svg>`;
        }
        
        // IMAGEM - Paisagem (placeholder, será substituído por thumbnail)
        if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg', 'ico'].includes(ext)) {
            return `<svg viewBox="0 0 24 24" width="60" height="60">
                <rect x="2" y="3" width="20" height="18" rx="2" fill="#4CAF50" stroke="#388E3C" stroke-width="1.5"/>
                <circle cx="8" cy="9" r="2" fill="white" opacity="0.7"/>
                <path d="M2 17l5-5 3 3 4-4 8 8V21H2z" fill="white" opacity="0.5"/>
            </svg>`;
        }
        
        // CÓDIGO
        if (['html', 'htm'].includes(ext)) {
            return `<svg viewBox="0 0 24 24" width="60" height="60">
                <rect x="3" y="3" width="18" height="18" rx="2" fill="#E34F26"/>
                <text x="12" y="16" font-size="10" font-weight="bold" fill="white" text-anchor="middle">HTML</text>
            </svg>`;
        }
        
        if (['css'].includes(ext)) {
            return `<svg viewBox="0 0 24 24" width="60" height="60">
                <rect x="3" y="3" width="18" height="18" rx="2" fill="#1572B6"/>
                <text x="12" y="16" font-size="10" font-weight="bold" fill="white" text-anchor="middle">CSS</text>
            </svg>`;
        }
        
        if (['js', 'json'].includes(ext)) {
            return `<svg viewBox="0 0 24 24" width="60" height="60">
                <rect x="3" y="3" width="18" height="18" rx="2" fill="#F7DF1E"/>
                <text x="12" y="16" font-size="10" font-weight="bold" fill="#000" text-anchor="middle">JS</text>
            </svg>`;
        }
        
        if (['py'].includes(ext)) {
            return `<svg viewBox="0 0 24 24" width="60" height="60">
                <rect x="3" y="3" width="18" height="18" rx="2" fill="#3776AB"/>
                <text x="12" y="16" font-size="9" font-weight="bold" fill="white" text-anchor="middle">PY</text>
            </svg>`;
        }
        
        if (['java'].includes(ext)) {
            return `<svg viewBox="0 0 24 24" width="60" height="60">
                <rect x="3" y="3" width="18" height="18" rx="2" fill="#007396"/>
                <text x="12" y="16" font-size="8" font-weight="bold" fill="white" text-anchor="middle">JAVA</text>
            </svg>`;
        }
        
        // ARQUIVOS
        if (['apk'].includes(ext)) {
            return `<svg viewBox="0 0 24 24" width="60" height="60">
                <rect x="3" y="3" width="18" height="18" rx="2" fill="#3DDC84"/>
                <text x="12" y="16" font-size="9" font-weight="bold" fill="white" text-anchor="middle">APK</text>
            </svg>`;
        }
        
        if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) {
            return `<svg viewBox="0 0 24 24" width="60" height="60">
                <rect x="3" y="3" width="18" height="18" rx="2" fill="#95A5A6"/>
                <rect x="10" y="6" width="4" height="2" fill="white"/>
                <rect x="10" y="9" width="4" height="2" fill="white"/>
                <rect x="10" y="12" width="4" height="2" fill="white"/>
                <rect x="10" y="15" width="4" height="2" fill="white"/>
            </svg>`;
        }
        
        if (['pdf'].includes(ext)) {
            return `<svg viewBox="0 0 24 24" width="60" height="60">
                <rect x="3" y="3" width="18" height="18" rx="2" fill="#E74C3C"/>
                <text x="12" y="16" font-size="9" font-weight="bold" fill="white" text-anchor="middle">PDF</text>
            </svg>`;
        }
        
        if (['txt', 'log'].includes(ext)) {
            return `<svg viewBox="0 0 24 24" width="60" height="60">
                <rect x="4" y="2" width="16" height="20" rx="1" fill="white" stroke="#607D8B" stroke-width="1.5"/>
                <line x1="7" y1="7" x2="17" y2="7" stroke="#607D8B" stroke-width="1"/>
                <line x1="7" y1="11" x2="17" y2="11" stroke="#607D8B" stroke-width="1"/>
                <line x1="7" y1="15" x2="14" y2="15" stroke="#607D8B" stroke-width="1"/>
            </svg>`;
        }
        
        // PADRÃO
        return `<svg fill="#95A5A6" viewBox="0 0 24 24" width="60" height="60">
            <path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/>
        </svg>`;
    }

    formatSize(bytes) {
        if (!bytes || bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    handleFileClick(e, file, item) {
        if (e.ctrlKey || e.metaKey) {
            item.classList.toggle('selected');
            if (item.classList.contains('selected')) {
                this.selectedFiles.add(file.path);
            } else {
                this.selectedFiles.delete(file.path);
            }
        } else {
            document.querySelectorAll('.file-item').forEach(el => el.classList.remove('selected'));
            this.selectedFiles.clear();
            item.classList.add('selected');
            this.selectedFiles.add(file.path);
        }
        this.updateStatus(this.currentFiles.length);
    }

    openFileFromItem(file) {
        if (file.isDirectory) {
            this.loadDirectory(file.path);
        } else {
            // Abrir arquivo mais rápido
            this.executeTermux(`termux-open "${file.path}" 2>/dev/null &`);
        }
    }

    navigateTo(path) {
        this.loadDirectory(path);
    }

    goBack() {
        if (this.historyIndex > 0) {
            this.historyIndex--;
            this.loadDirectory(this.history[this.historyIndex]);
        }
    }

    goForward() {
        if (this.historyIndex < this.history.length - 1) {
            this.historyIndex++;
            this.loadDirectory(this.history[this.historyIndex]);
        }
    }

    goUp() {
        const parts = this.currentPath.split('/').filter(p => p);
        parts.pop();
        this.loadDirectory('/' + parts.join('/') || '/');
    }

    updateHistory(path) {
        if (this.history[this.historyIndex] !== path) {
            this.history = this.history.slice(0, this.historyIndex + 1);
            this.history.push(path);
            this.historyIndex = this.history.length - 1;
        }
    }

    updateBreadcrumb() {
        const breadcrumb = document.getElementById('breadcrumb');
        if (!breadcrumb) return;

        const parts = this.currentPath.split('/').filter(p => p);
        breadcrumb.innerHTML = '';

        const root = document.createElement('span');
        root.textContent = '/';
        root.onclick = () => this.navigateTo('/');
        breadcrumb.appendChild(root);

        let path = '';
        parts.forEach((part, index) => {
            path += '/' + part;
            const sep = document.createElement('span');
            sep.textContent = ' > ';
            breadcrumb.appendChild(sep);

            const link = document.createElement('span');
            link.textContent = part;
            const currentPath = path;
            link.onclick = () => this.navigateTo(currentPath);
            if (index === parts.length - 1) link.style.fontWeight = 'bold';
            breadcrumb.appendChild(link);
        });
    }

    updateStatus(count) {
        const selected = this.selectedFiles.size;
        const info = document.getElementById('statusInfo');
        if (info) {
            info.textContent = `${count} itens` + (selected > 0 ? ` | ${selected} selecionado(s)` : '');
        }
    }

    toggleSidebar() {
        const sidebar = document.getElementById('sidebar');
        const overlay = document.querySelector('.overlay');
        if (sidebar && overlay) {
            sidebar.classList.toggle('open');
            overlay.classList.toggle('active');
        }
    }

    toggleView() {
        const grid = document.getElementById('fileGrid');
        if (!grid) return;
        this.viewMode = this.viewMode === 'grid' ? 'list' : 'grid';
        grid.classList.toggle('list-view', this.viewMode === 'list');
    }

    refresh() {
        this.loadDirectory(this.currentPath);
    }

    showCreateMenu() {
        const modal = document.getElementById('modal');
        const title = document.getElementById('modalTitle');
        const body = document.getElementById('modalBody');
        if (!modal || !title || !body) return;

        title.textContent = 'Criar Novo';
        body.innerHTML = `
            <div style="display: flex; flex-direction: column; gap: 10px;">
                <button onclick="app.createFolder()" style="padding: 12px; border: 1px solid #ddd; background: white; border-radius: 6px; cursor: pointer;">Nova Pasta</button>
                <button onclick="app.createFile()" style="padding: 12px; border: 1px solid #ddd; background: white; border-radius: 6px; cursor: pointer;">Novo Arquivo</button>
            </div>
        `;
        modal.classList.add('show');
    }

    async createFolder() {
        this.closeModal();
        const name = prompt('Nome da pasta:');
        if (!name) return;
        try {
            await this.executeTermux(`mkdir -p "${this.currentPath}/${name}"`);
            this.refresh();
        } catch (error) {
            this.showError('Erro ao criar pasta: ' + error.message);
        }
    }

    async createFile() {
        this.closeModal();
        const name = prompt('Nome do arquivo:');
        if (!name) return;
        try {
            await this.executeTermux(`touch "${this.currentPath}/${name}"`);
            this.refresh();
        } catch (error) {
            this.showError('Erro ao criar arquivo: ' + error.message);
        }
    }

    uploadFile() {
        document.getElementById('fileInput')?.click();
    }

    async handleFileUpload(files) {
        for (let file of files) {
            try {
                const reader = new FileReader();
                reader.onload = async (e) => {
                    const base64 = btoa(e.target.result);
                    await this.executeTermux(`echo "${base64}" | base64 -d > "${this.currentPath}/${file.name}"`);
                };
                reader.readAsBinaryString(file);
            } catch (error) {
                this.showError('Erro ao fazer upload: ' + error.message);
            }
        }
        setTimeout(() => this.refresh(), 1000);
    }

    async renameFile() {
        this.hideContextMenu();
        const selected = Array.from(this.selectedFiles)[0];
        if (!selected) return;
        const oldName = selected.split('/').pop();
        const newName = prompt('Novo nome:', oldName);
        if (!newName || newName === oldName) return;
        try {
            const dir = selected.substring(0, selected.lastIndexOf('/'));
            await this.executeTermux(`mv "${selected}" "${dir}/${newName}"`);
            this.refresh();
        } catch (error) {
            this.showError('Erro ao renomear: ' + error.message);
        }
    }

    async deleteFile() {
        this.hideContextMenu();
        if (this.selectedFiles.size === 0) return;
        if (!confirm('Deseja realmente excluir os arquivos selecionados?')) return;
        try {
            for (let path of this.selectedFiles) {
                await this.executeTermux(`rm -rf "${path}"`);
            }
            this.selectedFiles.clear();
            this.refresh();
        } catch (error) {
            this.showError('Erro ao excluir: ' + error.message);
        }
    }

    async copyFile() {
        this.hideContextMenu();
        this.clipboard = Array.from(this.selectedFiles);
        this.clipboardMode = 'copy';
        this.showMessage('Arquivos copiados');
    }

    async cutFile() {
        this.hideContextMenu();
        this.clipboard = Array.from(this.selectedFiles);
        this.clipboardMode = 'cut';
        this.showMessage('Arquivos recortados');
    }

    async shareFile() {
        this.hideContextMenu();
        const selected = Array.from(this.selectedFiles)[0];
        if (!selected) return;
        try {
            await this.executeTermux(`termux-share "${selected}"`);
        } catch (error) {
            this.showError('Erro ao compartilhar: ' + error.message);
        }
    }

    async fileInfo() {
        this.hideContextMenu();
        const selected = Array.from(this.selectedFiles)[0];
        if (!selected) return;
        try {
            const info = await this.executeTermux(`stat "${selected}"`);
            const modal = document.getElementById('modal');
            const title = document.getElementById('modalTitle');
            const body = document.getElementById('modalBody');
            if (!modal || !title || !body) return;
            title.textContent = 'Propriedades';
            body.innerHTML = `<pre style="white-space: pre-wrap; font-size: 12px;">${this.escapeHtml(info)}</pre>`;
            modal.classList.add('show');
        } catch (error) {
            this.showError('Erro ao obter informacoes: ' + error.message);
        }
    }

    openFile() {
        const selected = Array.from(this.selectedFiles)[0];
        if (!selected) return;
        const file = this.currentFiles.find(f => f.path === selected);
        if (file) this.openFileFromItem(file);
        this.hideContextMenu();
    }

    searchFiles(query) {
        if (!query) {
            this.refresh();
            return;
        }
        document.querySelectorAll('.file-item').forEach(item => {
            item.style.display = item.dataset.name.toLowerCase().includes(query.toLowerCase()) ? '' : 'none';
        });
    }

    showContextMenu(x, y) {
        const menu = document.getElementById('contextMenu');
        if (!menu) return;
        menu.style.left = x + 'px';
        menu.style.top = y + 'px';
        menu.classList.add('show');
    }

    hideContextMenu() {
        document.getElementById('contextMenu')?.classList.remove('show');
    }

    closeModal() {
        document.getElementById('modal')?.classList.remove('show');
    }

    showError(message) {
        alert(message);
        console.error(message);
    }

    showMessage(message) {
        const status = document.getElementById('statusInfo');
        if (!status) return;
        const original = status.textContent;
        status.textContent = message;
        setTimeout(() => status.textContent = original, 2000);
    }
}

let app;
document.addEventListener('DOMContentLoaded', () => {
    console.log('Inicializando...');
    app = new FileManager();
});
