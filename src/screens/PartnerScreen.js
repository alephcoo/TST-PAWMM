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
  getSavedGhostingUrl,
  saveGhostingUrl,
  getPaceFoodLearning,
  getSavedPaceConfig,
  savePaceConfig,
  getPacePartnerProgress,
  startPaceFoodQuiz,
  submitPaceFoodQuiz,
} from '../services/ApiService';

export default function PartnerScreen({ navigation, user }) {
  const [destinations, setDestinations] = useState([]);
  const [ghostingSource, setGhostingSource] = useState('live');
  const [ghostingWarning, setGhostingWarning] = useState('');
  const [ghostingError, setGhostingError] = useState('');
  const [ghostingUrlInput, setGhostingUrlInput] = useState('');

  const [paceMaterials, setPaceMaterials] = useState([]);
  const [paceSource, setPaceSource] = useState('live');
  const [paceWarning, setPaceWarning] = useState('');
  const [paceError, setPaceError] = useState('');
  const [paceUrlInput, setPaceUrlInput] = useState('');
  const [paceKeyInput, setPaceKeyInput] = useState('');
  const [paceProgress, setPaceProgress] = useState(null);

  const [quizSession, setQuizSession] = useState(null);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizResult, setQuizResult] = useState(null);
  const [quizBusy, setQuizBusy] = useState(false);

  const [showConfig, setShowConfig] = useState(false);
  const [loading, setLoading] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    setGhostingError('');
    setGhostingWarning('');
    setPaceError('');
    setPaceWarning('');

    const [gUrl, paceCfg] = await Promise.all([
      getSavedGhostingUrl(),
      getSavedPaceConfig(),
    ]);
    setGhostingUrlInput(gUrl);
    setPaceUrlInput(paceCfg.paceUrl);
    setPaceKeyInput(paceCfg.paceApiKey);

    try {
      const gRes = await getGhostingCulinaryDestinations(gUrl);
      setDestinations(gRes.items || []);
      setGhostingSource(gRes.source || 'live');
      setGhostingWarning(gRes.warning || '');
    } catch (err) {
      setGhostingError(err.message);
    }

    try {
      const paceData = await getPaceFoodLearning(paceCfg.paceUrl);
      setPaceMaterials(paceData.materials || []);
      setPaceSource(paceData.source || 'live');
      setPaceWarning(paceData.warning || '');
      if (paceCfg.paceApiKey && user?.id && paceData.source === 'live') {
        try {
          const prog = await getPacePartnerProgress(user.id);
          setPaceProgress(prog);
        } catch (_) {
          setPaceProgress(null);
        }
      } else {
        setPaceProgress(null);
      }
    } catch (err) {
      setPaceMaterials([]);
      setPaceProgress(null);
      setPaceError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [user?.id]);

  const handleSaveConfig = async () => {
    if (!ghostingUrlInput.trim().startsWith('http')) {
      return Alert.alert('Validasi URL GHOSTING', 'URL GHOSTING harus diawali http:// atau https://');
    }
    if (!paceUrlInput.trim().startsWith('http')) {
      return Alert.alert('Validasi URL PACE', 'URL PACE harus diawali http:// atau https://');
    }
    const normG = await saveGhostingUrl(ghostingUrlInput);
    const normP = await savePaceConfig(paceUrlInput, paceKeyInput);
    setGhostingUrlInput(normG);
    setPaceUrlInput(normP.paceUrl);
    setPaceKeyInput(normP.paceApiKey);
    setShowConfig(false);
    loadAll();
  };

  const handleStartQuiz = async () => {
    setQuizBusy(true);
    try {
      const session = await startPaceFoodQuiz(user?.id);
      setQuizSession(session);
      setQuizAnswers({});
      setQuizResult(null);
    } catch (err) {
      Alert.alert('Gagal Memulai Kuis PACE', err.message);
    } finally {
      setQuizBusy(false);
    }
  };

  const handleSelectOption = (questionId, optionIdx) => {
    if (quizResult) return;
    setQuizAnswers((prev) => ({ ...prev, [questionId]: optionIdx }));
  };

  const handleSubmitQuiz = async () => {
    const questions = quizSession?.questions || [];
    const answeredCount = Object.keys(quizAnswers).length;
    if (answeredCount < questions.length) {
      return Alert.alert(
        'Belum Lengkap',
        `Jawab seluruh soal terlebih dahulu (${answeredCount}/${questions.length} terjawab).`
      );
    }
    setQuizBusy(true);
    try {
      const result = await submitPaceFoodQuiz(user?.id, quizSession.id, quizAnswers);
      setQuizResult(result);
      const prog = await getPacePartnerProgress(user?.id);
      setPaceProgress(prog);
    } catch (err) {
      Alert.alert('Gagal Mengirim Jawaban', err.message);
    } finally {
      setQuizBusy(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={loadAll} />}
    >
      <View style={styles.topRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Ekosistem Mitra</Text>
          <Text style={styles.subtitle}>
            Integrasi GHOSTING (Wisata Kuliner) & PACE (Materi + Kuis Food Vocabulary).
          </Text>
        </View>
        <TouchableOpacity style={styles.cfgPill} onPress={() => setShowConfig(!showConfig)}>
          <Text style={styles.cfgPillText}>{showConfig ? 'Tutup' : 'Atur Mitra'}</Text>
        </TouchableOpacity>
      </View>

      {showConfig && (
        <View style={styles.configBox}>
          <Text style={styles.configLabel}>Base URL API GHOSTING:</Text>
          <TextInput
            style={styles.input}
            autoCapitalize="none"
            autoCorrect={false}
            value={ghostingUrlInput}
            onChangeText={setGhostingUrlInput}
            placeholder="https://stw.stei.site/api"
            placeholderTextColor="#94A3B8"
          />

          <Text style={styles.configLabel}>Base URL API PACE:</Text>
          <TextInput
            style={styles.input}
            autoCapitalize="none"
            autoCorrect={false}
            value={paceUrlInput}
            onChangeText={setPaceUrlInput}
            placeholder="https://placeholder.stei.site/api"
            placeholderTextColor="#94A3B8"
          />

          <Text style={styles.configLabel}>X-API-Key Mitra PACE (untuk Kuis 15 Soal):</Text>
          <TextInput
            style={styles.input}
            autoCapitalize="none"
            autoCorrect={false}
            value={paceKeyInput}
            onChangeText={setPaceKeyInput}
            placeholder="Tempel X-API-Key dari tim PACE..."
            placeholderTextColor="#94A3B8"
          />

          <TouchableOpacity style={styles.saveUrlBtn} onPress={handleSaveConfig}>
            <Text style={styles.saveUrlBtnText}>Simpan Konfigurasi & Muat Ulang</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* --- SEKSI 1: GHOSTING --- */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>1. Destinasi Kuliner (GHOSTING)</Text>
        <Text style={styles.sourceTag}>
          {ghostingSource === 'live' ? 'LIVE API' : ghostingSource === 'cache' ? 'CACHE LOKAL' : 'FALLBACK'}
        </Text>
      </View>

      {ghostingWarning ? (
        <View style={styles.warnBox}>
          <Text style={styles.warnText}>{ghostingWarning}</Text>
        </View>
      ) : null}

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
            onPress={() =>
              navigation.navigate('DestinationDetail', {
                destinationId: dest.id,
                title: dest.name,
              })
            }
          >
            <Text style={styles.regionTag}>
              {dest.region?.toUpperCase() || 'INDONESIA'} · KULINER
            </Text>
            <Text style={styles.cardTitle}>{dest.name}</Text>
            <Text style={styles.cardDesc} numberOfLines={2}>
              {dest.description}
            </Text>
            <Text style={styles.linkText}>Lihat cerita budaya & cek gizi kuliner →</Text>
          </TouchableOpacity>
        ))
      )}

      {/* --- SEKSI 2: PACE --- */}
      <View style={[styles.sectionHeader, { marginTop: 20 }]}>
        <Text style={styles.sectionTitle}>2. Edukasi & Kuis Gizi (PACE)</Text>
        <Text style={styles.sourceTag}>
          {paceSource === 'live' ? 'LIVE · food-vocabulary' : `${paceSource.toUpperCase()} · food-vocabulary`}
        </Text>
      </View>

      {paceWarning ? (
        <View style={styles.warnBox}>
          <Text style={styles.warnText}>{paceWarning}</Text>
        </View>
      ) : null}

      {paceError ? (
        <View style={styles.warnBox}>
          <Text style={styles.warnText}>{paceError}</Text>
        </View>
      ) : (
        <>
          {paceMaterials.length === 0 ? (
            <Text style={styles.muted}>Memuat materi food-vocabulary dari PACE...</Text>
          ) : (
            paceMaterials.map((mat) => (
              <View key={mat.id} style={styles.card}>
                <Text style={styles.regionTag}>PACE · MATERI KOSAKATA PANGAN</Text>
                <Text style={styles.cardTitle}>{mat.title}</Text>
                <Text style={styles.cardDesc}>{mat.content}</Text>
              </View>
            ))
          )}

          {/* Progress & Quiz Trigger Card */}
          <View style={styles.quizBanner}>
            <Text style={styles.quizBannerTitle}>Kuis Interaktif Food Vocabulary (PACE)</Text>
            {paceProgress?.foodProg ? (
              <Text style={styles.progressBadge}>
                Status Penguasaan:{' '}
                {paceProgress.foodProg.status === 'mastered'
                  ? `MASTERED (${paceProgress.foodProg.score}%)`
                  : paceProgress.foodProg.status === 'needs_practice'
                    ? `PERLU LATIHAN (${paceProgress.foodProg.score}%)`
                    : 'BELUM DINILAI'}
              </Text>
            ) : (
              <Text style={styles.quizBannerSub}>
                Uji pemahaman istilah takaran porsi (serving), gula (sugar), garam (salt), dan lemak (fat) lewat API mitra PACE.
              </Text>
            )}

            <TouchableOpacity
              style={styles.quizStartBtn}
              onPress={handleStartQuiz}
              disabled={quizBusy}
            >
              <Text style={styles.quizStartBtnText}>
                {quizBusy
                  ? 'Memproses...'
                  : quizSession
                    ? 'Mulai Ulang Sesi Kuis Baru'
                    : 'Mulai Kuis Food Vocabulary'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Active Quiz Session */}
          {quizSession && (
            <View style={styles.quizContainer}>
              <View style={styles.quizHeaderRow}>
                <Text style={styles.quizHeader}>
                  Sesi Kuis ({Object.keys(quizAnswers).length}/{quizSession.questions?.length || 0} terjawab)
                </Text>
                <TouchableOpacity
                  style={styles.closeQuizBtn}
                  onPress={() => {
                    setQuizSession(null);
                    setQuizAnswers({});
                    setQuizResult(null);
                  }}
                >
                  <Text style={styles.closeQuizText}>✕ Tutup</Text>
                </TouchableOpacity>
              </View>

              {quizResult && (
                <View
                  style={[
                    styles.resultBox,
                    quizResult.status === 'mastered' ? styles.resultPass : styles.resultRetry,
                  ]}
                >
                  <Text style={styles.resultScore}>
                    Skor Kamu: {quizResult.score}% ({quizResult.correct}/{quizResult.total} benar)
                  </Text>
                  <Text style={styles.resultStatus}>
                    Status PACE:{' '}
                    {quizResult.status === 'mastered'
                      ? 'Mastered (Lulus >= 80%)'
                      : 'Needs Practice (Pelajari materi & coba sesi baru)'}
                  </Text>
                </View>
              )}

              {(quizSession.questions || []).map((q, qIdx) => {
                const selected = quizAnswers[q.id];
                const fb = quizResult?.feedback?.find((f) => f.question_id === q.id);
                return (
                  <View key={q.id} style={styles.questionCard}>
                    <Text style={styles.questionPrompt}>
                      {qIdx + 1}. {q.prompt}
                    </Text>
                    {(q.options || []).map((opt, optIdx) => {
                      const isChosen = selected === optIdx;
                      return (
                        <TouchableOpacity
                          key={`${q.id}-${optIdx}`}
                          style={[styles.optBtn, isChosen && styles.optBtnSelected]}
                          onPress={() => handleSelectOption(q.id, optIdx)}
                        >
                          <Text style={[styles.optText, isChosen && styles.optTextSelected]}>
                            {String.fromCharCode(65 + optIdx)}. {opt}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                    {fb && (
                      <Text
                        style={[
                          styles.fbText,
                          { color: fb.correct ? '#0F766E' : '#DC2626' },
                        ]}
                      >
                        {fb.correct ? 'Benar! ' : 'Kurang tepat. '}
                        {fb.explanation}
                      </Text>
                    )}
                  </View>
                );
              })}

              {!quizResult && (
                <TouchableOpacity
                  style={styles.submitQuizBtn}
                  onPress={handleSubmitQuiz}
                  disabled={quizBusy}
                >
                  <Text style={styles.submitQuizText}>
                    {quizBusy ? 'Mengirim Jawaban...' : 'Kirim Jawaban ke PACE'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </>
      )}

      <View style={{ height: 36 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 18, backgroundColor: '#F8FAFC' },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10, marginBottom: 14, gap: 10 },
  title: { fontSize: 22, fontWeight: 'bold', color: '#0F172A' },
  subtitle: { fontSize: 12, color: '#64748B', marginTop: 3 },
  cfgPill: { backgroundColor: '#CCFBF1', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8 },
  cfgPillText: { color: '#0F766E', fontWeight: 'bold', fontSize: 12 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#0F172A' },
  sourceTag: { fontSize: 11, color: '#0F766E', backgroundColor: '#CCFBF1', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, fontWeight: '600' },
  configBox: { backgroundColor: '#FFF', padding: 14, borderRadius: 12, borderWidth: 1, borderColor: '#CBD5E1', marginBottom: 16 },
  configLabel: { fontSize: 12, fontWeight: '600', color: '#334155', marginBottom: 5 },
  input: { backgroundColor: '#F8FAFC', color: '#0F172A', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, padding: 10, marginBottom: 10, fontSize: 13 },
  saveUrlBtn: { backgroundColor: '#0F766E', padding: 12, borderRadius: 8, alignItems: 'center', marginTop: 2 },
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
  quizBanner: { backgroundColor: '#F0FDFA', borderWidth: 1, borderColor: '#99F6E4', padding: 15, borderRadius: 12, marginTop: 4, marginBottom: 12 },
  quizBannerTitle: { fontSize: 15, fontWeight: 'bold', color: '#0F766E', marginBottom: 4 },
  quizBannerSub: { fontSize: 12, color: '#334155', lineHeight: 18, marginBottom: 10 },
  progressBadge: { fontSize: 12, fontWeight: 'bold', color: '#0F766E', marginBottom: 10 },
  quizStartBtn: { backgroundColor: '#0F766E', paddingVertical: 11, borderRadius: 8, alignItems: 'center' },
  quizStartBtnText: { color: '#FFF', fontWeight: 'bold', fontSize: 13 },
  quizContainer: { backgroundColor: '#FFF', padding: 14, borderRadius: 12, borderWidth: 1, borderColor: '#CBD5E1' },
  quizHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  quizHeader: { fontSize: 15, fontWeight: 'bold', color: '#0F172A' },
  closeQuizBtn: { backgroundColor: '#F1F5F9', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  closeQuizText: { fontSize: 12, fontWeight: '700', color: '#475569' },
  resultBox: { padding: 12, borderRadius: 10, marginBottom: 12 },
  resultPass: { backgroundColor: '#DCFCE7', borderWidth: 1, borderColor: '#86EFAC' },
  resultRetry: { backgroundColor: '#FEF3C7', borderWidth: 1, borderColor: '#FDE047' },
  resultScore: { fontSize: 15, fontWeight: 'bold', color: '#0F172A' },
  resultStatus: { fontSize: 12, color: '#334155', marginTop: 2 },
  questionCard: { marginBottom: 14, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  questionPrompt: { fontSize: 14, fontWeight: '600', color: '#1E293B', marginBottom: 8 },
  optBtn: { borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, padding: 10, marginBottom: 6, backgroundColor: '#F8FAFC' },
  optBtnSelected: { borderColor: '#0F766E', backgroundColor: '#CCFBF1' },
  optText: { fontSize: 13, color: '#334155' },
  optTextSelected: { color: '#0F766E', fontWeight: 'bold' },
  fbText: { fontSize: 12, marginTop: 4, lineHeight: 17, fontWeight: '500' },
  submitQuizBtn: { backgroundColor: '#0F766E', padding: 14, borderRadius: 10, alignItems: 'center', marginTop: 4 },
  submitQuizText: { color: '#FFF', fontWeight: 'bold', fontSize: 14 },
});
