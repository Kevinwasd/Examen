import React, { useState, useEffect } from 'react';
import { SafeAreaView, View, Text, FlatList, TextInput, TouchableOpacity, Alert, ToastAndroid, StyleSheet, StatusBar, Switch } from 'react-native';
import { NativeModules } from 'react-native';

const { DualStorage } = NativeModules;

// --------------------------------------------------------
// PATRÓN REPOSITORIO (Ingeniería Exigida)
// La UI nunca llama directamente al NativeModule. Pasa por aquí.
// --------------------------------------------------------
const StorageRepository = {
  fetchData: async (dbType: 'SQL' | 'NoSQL') => {
    return await DualStorage.getItems(dbType);
  },
  saveData: async (dbType: 'SQL' | 'NoSQL', item: {id: string, title: string, subtitle: string}) => {
    return await DualStorage.saveItem(dbType, item.id, item.title, item.subtitle);
  },
  deleteData: async (dbType: 'SQL' | 'NoSQL', id: string) => {
    return await DualStorage.deleteItem(dbType, id);
  }
};

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<'LIST' | 'FORM'>('LIST');
  const [items, setItems] = useState<any[]>([]);
  const [editingItem, setEditingItem] = useState<any>(null);

  // Estado del Switch de Base de Datos
  const [dbType, setDbType] = useState<'SQL' | 'NoSQL'>('SQL');

  const [inputTitle, setInputTitle] = useState('');
  const [inputSubtitle, setInputSubtitle] = useState('');

  // Reactividad Instantánea: Cargar datos al iniciar o cambiar el Switch [cite: 26]
  useEffect(() => {
    loadItems();
  }, [dbType]);

  const loadItems = async () => {
    try {
      const data = await StorageRepository.fetchData(dbType);
      setItems(data);
    } catch (e) {
      console.error(e);
    }
  };

  const toggleDatabase = () => {
    setDbType(prev => prev === 'SQL' ? 'NoSQL' : 'SQL');
  };

  const handleSave = async () => {
    if (!inputTitle.trim() || !inputSubtitle.trim()) {
      Alert.alert('Error', 'Completa los campos.');
      return;
    }
    const idToSave = editingItem ? editingItem.id : Date.now().toString();
    await StorageRepository.saveData(dbType, { id: idToSave, title: inputTitle, subtitle: inputSubtitle });
    ToastAndroid.show(`Guardado en ${dbType}`, ToastAndroid.SHORT);

    setInputTitle('');
    setInputSubtitle('');
    setCurrentScreen('LIST');
    loadItems(); // Recargar la lista reactivamente
  };

  const handleDelete = (id: string) => {
    Alert.alert('Eliminar', `¿Borrar este elemento de ${dbType}?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: async () => {
          await StorageRepository.deleteData(dbType, id);
          ToastAndroid.show(`Eliminado de ${dbType}`, ToastAndroid.LONG);
          loadItems();
        }
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar backgroundColor="#f4f3ef" barStyle="dark-content" />

      {/* APP BAR CON SWITCH E INDICADOR [cite: 25, 27] */}
      <View style={styles.appBar}>
        <Text style={styles.headerTitle}>Almacenamiento</Text>
        <View style={styles.switchContainer}>
          <Text style={styles.switchLabel}>SQL</Text>
          <Switch
            value={dbType === 'NoSQL'}
            onValueChange={toggleDatabase}
            trackColor={{ false: '#767577', true: '#81b0ff' }}
            thumbColor={dbType === 'NoSQL' ? '#38bdf8' : '#f4f3f4'}
          />
          <Text style={styles.switchLabel}>NoSQL</Text>
        </View>
      </View>

      {/* INDICADOR DE ORIGEN ACTIVO (Chip)  */}
      <View style={styles.chipContainer}>
        <View style={[styles.chip, dbType === 'SQL' ? styles.chipSql : styles.chipNosql]}>
          <Text style={styles.chipText}>
            Actualmente leyendo desde: {dbType === 'SQL' ? 'SQLite (Relacional)' : 'JSON Store (No Relacional)'}
          </Text>
        </View>
      </View>

      {currentScreen === 'LIST' ? (
        <View style={styles.container}>
          <FlatList
            data={items}
            keyExtractor={item => item.id}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.card}
                activeOpacity={0.7}
                onPress={() => {
                  setEditingItem(item);
                  setInputTitle(item.title);
                  setInputSubtitle(item.subtitle);
                  setCurrentScreen('FORM');
                }}
                onLongPress={() => handleDelete(item.id)}
              >
                <View style={styles.cardTextContainer}>
                  <Text style={styles.cardTitle}>{item.title}</Text>
                  <Text style={styles.cardSubtitle}>{item.subtitle}</Text>
                </View>
                <TouchableOpacity style={styles.inlineDeleteButton} onPress={() => handleDelete(item.id)}>
                  <Text style={styles.inlineDeleteText}>✕</Text>
                </TouchableOpacity>
              </TouchableOpacity>
            )}
          />
          <TouchableOpacity style={styles.fab} onPress={() => { setEditingItem(null); setCurrentScreen('FORM'); }}>
            <Text style={styles.fabText}>+</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.container}>
          <View style={styles.formContainer}>
            <Text style={styles.label}>Título ({dbType})</Text>
            <TextInput style={styles.input} value={inputTitle} onChangeText={setInputTitle} />
            <Text style={styles.label}>Subtítulo ({dbType})</Text>
            <TextInput style={styles.input} value={inputSubtitle} onChangeText={setInputSubtitle} />
            <View style={styles.buttonGroup}>
              <TouchableOpacity style={[styles.btn, styles.btnSecondary]} onPress={() => setCurrentScreen('LIST')}>
                <Text style={styles.btnTextSecondary}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.btn, styles.btnPrimary]} onPress={handleSave}>
                <Text style={styles.btnTextPrimary}>Guardar en {dbType}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f4f3ef' },
  appBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingTop: 20, paddingBottom: 10 },
  headerTitle: { fontSize: 22, fontWeight: '700', color: '#1d1b20' },
  switchContainer: { flexDirection: 'row', alignItems: 'center' },
  switchLabel: { fontSize: 14, fontWeight: 'bold', marginHorizontal: 5 },
  chipContainer: { paddingHorizontal: 16, paddingBottom: 10 },
  chip: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 16, alignSelf: 'flex-start' },
  chipSql: { backgroundColor: '#c8e6c9' },
  chipNosql: { backgroundColor: '#ffcc80' },
  chipText: { fontSize: 12, fontWeight: '600', color: '#1d1b20' },
  container: { flex: 1, paddingHorizontal: 16 },
  listContent: { paddingBottom: 100 },
  card: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 12, alignItems: 'center', elevation: 2 },
  cardTextContainer: { flex: 1, paddingRight: 24 },
  cardTitle: { fontSize: 16, fontWeight: '600', color: '#1d1b20' },
  cardSubtitle: { fontSize: 14, color: '#49454f', marginTop: 2 },
  inlineDeleteButton: { padding: 8 },
  inlineDeleteText: { color: '#ba1a1a', fontSize: 18, fontWeight: 'bold' },
  fab: { position: 'absolute', bottom: 24, right: 24, backgroundColor: '#e8def8', width: 56, height: 56, borderRadius: 16, justifyContent: 'center', alignItems: 'center', elevation: 4 },
  fabText: { fontSize: 28, color: '#21182a', lineHeight: 32 },
  formContainer: { marginTop: 10, backgroundColor: '#fff', padding: 20, borderRadius: 20, elevation: 1 },
  label: { fontSize: 14, fontWeight: '600', color: '#49454f', marginBottom: 6 },
  input: { backgroundColor: '#f4f3ef', borderRadius: 8, paddingHorizontal: 16, paddingVertical: 12, fontSize: 16, color: '#1d1b20', marginBottom: 20, borderWidth: 1, borderColor: '#79747e' },
  buttonGroup: { flexDirection: 'row', justifyContent: 'flex-end', gap: 12, marginTop: 10 },
  btn: { paddingVertical: 10, paddingHorizontal: 24, borderRadius: 100, justifyContent: 'center', alignItems: 'center' },
  btnPrimary: { backgroundColor: '#6750a4' },
  btnSecondary: { backgroundColor: 'transparent', borderWidth: 1, borderColor: '#79747e' },
  btnTextPrimary: { color: '#fff', fontWeight: '600', fontSize: 14 },
  btnTextSecondary: { color: '#6750a4', fontWeight: '600', fontSize: 14 }
});