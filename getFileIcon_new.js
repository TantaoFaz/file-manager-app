    getFileIcon(file) {
        if (file.isDirectory) {
            return `<svg fill="#FFB84D" viewBox="0 0 24 24"><path d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z"/></svg>`;
        }

        const ext = file.name.split('.').pop().toLowerCase();

        // Ícones customizados do Minecraft
        if (ext === 'mcworld') {
            return `
                <svg viewBox="0 0 24 24" width="40" height="40">
                    <rect x="3" y="3" width="18" height="18" rx="1" fill="#795548"/>
                    <path d="M3 4C3 3.44772 3.44772 3 4 3H20C20.5523 3 21 3.44772 21 4V10H18V12H15V10H12V13H9V10H6V12H3V4Z" fill="#4CAF50"/>
                    <rect x="3" y="20" width="18" height="1" fill="#5D4037"/>
                </svg>
            `;
        }

        if (ext === 'mcpack' || ext === 'mcaddon') {
            return `
                <svg viewBox="0 0 24 24" width="40" height="40">
                    <rect x="3" y="13" width="7" height="7" rx="1" fill="#F44336" stroke="#C62828" stroke-width="1"/>
                    <rect x="11" y="13" width="7" height="7" rx="1" fill="#4CAF50" stroke="#2E7D32" stroke-width="1"/>
                    <rect x="11" y="5" width="7" height="7" rx="1" fill="#2196F3" stroke="#1565C0" stroke-width="1"/>
                    <rect x="2" y="2" width="7" height="7" rx="1" fill="#FFC107" stroke="#F57C00" stroke-width="1"/>
                </svg>
            `;
        }

        const iconMap = {
            'py': '#3776AB',
            'java': '#007396',
            'js': '#F7DF1E',
            'mjs': '#F7DF1E',
            'html': '#E34F26',
            'css': '#1572B6',
            'php': '#777BB4',
            'json': '#000000',
            'apk': '#27AE60',
            'jpg': '#3498DB',
            'jpeg': '#3498DB',
            'png': '#3498DB',
            'gif': '#FFA500',
            'svg': '#FFB13B',
            'mp3': '#9B59B6',
            'mp4': '#E67E22',
            'zip': '#95A5A6',
            'rar': '#95A5A6',
            '7z': '#95A5A6',
            'pdf': '#E74C3C',
            'txt': '#34495E',
            'log': '#34495E',
            'md': '#000000'
        };

        const color = iconMap[ext] || '#95A5A6';

        return `<svg fill="${color}" viewBox="0 0 24 24"><path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/></svg>`;
    }
