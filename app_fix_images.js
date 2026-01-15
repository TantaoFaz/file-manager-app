// Substituir a função loadThumbnail no app.js

async loadThumbnail(file, item) {
    const ext = file.name.split('.').pop().toLowerCase();
    const iconDiv = item.querySelector('.file-icon');
    
    if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'].includes(ext)) {
        try {
            // Ler imagem como base64
            const base64 = await this.executeTermux(`base64 "${file.path}" 2>/dev/null | tr -d '\n'`);
            if (base64 && base64.length > 0 && !base64.includes('No such file')) {
                const mimeTypes = {
                    'jpg': 'image/jpeg',
                    'jpeg': 'image/jpeg',
                    'png': 'image/png',
                    'gif': 'image/gif',
                    'webp': 'image/webp',
                    'bmp': 'image/bmp'
                };
                const mime = mimeTypes[ext] || 'image/jpeg';
                iconDiv.innerHTML = `<img src="data:${mime};base64,${base64}" style="width: 70px; height: 70px; object-fit: cover; border-radius: 4px;">`;
            }
        } catch (e) {
            console.log('Erro ao carregar thumbnail:', e);
        }
    }
}
