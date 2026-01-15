// Adaptador para substituir comandos Termux por Cordova File API
class CordovaFileAdapter {
    constructor() {
        this.fs = null;
        this.init();
    }

    init() {
        document.addEventListener('deviceready', () => {
            console.log('Cordova ready!');
            if (window.cordova && window.cordova.file) {
                this.fs = window.cordova.file.externalRootDirectory;
                console.log('File system:', this.fs);
            }
        });
    }

    async listDirectory(path) {
        return new Promise((resolve, reject) => {
            window.resolveLocalFileSystemURL(path, 
                (dirEntry) => {
                    const reader = dirEntry.createReader();
                    reader.readEntries(
                        (entries) => {
                            const files = entries.map(entry => ({
                                name: entry.name,
                                path: entry.nativeURL,
                                isDirectory: entry.isDirectory,
                                size: 0,
                                permissions: 'drwxr-xr-x',
                                modified: new Date().toISOString()
                            }));
                            resolve(files);
                        },
                        (error) => reject(error)
                    );
                },
                (error) => reject(error)
            );
        });
    }

    async createDirectory(path, name) {
        return new Promise((resolve, reject) => {
            window.resolveLocalFileSystemURL(path,
                (dirEntry) => {
                    dirEntry.getDirectory(name, {create: true}, 
                        () => resolve(),
                        (error) => reject(error)
                    );
                },
                (error) => reject(error)
            );
        });
    }

    async deleteFile(path) {
        return new Promise((resolve, reject) => {
            window.resolveLocalFileSystemURL(path,
                (entry) => {
                    if (entry.isDirectory) {
                        entry.removeRecursively(() => resolve(), (error) => reject(error));
                    } else {
                        entry.remove(() => resolve(), (error) => reject(error));
                    }
                },
                (error) => reject(error)
            );
        });
    }

    async renameFile(oldPath, newName) {
        return new Promise((resolve, reject) => {
            window.resolveLocalFileSystemURL(oldPath,
                (entry) => {
                    const parentPath = oldPath.substring(0, oldPath.lastIndexOf('/'));
                    window.resolveLocalFileSystemURL(parentPath,
                        (parentEntry) => {
                            entry.moveTo(parentEntry, newName, 
                                () => resolve(),
                                (error) => reject(error)
                            );
                        },
                        (error) => reject(error)
                    );
                },
                (error) => reject(error)
            );
        });
    }
}

window.cordovaAdapter = new CordovaFileAdapter();
