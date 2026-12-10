import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  Alert,
  Keyboard,
  StyleSheet,
} from 'react-native';
import { getFoods, logIntake } from '../services/ApiService';

export default function IntakeScreen({ user, route, initialSearch = '' }) {
  const routeQuery = route?.params?.prefillSearch ?? initialSearch;
  const [foods, setFoods] = useState([]);
  const [search, setSearch] = useState(routeQuery);
  const [selectedFood, setSelectedFood] = useState(null);
  const [portion, setPortion] = useState('1');
  const [submitting, setSubmitting] = useState(false);

  const fetchFoods = async (q = '') => {
    try {
      const items = await getFoods(q);
      setFoods(items);
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  useEffect(() => {
    const nextQ = route?.params?.prefillSearch ?? initialSearch;
    setSearch(nextQ);
    fetchFoods(nextQ);
  }, [route?.params?.prefillSearch, initialSearch]);

  const handleSearch = (text) => {
    setSearch(text);
    fetchFoods(text);
  };

  const handleSave = async () => {
    if (!selectedFood) {
      return Alert.alert('Pilih Makanan', 'Klik salah satu makanan di daftar terlebih dahulu.');
    }
    const parsedPortion = Number(portion);
    if (!Number.isFinite(parsedPortion) || parsedPortion <= 0 || parsedPortion > 20) {
      return Alert.alert('Validasi Porsi', 'Masukkan jumlah porsi yang valid (antara 0.1 sampai 20).');
    }

    setSubmitting(true);
    try {
      const saved = await logIntake(user.id, selectedFood, parsedPortion);
      Keyboard.dismiss();
      Alert.alert(
        'Tercatat!',
        saved?._merged
          ? `${selectedFood.name} ditambah +${parsedPortion} porsi (total hari ini: ${saved._totalPortion} porsi).`
          : `${selectedFood.name} (${parsedPortion} porsi) berhasil disimpan ke riwayat hari ini.`
      );
      setSelectedFood(null);
      setPortion('1');
    } catch (err) {
      Alert.alert('Gagal Menyimpan', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelSelection = () => {
    Keyboard.dismiss();
    setSelectedFood(null);
    setPortion('1');
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Catat Asupan</Text>
      <View style={styles.searchRow}>
        <TextInput
          style={styles.searchInput}
          placeholder="Cari makanan/kuliner daerah (mis. Purbayan, Kopi)..."
          placeholderTextColor="#94A3B8"
          value={search}
          onChangeText={handleSearch}
        />
        {search ? (
          <TouchableOpacity style={styles.clearBtn} onPress={() => handleSearch('')}>
            <Text style={styles.clearBtnText}>Reset</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <FlatList
        data={foods}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={
          <Text style={styles.emptyText}>Tidak ada menu yang cocok di katalog.</Text>
        }
        renderItem={({ item }) => {
          const active = selectedFood?.id === item.id;
          return (
            <TouchableOpacity
              style={[styles.foodCard, active && styles.foodCardActive]}
              onPress={() => {
                if (active) {
                  handleCancelSelection();
                } else {
                  setSelectedFood(item);
                  setPortion('1');
                }
              }}
            >
              <Text style={styles.foodName}>{item.name}</Text>
              <Text style={styles.categoryText}>
                {item.category || 'Umum'} · Takaran: {item.portion_label || '1 porsi'}
              </Text>
              <Text style={styles.nutrientText}>
                Gula: {item.sugar || 0}g · Garam: {item.salt || 0}g · Lemak: {item.fat || 0}g · Kafein: {item.caffeine || 0}mg
              </Text>
            </TouchableOpacity>
          );
        }}
      />

      {selectedFood && (
        <View style={styles.bottomPanel}>
          <View style={styles.panelHeader}>
            <Text style={styles.selectedLabel} numberOfLines={1}>
              Dipilih: {selectedFood.name}
            </Text>
            <TouchableOpacity
              style={styles.cancelSelectionBtn}
              onPress={handleCancelSelection}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={styles.cancelSelectionText}>✕ Batal</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.row}>
            <TextInput
              style={styles.portionInput}
              keyboardType="decimal-pad"
              value={portion}
              onChangeText={setPortion}
              placeholder="Porsi"
              placeholderTextColor="#94A3B8"
            />
            <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={submitting}>
              <Text style={styles.saveBtnText}>
                {submitting ? 'Menyimpan...' : 'Simpan Asupan'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 18, backgroundColor: '#F8FAFC' },
  title: { fontSize: 22, fontWeight: 'bold', color: '#0F172A', marginTop: 10, marginBottom: 12 },
  searchRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  searchInput: { flex: 1, backgroundColor: '#FFF', color: '#0F172A', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 10, padding: 12 },
  clearBtn: { backgroundColor: '#E2E8F0', justifyContent: 'center', paddingHorizontal: 14, borderRadius: 10 },
  clearBtnText: { color: '#334155', fontWeight: '600', fontSize: 12 },
  emptyText: { textAlign: 'center', color: '#64748B', marginTop: 24 },
  foodCard: { backgroundColor: '#FFF', padding: 14, borderRadius: 10, marginBottom: 8, borderWidth: 1, borderColor: '#E2E8F0' },
  foodCardActive: { borderColor: '#0F766E', backgroundColor: '#F0FDFA' },
  foodName: { fontSize: 15, fontWeight: 'bold', color: '#1E293B' },
  categoryText: { fontSize: 11, color: '#0F766E', fontWeight: '600', marginTop: 2 },
  nutrientText: { fontSize: 12, color: '#64748B', marginTop: 4 },
  bottomPanel: { backgroundColor: '#FFF', padding: 14, borderRadius: 12, borderWidth: 1, borderColor: '#CBD5E1', marginTop: 6 },
  panelHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, gap: 8 },
  selectedLabel: { flex: 1, fontWeight: 'bold', color: '#0F766E', fontSize: 14 },
  cancelSelectionBtn: { backgroundColor: '#F1F5F9', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  cancelSelectionText: { color: '#475569', fontSize: 12, fontWeight: '700' },
  row: { flexDirection: 'row', gap: 10 },
  portionInput: { width: 80, backgroundColor: '#FFF', color: '#0F172A', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, padding: 10, textAlign: 'center' },
  saveBtn: { flex: 1, backgroundColor: '#0F766E', borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  saveBtnText: { color: '#FFF', fontWeight: 'bold' },
});
