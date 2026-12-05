import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  Alert,
  StyleSheet,
} from 'react-native';
import {
  getGhostingCulinaryDestinations,
  getPaceFoodLearning,
  getSavedPaceUrl,
  savePaceUrl,
} from '../services/ApiService';

export default function PartnerScreen({ navigation }) {
  const [destinations, setDestinations] = useState([]);
  const [ghostingError, setGhostingError] = useState('');
  const [paceMaterials, setPaceMaterials] = useState([]);
  const [paceError, setPaceError] = useState('');
  const [paceUrlInput, setPaceUrlInput] = useState('');
  const [showPaceConfig, setShowPaceConfig] = useState(false);
  const [loading, setLoading] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    setGhostingError('');
    setPaceError('');

    const savedUrl = await getSavedPaceUrl();
    setPaceUrlInput(savedUrl);

    try {
      const dests = await getGhostingCulinaryDestinations();
      setDestinations(dests);
    } catch (err) {
      setGhostingError(err.message);
    }

    try {
      const paceData = await getPaceFoodLearning(savedUrl);
      setPaceMaterials(paceData.materials);
    } catch (err) {
      setPaceMaterials([]);
      setPaceError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleSavePaceUrl = async () => {
    if (!paceUrlInput.trim().startsWith('http')) {
      return Alert.alert('Validasi URL', 'Masukkan URL lengkap yang diawali http:// atau https://');
    }
    const normalized = await savePaceUrl(paceUrlInput);
    setPaceUrlInput(normalized);
    setShowPaceConfig(false);
    loadAll();
  };

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={loadAll} />}
    >
      <Text style={styles.title}>Ekosistem Mitra</Text>
      <Text style={styles.subtitle}>
        Integrasi langsung dengan layanan GHOSTING (Wisata Kuliner) dan PACE (Edukasi Kosakata Gizi).
      </Text>

      {/* --- SEKSI 1: GHOSTING --- */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>1. Destinasi Kuliner (GHOSTING)</Text>
        <Text style={styles.sourceTag}>stw.stei.site</Text>
      </View>

      {ghostingError ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>Gagal memuat GHOSTING: {ghostingError}</Text>
        </View>
      ) : destinations.length === 0 ? (
        <Text style={styles.muted}>Memuat destinasi kuliner...</Text>
      ) : (
        destinations.map((dest) => (
          <TouchableOpacity
            key={dest.id}
            style={styles.card}
            onPress={() => navigation.navigate('DestinationDetail', { destinationId: dest.id, title: dest.name })}
          >
            <Text style={styles.regionTag}>{dest.region?.toUpperCase() || 'INDONESIA'} · KULINER</Text>
            <Text style={styles.cardTitle}>{dest.name}</Text>
            <Text style={styles.cardDesc} numberOfLines={2}>
              {dest.description}
            </Text>
            <Text style={styles.linkText}>Lihat cerita & cek gizi kuliner →</Text>
          </TouchableOpacity>
        ))
      )}

      {/* --- SEKSI 2: PACE --- */}
      <View style={[styles.sectionHeader, { marginTop: 20 }]}>
        <Text style={styles.sectionTitle}>2. Kosakata Gizi & Porsi (PACE)</Text>
        <TouchableOpacity onPress={() => setShowPaceConfig(!showPaceConfig)}>
          <Text style={styles.configLink}>{showPaceConfig ? 'Tutup URL' : 'Atur URL'}</Text>
        </TouchableOpacity>
      </View>

      {showPaceConfig && (
        <View style={styles.configBox}>
          <Text style={styles.configLabel}>Base URL API PACE:</Text>
          <TextInput
            style={styles.input}
            autoCapitalize="none"
            autoCorrect={false}
            value={paceUrlInput}
            onChangeText={setPaceUrlInput}
            placeholder="https://nama-pace.stei.site/api"
          />
          <TouchableOpacity style={styles.saveUrlBtn} onPress={handleSavePaceUrl}>
            <Text style={styles.saveUrlBtnText}>Simpan & Muat Ulang PACE</Text>
          </TouchableOpacity>
        </View>
      )}

      {paceError ? (
        <View style={styles.warnBox}>
          <Text style={styles.warnText}>{paceError}</Text>
        </View>
      ) : paceMaterials.length === 0 ? (
        <Text style={styles.muted}>Memuat materi food-vocabulary dari PACE...</Text>
      ) : (
        paceMaterials.map((mat) => (
          <View key={mat.id} style={styles.card}>
            <Text style={styles.regionTag}>PACE · FOOD VOCABULARY</Text>
            <Text style={styles.cardTitle}>{mat.title}</Text>
            <Text style={styles.cardDesc}>{mat.content}</Text>
          </View>
        ))
      )}

      <View style={{ height: 32 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 18, backgroundColor: '#F8FAFC' },
  title: { fontSize: 22, fontWeight: 'bold', color: '#0F172A', marginTop: 10 },
  subtitle: { fontSize: 13, color: '#64748B', marginBottom: 16, marginTop: 4 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#0F172A' },
  sourceTag: { fontSize: 11, color: '#0F766E', backgroundColor: '#CCFBF1', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, fontWeight: '600' },
  configLink: { fontSize: 12, color: '#0F766E', fontWeight: 'bold' },
  configBox: { backgroundColor: '#FFF', padding: 12, borderRadius: 10, borderWidth: 1, borderColor: '#CBD5E1', marginBottom: 12 },
  configLabel: { fontSize: 12, fontWeight: '600', color: '#334155', marginBottom: 6 },
  input: { backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, padding: 10, marginBottom: 8 },
  saveUrlBtn: { backgroundColor: '#0F766E', padding: 10, borderRadius: 8, alignItems: 'center' },
  saveUrlBtnText: { color: '#FFF', fontWeight: 'bold', fontSize: 13 },
  card: { backgroundColor: '#FFF', padding: 15, borderRadius: 12, marginBottom: 10, borderWidth: 1, borderColor: '#E2E8F0' },
  regionTag: { fontSize: 11, fontWeight: 'bold', color: '#0F766E', marginBottom: 4 },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: '#1E293B', marginBottom: 4 },
  cardDesc: { fontSize: 13, color: '#475569', lineHeight: 20 },
  linkText: { fontSize: 12, fontWeight: 'bold', color: '#0F766E', marginTop: 8 },
  errorBox: { backgroundColor: '#FEE2E2', padding: 12, borderRadius: 10, marginBottom: 10 },
  errorText: { color: '#991B1B', fontSize: 13 },
  warnBox: { backgroundColor: '#FEF3C7', padding: 12, borderRadius: 10, marginBottom: 10 },
  warnText: { color: '#92400E', fontSize: 13 },
  muted: { color: '#64748B', fontSize: 13, marginBottom: 10 },
});
