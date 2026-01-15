import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  FlatList,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Alert,
  TextInput,
  ScrollView
} from 'react-native';
import * as FileSystem from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';

export default function App() {
  const [files, setFiles] = useState([]);
  const [currentPath, setCurrentPath] = useState(FileSystem.documentDirectory);
  const [breadcrumb, setBreadcrumb] = useState(['Inicio']);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [permissionGranted, setPermissionGranted] = useState(false);

  useEffect(() => {
    requestPermissions();
  }, []);

  useEffect(() => {
    if (permissionGranted) {
      loadFiles(currentPath);
    }
  }, [currentPath, permissionGranted]);

  const requestPermissions = async () => {
    const { status } = await MediaLibrary.requestPermissionsAsync();
    if (status === 'granted') {
      setPermissionGranted(true);
    } else {
      Alert.alert('Permissao negada', 'Precisamos de permissao para acessar seus arquivos');
    }
  };

  const loadFiles = async (path) => {
    try {
      const result = await FileSystem.readDirectoryAsync(path);
      const fileList = await Promise.all(
        result.map(async (name) => {
          const filePath = path + name;
          const info = await FileSystem.getInfoAsync(filePath);
          return {
            name,
            path: filePath,
            isDirectory: info.isDirectory || false,
            size: info.size || 0,
            modificationTime: info.modificationTime || 0
          };
        })
      );
      setFiles(fileList.sort((a, b) => {
        if (a.isDirectory === b.isDirectory) {
          return a.name.localeCompare(b.name);
        }
        return a.isDirectory ? -1 : 1;
      }));
    } catch (error) {
      Alert.alert('Erro', 'Nao foi possivel carregar os arquivos: ' + error.message);
      console.error(error);
    }
  };

  const openFile = (file) => {
    if (file.isDirectory) {
      setCurrentPath(file.path + '/');
      setBreadcrumb([...breadcrumb, file.name]);
    } else {
      Alert.alert('Arquivo', 'Abrir: ' + file.name);
    }
  };

  const goBack = () => {
    if (breadcrumb.length > 1) {
      const newBreadcrumb = breadcrumb.slice(0, -1);
      const pathParts = currentPath.split('/').filter(p => p);
      pathParts.pop();
      const newPath = pathParts.length > 0 ? '/' + pathParts.join('/') + '/' : FileSystem.documentDirectory;
      setCurrentPath(newPath);
      setBreadcrumb(newBreadcrumb);
    }
  };

  const formatSize = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const getFileIcon = (file) => {
    if (file.isDirectory) return 'DIR';
    const ext = file.name.split('.').pop().toLowerCase();
    const icons = {
      'jpg': 'IMG', 'jpeg': 'IMG', 'png': 'IMG', 'gif': 'IMG',
      'pdf': 'PDF', 'doc': 'DOC', 'docx': 'DOC', 'txt': 'TXT',
      'mp3': 'MP3', 'wav': 'WAV', 'm4a': 'M4A',
      'mp4': 'MP4', 'avi': 'AVI', 'mkv': 'MKV',
      'zip': 'ZIP', 'rar': 'RAR', '7z': '7Z'
    };
    return icons[ext] || 'FILE';
  };

  const renderFile = ({ item }) => (
    <TouchableOpacity
      style={[styles.fileItem, selectedFiles.includes(item.path) && styles.fileItemSelected]}
      onPress={() => openFile(item)}
    >
      <View style={styles.fileIcon}>
        <Text style={styles.fileIconText}>{getFileIcon(item)}</Text>
      </View>
      <View style={styles.fileInfo}>
        <Text style={styles.fileName} numberOfLines={2}>{item.name}</Text>
        {!item.isDirectory && (
          <Text style={styles.fileMeta}>{formatSize(item.size)}</Text>
        )}
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      
      <View style={styles.header}>
        <TouchableOpacity style={styles.menuButton} onPress={() => setSidebarOpen(!sidebarOpen)}>
          <Text style={styles.menuIcon}>☰</Text>
        </TouchableOpacity>
        
        <ScrollView horizontal style={styles.breadcrumb} showsHorizontalScrollIndicator={false}>
          <Text style={styles.breadcrumbText}>{breadcrumb.join(' > ')}</Text>
        </ScrollView>
        
        <TouchableOpacity style={styles.searchButton}>
          <Text>🔍</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.toolbar}>
        {breadcrumb.length > 1 && (
          <TouchableOpacity style={styles.toolbarButton} onPress={goBack}>
            <Text style={styles.toolbarButtonText}>← Voltar</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={[styles.toolbarButton, styles.toolbarButtonPrimary]}>
          <Text style={styles.toolbarButtonTextWhite}>+ Nova Pasta</Text>
        </TouchableOpacity>
      </View>

      {!permissionGranted ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateText}>Sem permissao para acessar arquivos</Text>
          <TouchableOpacity style={styles.primaryButton} onPress={requestPermissions}>
            <Text style={styles.primaryButtonText}>Conceder Permissao</Text>
          </TouchableOpacity>
        </View>
      ) : files.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateText}>Pasta vazia</Text>
        </View>
      ) : (
        <FlatList
          data={files}
          renderItem={renderFile}
          keyExtractor={(item) => item.path}
          numColumns={3}
          contentContainerStyle={styles.fileGrid}
        />
      )}

      <View style={styles.statusBar}>
        <Text style={styles.statusText}>{files.length} itens</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fafafa'
  },
  header: {
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0'
  },
  menuButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center'
  },
  menuIcon: {
    fontSize: 20
  },
  breadcrumb: {
    flex: 1,
    marginHorizontal: 12
  },
  breadcrumbText: {
    fontSize: 14,
    color: '#666'
  },
  searchButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center'
  },
  toolbar: {
    backgroundColor: '#fff',
    flexDirection: 'row',
    padding: 12,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0'
  },
  toolbarButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: '#fff'
  },
  toolbarButtonPrimary: {
    backgroundColor: '#2196F3',
    borderColor: '#2196F3'
  },
  toolbarButtonText: {
    fontSize: 14,
    color: '#333'
  },
  toolbarButtonTextWhite: {
    fontSize: 14,
    color: '#fff'
  },
  fileGrid: {
    padding: 16
  },
  fileItem: {
    flex: 1,
    margin: 6,
    padding: 12,
    backgroundColor: '#fff',
    borderRadius: 8,
    alignItems: 'center',
    minHeight: 100
  },
  fileItemSelected: {
    backgroundColor: '#e3f2fd'
  },
  fileIcon: {
    width: 48,
    height: 48,
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8
  },
  fileIconText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#666'
  },
  fileInfo: {
    alignItems: 'center',
    width: '100%'
  },
  fileName: {
    fontSize: 12,
    color: '#333',
    textAlign: 'center',
    marginBottom: 4
  },
  fileMeta: {
    fontSize: 10,
    color: '#999'
  },
  statusBar: {
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0'
  },
  statusText: {
    fontSize: 11,
    color: '#666'
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32
  },
  emptyStateText: {
    fontSize: 16,
    color: '#999',
    marginBottom: 16
  },
  primaryButton: {
    backgroundColor: '#2196F3',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600'
  }
});
