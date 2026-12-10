import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, Switch, TouchableOpacity, ScrollView, Alert, StyleSheet } from 'react-native';
import { getMyProfile, saveProfile, logoutUser } from '../services/ApiService';

export default function ProfileScreen({ user, onLogout }) {
  const [profileId, setProfileId] = useState(null);
  const [age, setAge] = useState('20');
  const [weight, setWeight] = useState('65');
  const [height, setHeight] = useState('170');
  const [hasDiabetes, setHasDiabetes] = useState(false);
  const [hasHypertension, setHasHypertension] = useState(false);
  const [isPregnant, setIsPregnant] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const p = await getMyProfile(user.id);
        if (p) {
          setProfileId(p.id);
          setAge(String(p.age || 20));
          setWeight(String(p.weight || 65));
          setHeight(String(p.height || 170));
          setHasDiabetes(Boolean(p.has_diabetes));
          setHasHypertension(Boolean(p.has_hypertension));
          setIsPregnant(Boolean(p.is_pregnant));
        }
      } catch (err) {
        console.error(err);
      }
    })();
  }, [user.id]);

  const handleSave = async () => {
    const numAge = Number(age);
    const numWeight = Number(weight);
    const numHeight = Number(height);

    if (!Number.isFinite(numAge) || numAge < 5 || numAge > 120) {
      return Alert.alert('Validasi Usia', 'Masukkan usia yang wajar (5 - 120 tahun).');
    }
    if (!Number.isFinite(numWeight) || numWeight < 15 || numWeight > 300) {
      return Alert.alert('Validasi Berat Badan', 'Masukkan berat badan antara 15 - 300 kg.');
    }
    if (!Number.isFinite(numHeight) || numHeight < 80 || numHeight > 250) {
      return Alert.alert('Validasi Tinggi Badan', 'Masukkan tinggi badan antara 80 - 250 cm.');
    }

    setSaving(true);
    try {
      const saved = await saveProfile(
        user.id,
        {
          age: numAge,
          weight: numWeight,
          height: numHeight,
          has_diabetes: hasDiabetes,
          has_hypertension: hasHypertension,
          is_pregnant: isPregnant,
        },
        profileId
      );
      setProfileId(saved.id);
      Alert.alert('Berhasil', 'Profil disimpan & batas harian otomatis diperbarui oleh server!');
    } catch (err) {
      Alert.alert('Gagal', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logoutUser();
    onLogout();
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Profil Kesehatan</Text>
      <Text style={styles.email}>{user.email}</Text>

      <Text style={styles.label}>Usia (tahun)</Text>
      <TextInput style={styles.input} keyboardType="numeric" placeholder="20" placeholderTextColor="#94A3B8" value={age} onChangeText={setAge} />

      <Text style={styles.label}>Berat Badan (kg)</Text>
      <TextInput style={styles.input} keyboardType="numeric" placeholder="60" placeholderTextColor="#94A3B8" value={weight} onChangeText={setWeight} />

      <Text style={styles.label}>Tinggi Badan (cm)</Text>
      <TextInput style={styles.input} keyboardType="numeric" placeholder="170" placeholderTextColor="#94A3B8" value={height} onChangeText={setHeight} />

      <View style={styles.switchRow}>
        <Text style={styles.switchLabel}>Riwayat Diabetes (Batasi Gula)</Text>
        <Switch value={hasDiabetes} onValueChange={setHasDiabetes} />
      </View>
      <View style={styles.switchRow}>
        <Text style={styles.switchLabel}>Riwayat Hipertensi (Batasi Garam)</Text>
        <Switch value={hasHypertension} onValueChange={setHasHypertension} />
      </View>
      <View style={styles.switchRow}>
        <Text style={styles.switchLabel}>Sedang Hamil (Batasi Kafein & Alkohol = 0)</Text>
        <Switch value={isPregnant} onValueChange={setIsPregnant} />
      </View>

      <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
        <Text style={styles.saveBtnText}>
          {saving ? 'Menyimpan...' : 'Simpan & Hitung Batas Harian'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Text style={styles.logoutText}>Keluar Akun</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 18, backgroundColor: '#F8FAFC' },
  title: { fontSize: 22, fontWeight: 'bold', color: '#0F172A', marginTop: 10 },
  email: { fontSize: 13, color: '#64748B', marginBottom: 16 },
  label: { fontSize: 13, fontWeight: '600', color: '#334155', marginBottom: 4 },
  input: { backgroundColor: '#FFF', color: '#0F172A', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, padding: 10, marginBottom: 12 },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#FFF', padding: 12, borderRadius: 8, marginBottom: 8 },
  switchLabel: { color: '#1E293B', fontSize: 13.5, flex: 1, paddingRight: 8 },
  saveBtn: { backgroundColor: '#0F766E', padding: 14, borderRadius: 10, alignItems: 'center', marginTop: 12 },
  saveBtnText: { color: '#FFF', fontWeight: 'bold' },
  logoutBtn: { padding: 14, alignItems: 'center', marginTop: 10, marginBottom: 30 },
  logoutText: { color: '#DC2626', fontWeight: 'bold' },
});
