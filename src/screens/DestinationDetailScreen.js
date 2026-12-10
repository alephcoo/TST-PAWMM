import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, StyleSheet } from 'react-native';
import { getGhostingDestinationDetail, getFoods } from '../services/ApiService';

export default function DestinationDetailScreen({ route, navigation }) {
  const { destinationId } = route.params || {};
  const [detail, setDetail] = useState(null);
  const [relatedFoods, setRelatedFoods] = useState([]);
  const [filterHint, setFilterHint] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [destData, allFoods] = await Promise.all([
          getGhostingDestinationDetail(destinationId),
          getFoods(''),
        ]);
        setDetail(destData);

        const regionKey = (destData?.region || '').trim();
        const nameWords = (destData?.name || '')
          .split(/\s+/)
          .filter((w) => w.length > 4 && w.toLowerCase() !== 'kampung' && w.toLowerCase() !== 'wisata');

        const matched = allFoods.filter((f) => {
          const hay = `${f.name || ''} ${f.category || ''}`.toLowerCase();
          return (
            (regionKey && hay.includes(regionKey.toLowerCase())) ||
            nameWords.some((w) => hay.includes(w.toLowerCase()))
          );
        });

        setFilterHint(nameWords[0] || regionKey || '');
        setRelatedFoods(matched.length > 0 ? matched : allFoods.slice(0, 3));
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [destinationId]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#0F766E" />
        <Text style={styles.muted}>Memuat cerita destinasi dari GHOSTING...</Text>
      </View>
    );
  }

  if (error || !detail) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error || 'Destinasi tidak ditemukan.'}</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      {detail._warning ? (
        <View style={styles.warnBox}>
          <Text style={styles.warnText}>{detail._warning}</Text>
        </View>
      ) : null}
      <Text style={styles.eyebrow}>
        {detail.region?.toUpperCase()} · DATA MITRA GHOSTING ({(detail._source || 'live').toUpperCase()})
      </Text>
      <Text style={styles.title}>{detail.name}</Text>
      <Text style={styles.desc}>{detail.description}</Text>

      <View style={styles.storyCard}>
        <Text style={styles.sectionTitle}>Cerita Budaya & Kuliner</Text>
        <Text style={styles.storyText}>{detail.story || 'Cerita belum tersedia.'}</Text>
      </View>

      <Text style={styles.sectionTitle}>Acuan Gizi di Katalog BatasKu</Text>
      {relatedFoods.map((food) => (
        <TouchableOpacity
          key={food.id}
          style={styles.foodItem}
          onPress={() =>
            navigation.navigate('MainTabs', {
              screen: 'Catat',
              params: { prefillSearch: food.name },
            })
          }
        >
          <Text style={styles.foodName}>
            {food.name} ({food.portion_label || '1 porsi'})
          </Text>
          <Text style={styles.foodMeta}>
            Gula: {food.sugar || 0}g · Garam: {food.salt || 0}g · Lemak: {food.fat || 0}g · Kafein: {food.caffeine || 0}mg
          </Text>
          <Text style={styles.tapHint}>Ketuk untuk catat menu ini →</Text>
        </TouchableOpacity>
      ))}

      <TouchableOpacity
        style={styles.ctaBtn}
        onPress={() =>
          navigation.navigate('MainTabs', {
            screen: 'Catat',
            params: { prefillSearch: filterHint },
          })
        }
      >
        <Text style={styles.ctaText}>Catat Konsumsi Kuliner Ini di BatasKu</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 18, backgroundColor: '#F8FAFC' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  eyebrow: { fontSize: 11, fontWeight: 'bold', color: '#0F766E', marginBottom: 4 },
  title: { fontSize: 22, fontWeight: 'bold', color: '#0F172A', marginBottom: 6 },
  desc: { fontSize: 14, color: '#475569', marginBottom: 14, lineHeight: 20 },
  storyCard: { backgroundColor: '#FFF', padding: 16, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 18 },
  sectionTitle: { fontSize: 15, fontWeight: 'bold', color: '#0F172A', marginBottom: 8 },
  storyText: { fontSize: 14, color: '#334155', lineHeight: 22 },
  foodItem: { backgroundColor: '#FFF', padding: 12, borderRadius: 10, marginBottom: 8, borderWidth: 1, borderColor: '#E2E8F0' },
  foodName: { fontWeight: 'bold', color: '#1E293B', fontSize: 14 },
  foodMeta: { fontSize: 12, color: '#64748B', marginTop: 3 },
  tapHint: { fontSize: 11, color: '#0F766E', fontWeight: '600', marginTop: 4 },
  ctaBtn: { backgroundColor: '#0F766E', padding: 14, borderRadius: 10, alignItems: 'center', marginTop: 10, marginBottom: 32 },
  ctaText: { color: '#FFF', fontWeight: 'bold' },
  muted: { color: '#64748B', marginTop: 10 },
  errorText: { color: '#DC2626', textAlign: 'center' },
  warnBox: { backgroundColor: '#FEF3C7', padding: 12, borderRadius: 10, marginBottom: 12, borderWidth: 1, borderColor: '#FDE68A' },
  warnText: { color: '#92400E', fontSize: 12, lineHeight: 18 },
});
