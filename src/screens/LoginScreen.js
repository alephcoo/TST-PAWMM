import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { loginUser, registerUser } from '../services/ApiService';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginScreen({ onLoginSuccess }) {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();

    if (!cleanEmail || !password || (isRegister && !cleanName)) {
      return Alert.alert('Validasi', 'Semua kolom wajib diisi.');
    }
    if (!EMAIL_REGEX.test(cleanEmail)) {
      return Alert.alert('Validasi Email', 'Format alamat email tidak valid.');
    }
    if (password.length < 8) {
      return Alert.alert('Validasi Password', 'Password minimal 8 karakter.');
    }

    setLoading(true);
    try {
      if (isRegister) {
        await registerUser(cleanName, cleanEmail, password);
      }
      const res = await loginUser(cleanEmail, password);
      onLoginSuccess(res.record);
    } catch (err) {
      Alert.alert('Gagal', err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>BatasKu</Text>
      <Text style={styles.subtitle}>
        {isRegister ? 'Buat Akun Baru' : 'Kendalikan Batas Gula, Garam & Lemakmu'}
      </Text>

      {isRegister && (
        <>
          <Text style={styles.fieldLabel}>Nama Lengkap</Text>
          <TextInput
            style={styles.input}
            placeholder="Contoh: Budi Santoso"
            placeholderTextColor="#94A3B8"
            value={name}
            onChangeText={setName}
          />
        </>
      )}

      <Text style={styles.fieldLabel}>Alamat Email</Text>
      <TextInput
        style={styles.input}
        placeholder="contoh@email.com"
        placeholderTextColor="#94A3B8"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />

      <Text style={styles.fieldLabel}>Password</Text>
      <TextInput
        style={styles.input}
        placeholder="Minimal 8 karakter"
        placeholderTextColor="#94A3B8"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      <TouchableOpacity style={styles.btn} onPress={handleSubmit} disabled={loading}>
        <Text style={styles.btnText}>
          {loading ? 'Memproses...' : isRegister ? 'Daftar & Masuk' : 'Masuk'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => setIsRegister(!isRegister)}>
        <Text style={styles.switchText}>
          {isRegister ? 'Sudah punya akun? Masuk di sini' : 'Belum punya akun? Daftar sekarang'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#F8FAFC' },
  title: { fontSize: 32, fontWeight: 'bold', color: '#0F766E', textAlign: 'center' },
  subtitle: { fontSize: 14, color: '#64748B', textAlign: 'center', marginBottom: 24, marginTop: 4 },
  fieldLabel: { fontSize: 12.5, fontWeight: '600', color: '#334155', marginBottom: 5 },
  input: {
    backgroundColor: '#FFFFFF',
    color: '#0F172A',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    padding: 13,
    marginBottom: 12,
    fontSize: 14,
  },
  btn: { backgroundColor: '#0F766E', padding: 15, borderRadius: 10, alignItems: 'center', marginTop: 6 },
  btnText: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 16 },
  switchText: { color: '#0F766E', textAlign: 'center', marginTop: 18, fontWeight: '600' },
});
