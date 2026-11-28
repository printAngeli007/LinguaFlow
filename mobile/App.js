import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable,
  SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TextInput,
  View, Linking, RefreshControl,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { api, listFromResponse } from "./src/api";
import { API_BASE_URL, WEB_APP_URL } from "./src/config";

const C = {
  ink: "#163A33", forest: "#214C40", forest2: "#2F6554", mint: "#E6F0E8",
  paper: "#F5F7F3", white: "#FFFFFF", muted: "#77877E", line: "#E3EAE3",
  gold: "#D5AD62", red: "#A94442", pale: "#F0F4EE",
};
const TABS = [
  ["Home", "⌂"], ["Lessons", "▤"], ["Words", "Aa"],
  ["Tutor", "✦"], ["Progress", "↗"], ["Certificates", "◇"],
];

function Button({ title, onPress, secondary = false, disabled = false, style }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={[styles.button, secondary && styles.buttonSecondary, disabled && styles.disabled, style]}>
      <Text style={[styles.buttonText, secondary && styles.buttonTextSecondary]}>{title}</Text>
    </Pressable>
  );
}
function Card({ children, style }) { return <View style={[styles.card, style]}>{children}</View>; }
function SectionTitle({ children, action, onAction }) {
  return <View style={styles.sectionRow}><Text style={styles.sectionTitle}>{children}</Text>{action ? <Pressable onPress={onAction}><Text style={styles.actionText}>{action}</Text></Pressable> : null}</View>;
}
function Pill({ children, tone = "green" }) {
  return <View style={[styles.pill, tone === "gold" && styles.pillGold, tone === "grey" && styles.pillGrey]}><Text style={[styles.pillText, tone === "gold" && styles.pillGoldText, tone === "grey" && styles.pillGreyText]}>{children}</Text></View>;
}
function Field({ value, onChangeText, placeholder, secureTextEntry = false, autoCapitalize = "sentences", multiline = false, style }) {
  return <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor="#9AA69F" secureTextEntry={secureTextEntry} autoCapitalize={autoCapitalize} multiline={multiline} style={[styles.input, multiline && styles.multiline, style]} />;
}
function Empty({ title, detail }) {
  return <View style={styles.empty}><Text style={styles.emptyIcon}>✧</Text><Text style={styles.emptyTitle}>{title}</Text><Text style={styles.emptyText}>{detail}</Text></View>;
}

export default function App() {
  const [page, setPage] = useState("Home");
  const [token, setToken] = useState("");
  const [username, setUsername] = useState("");
  const [profile, setProfile] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [words, setWords] = useState([]);
  const [progress, setProgress] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [chain, setChain] = useState(null);
  const [selectedLesson, setSelectedLesson] = useState(null);
  const [loginUser, setLoginUser] = useState("demo");
  const [loginPass, setLoginPass] = useState("LearnEnglish123!");
  const [message, setMessage] = useState("");
  const [chat, setChat] = useState([]);
  const [level, setLevel] = useState("A2");
  const [wordQuery, setWordQuery] = useState("");
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [exerciseResults, setExerciseResults] = useState({});
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState("");

  const refreshPublic = useCallback(async () => {
    const [lessonData, wordData, chainData] = await Promise.all([
      api.lessons(), api.vocabulary(), api.blockchainConfig().catch(() => null),
    ]);
    setLessons(listFromResponse(lessonData));
    setWords(listFromResponse(wordData));
    setChain(chainData);
  }, []);

  const refreshPrivate = useCallback(async (authToken) => {
    const [me, progressData, certificateData] = await Promise.all([
      api.me(authToken), api.progress(authToken), api.certificates(authToken).catch(() => []),
    ]);
    setProfile(me);
    setProgress(listFromResponse(progressData));
    setCertificates(listFromResponse(certificateData));
  }, []);

  const loadAll = useCallback(async (authToken = token) => {
    setBusy(true);
    setNotice("");
    try {
      await refreshPublic();
      if (authToken) await refreshPrivate(authToken);
    } catch (error) {
      setNotice(error.message);
    } finally { setBusy(false); }
  }, [refreshPublic, refreshPrivate, token]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const savedToken = await AsyncStorage.getItem("linguaflow_token");
        const savedUser = await AsyncStorage.getItem("linguaflow_user");
        if (alive && savedToken) { setToken(savedToken); setUsername(savedUser || ""); }
        await refreshPublic();
        if (alive && savedToken) await refreshPrivate(savedToken);
      } catch (error) {
        if (alive) setNotice(error.message);
      } finally { if (alive) setBusy(false); }
    })();
    return () => { alive = false; };
  }, [refreshPublic, refreshPrivate]);

  async function signIn() {
    setBusy(true); setNotice("");
    try {
      const data = await api.login(loginUser.trim(), loginPass);
      if (!data.token) throw new Error("The API did not return an authentication token.");
      await AsyncStorage.setItem("linguaflow_token", data.token);
      await AsyncStorage.setItem("linguaflow_user", loginUser.trim());
      setToken(data.token); setUsername(loginUser.trim());
      await refreshPrivate(data.token);
      setNotice("You are signed in. Welcome to LinguaFlow!");
    } catch (error) { setNotice(error.message); }
    finally { setBusy(false); }
  }

  async function signOut() {
    await AsyncStorage.multiRemove(["linguaflow_token", "linguaflow_user"]);
    setToken(""); setUsername(""); setProfile(null); setProgress([]); setCertificates([]);
    setChat([]); setPage("Home"); setNotice("You have signed out.");
  }

  async function onRefresh() {
    setRefreshing(true);
    try { await refreshPublic(); if (token) await refreshPrivate(token); }
    catch (error) { setNotice(error.message); }
    finally { setRefreshing(false); }
  }

  async function submitExercise(exercise) {
    const answer = selectedAnswers[exercise.id];
    if (!answer) { Alert.alert("Choose an answer", "Select one option before submitting."); return; }
    if (!token) { Alert.alert("Sign in required", "Sign in to save your lesson progress."); return; }
    setBusy(true);
    try {
      const result = await api.submitExercise(token, exercise.id, answer);
      setExerciseResults((current) => ({ ...current, [exercise.id]: result }));
      await refreshPrivate(token);
    } catch (error) { Alert.alert("Could not submit", error.message); }
    finally { setBusy(false); }
  }

  async function sendTutorMessage() {
    const text = message.trim();
    if (!text) return;
    if (!token) { Alert.alert("Sign in required", "Sign in to chat with your AI Tutor."); return; }
    const history = chat.slice(-8).map((item) => ({ role: item.role, content: item.content }));
    setChat((current) => [...current, { role: "user", content: text }]);
    setMessage(""); setBusy(true);
    try {
      const result = await api.tutor(token, text, level, history);
      setChat((current) => [...current, { role: "assistant", content: result.reply || "I could not generate a reply.", mode: result.mode }]);
    } catch (error) {
      setChat((current) => [...current, { role: "assistant", content: error.message }]);
    } finally { setBusy(false); }
  }

  const completedCount = progress.filter((item) => item.completed).length;
  const filteredWords = useMemo(() => words.filter((item) => {
    const q = wordQuery.trim().toLowerCase();
    return !q || `${item.word} ${item.translation} ${item.example}`.toLowerCase().includes(q);
  }), [words, wordQuery]);

  function openLesson(lesson) { setSelectedLesson(lesson); setPage("Lesson detail"); }
  function go(tab) { setSelectedLesson(null); setPage(tab); }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor={C.ink} />
      <View style={styles.topbar}>
        <View><Text style={styles.logo}>linguaflow</Text><Text style={styles.topCaption}>LEARN WITH CONFIDENCE</Text></View>
        <Pressable onPress={() => go("Account")} style={styles.profileBadge}><Text style={styles.profileInitial}>{(username || "L").slice(0, 1).toUpperCase()}</Text></Pressable>
      </View>

      {notice ? <Pressable style={styles.notice} onPress={() => setNotice("")}><Text style={styles.noticeText}>{notice}  ×</Text></Pressable> : null}

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentInner}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.forest2} />}
        keyboardShouldPersistTaps="handled"
      >
        {page === "Home" && (
          <>
            <View style={styles.hero}>
              <Text style={styles.eyebrow}>YOUR ENGLISH SPACE</Text>
              <Text style={styles.heroTitle}>{token ? `Welcome back${username ? `, ${username}` : ""}!` : "Your English journey starts here."}</Text>
              <Text style={styles.heroText}>Small steps, real progress. Learn at your own pace with LinguaFlow.</Text>
              <View style={styles.heroActions}>
                <Button title="Explore lessons" onPress={() => go("Lessons")} />
                {!token ? <Button title="Sign in" secondary onPress={() => go("Account")} /> : null}
              </View>
            </View>
            <View style={styles.statsRow}>
              <Stat value={String(lessons.length)} label="Lessons" />
              <Stat value={String(completedCount)} label="Completed" />
              <Stat value={String(words.length)} label="Words" />
            </View>
            <SectionTitle action="See all" onAction={() => go("Lessons")}>Continue learning</SectionTitle>
            {lessons.slice(0, 3).map((lesson) => <LessonCard key={lesson.id} lesson={lesson} onPress={() => openLesson(lesson)} />)}
            {lessons.length === 0 && !busy ? <Empty title="No lessons yet" detail="Pull down to refresh or check your API connection." /> : null}
            <Card style={styles.tutorCard}>
              <Text style={styles.tutorIcon}>✦</Text><Text style={styles.cardTitle}>Your AI English Tutor</Text>
              <Text style={styles.body}>Ask questions, practise grammar and get friendly explanations at your level.</Text>
              <Button title="Chat with tutor" onPress={() => go("Tutor")} style={{ marginTop: 14 }} />
            </Card>
          </>
        )}

        {page === "Lessons" && (
          <>
            <PageHeading title="Lessons" subtitle="Explore your English course by CEFR level." />
            {lessons.map((lesson) => <LessonCard key={lesson.id} lesson={lesson} onPress={() => openLesson(lesson)} />)}
            {lessons.length === 0 && <Empty title="Lessons are not available" detail="Check the connection to the LinguaFlow API." />}
          </>
        )}

        {page === "Lesson detail" && selectedLesson && (
          <>
            <Pressable onPress={() => go("Lessons")}><Text style={styles.back}>‹  Back to lessons</Text></Pressable>
            <View style={styles.detailHero}><Pill>{selectedLesson.level}</Pill><Text style={styles.detailTitle}>{selectedLesson.title}</Text><Text style={styles.bodyLight}>{selectedLesson.description}</Text></View>
            {selectedLesson.content ? <Card><Text style={styles.sectionTitle}>Lesson notes</Text><Text style={styles.lessonContent}>{selectedLesson.content}</Text></Card> : null}
            <SectionTitle>Practice</SectionTitle>
            {(selectedLesson.exercises || []).map((exercise, index) => <ExerciseCard key={exercise.id} exercise={exercise} index={index} selected={selectedAnswers[exercise.id]} result={exerciseResults[exercise.id]} onSelect={(value) => setSelectedAnswers((current) => ({ ...current, [exercise.id]: value }))} onSubmit={() => submitExercise(exercise)} busy={busy} />)}
            {(!selectedLesson.exercises || selectedLesson.exercises.length === 0) ? <Empty title="No exercises in this lesson" detail="You can continue with another lesson." /> : null}
          </>
        )}

        {page === "Words" && (
          <>
            <PageHeading title="Vocabulary" subtitle="Build your word bank, one word at a time." />
            <Field value={wordQuery} onChangeText={setWordQuery} placeholder="Search words or translations..." />
            {filteredWords.map((item) => <Card key={item.id} style={styles.wordCard}><View style={styles.wordTop}><Text style={styles.word}>{item.word}</Text><Pill>{item.level}</Pill></View><Text style={styles.translation}>{item.translation}</Text>{item.example ? <Text style={styles.example}>{item.example}</Text> : null}</Card>)}
            {filteredWords.length === 0 ? <Empty title="No matching words" detail="Try another search or refresh the vocabulary list." /> : null}
          </>
        )}

        {page === "Tutor" && (
          <>
            <PageHeading title="AI Tutor" subtitle="A personal English teacher, wherever you are." />
            <Card style={styles.levelCard}><Text style={styles.label}>YOUR LEVEL</Text><View style={styles.levelRow}>{["A1", "A2", "B1", "B2", "C1"].map((item) => <Pressable key={item} onPress={() => setLevel(item)} style={[styles.levelOption, level === item && styles.levelActive]}><Text style={[styles.levelOptionText, level === item && styles.levelActiveText]}>{item}</Text></Pressable>)}</View></Card>
            {!token ? <Card><Text style={styles.cardTitle}>Sign in to start chatting</Text><Text style={styles.body}>Your tutor conversation is linked to your learner account.</Text><Button title="Open account" onPress={() => go("Account")} style={{ marginTop: 12 }} /></Card> : null}
            <View style={styles.chatBox}>
              {chat.length === 0 ? <Empty title="What would you like to practise?" detail="Ask about grammar, vocabulary or write a sentence for correction." /> : chat.map((item, i) => <View key={`${i}`} style={[styles.bubble, item.role === "user" ? styles.userBubble : styles.aiBubble]}><Text style={[styles.bubbleText, item.role === "user" && styles.userBubbleText]}>{item.content}</Text>{item.mode ? <Text style={styles.modeText}>{item.mode === "demo" ? "DEMO MODE" : item.mode.toUpperCase()}</Text> : null}</View>)}
              {busy ? <ActivityIndicator color={C.forest2} style={{ margin: 12 }} /> : null}
            </View>
            <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined}>
              <Field value={message} onChangeText={setMessage} placeholder="Ask your tutor a question..." multiline />
              <Button title="Send message  ↑" onPress={sendTutorMessage} disabled={busy || !token || !message.trim()} />
            </KeyboardAvoidingView>
          </>
        )}

        {page === "Progress" && (
          <>
            <PageHeading title="Your progress" subtitle="Every completed lesson is a step forward." />
            {!token ? <SignInPrompt onPress={() => go("Account")} /> : <>
              <View style={styles.statsRow}><Stat value={String(completedCount)} label="Completed" /><Stat value={String(progress.length)} label="Started" /><Stat value={`${progress.length ? Math.round(progress.reduce((sum, p) => sum + (p.best_score || 0), 0) / progress.length) : 0}%`} label="Avg. score" /></View>
              {progress.map((item) => <Card key={item.id}><View style={styles.progressTop}><Text style={styles.cardTitle}>{item.lesson_title || `Lesson ${item.lesson}`}</Text><Pill tone={item.completed ? "green" : "gold"}>{item.completed ? "Completed" : "In progress"}</Pill></View><Text style={styles.body}>Level {item.lesson_level || "—"} · Best score {item.best_score || 0}%</Text><View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${Math.max(0, Math.min(100, item.best_score || 0))}%` }]} /></View></Card>)}
              {progress.length === 0 ? <Empty title="Your progress will appear here" detail="Complete lesson exercises to start tracking your learning." /> : null}
            </>}
          </>
        )}

        {page === "Certificates" && (
          <>
            <PageHeading title="Certificates" subtitle="Your completed courses and blockchain verification status." />
            <Card style={styles.chainCard}><View style={styles.progressTop}><Text style={styles.cardTitle}>Ethereum Sepolia</Text><Pill tone={chain?.configured ? "green" : "gold"}>{chain?.configured ? "Connected" : "Not configured"}</Pill></View><Text style={styles.body}>Chain ID: {chain?.chain_id || 11155111}</Text><Text style={styles.contract}>{chain?.contract_address || "Contract address is not available"}</Text></Card>
            {!token ? <SignInPrompt onPress={() => go("Account")} /> : certificates.map((item) => <CertificateCard key={item.id} item={item} />)}
            {token && certificates.length === 0 ? <Empty title="No certificates yet" detail="Complete all exercises in a course. The web version currently handles the certificate issuance flow." /> : null}
            <Button title="Open web certificate flow" secondary onPress={() => Linking.openURL(WEB_APP_URL)} style={{ marginTop: 8 }} />
          </>
        )}

        {page === "Account" && (
          <>
            <PageHeading title="Your account" subtitle="Sign in to sync your learning progress." />
            {token ? <Card><Text style={styles.cardTitle}>Signed in as {username}</Text><Text style={styles.body}>{profile?.is_teacher ? "Teacher account" : "Learner account"}</Text><Button title="Sign out" secondary onPress={signOut} style={{ marginTop: 14 }} /></Card> : <Card>
              <Text style={styles.cardTitle}>Welcome to LinguaFlow</Text><Text style={styles.body}>Use your existing web-platform account.</Text>
              <Text style={styles.label}>USERNAME</Text><Field value={loginUser} onChangeText={setLoginUser} placeholder="Username" autoCapitalize="none" />
              <Text style={styles.label}>PASSWORD</Text><Field value={loginPass} onChangeText={setLoginPass} placeholder="Password" secureTextEntry />
              <Button title={busy ? "Signing in..." : "Sign in"} onPress={signIn} disabled={busy || !loginUser.trim() || !loginPass} />
              <Text style={styles.hint}>Demo learner account is prefilled. You can also use your teacher account.</Text>
            </Card>}
            <Card><Text style={styles.label}>API CONNECTION</Text><Text style={styles.contract}>{API_BASE_URL}</Text><Button title="Check connection" secondary onPress={async () => { try { const r = await api.health(); setNotice(`API status: ${r.status || "connected"}`); } catch (e) { setNotice(e.message); } }} style={{ marginTop: 12 }} /></Card>
          </>
        )}
      </ScrollView>

      <View style={styles.bottomNav}>
        {TABS.map(([name, icon]) => (
          <Pressable key={name} onPress={() => go(name)} style={styles.tab}>
            <Text style={[styles.tabIcon, page === name && styles.tabActive]}>{icon}</Text>
            <Text style={[styles.tabLabel, page === name && styles.tabLabelActive]}>{name}</Text>
          </Pressable>
        ))}
      </View>
    </SafeAreaView>
  );
}

function Stat({ value, label }) { return <View style={styles.stat}><Text style={styles.statValue}>{value}</Text><Text style={styles.statLabel}>{label}</Text></View>; }
function PageHeading({ title, subtitle }) { return <View style={styles.pageHeading}><Text style={styles.pageTitle}>{title}</Text><Text style={styles.pageSubtitle}>{subtitle}</Text></View>; }
function LessonCard({ lesson, onPress }) {
  return <Pressable onPress={onPress}><Card style={styles.lessonCard}><View style={styles.lessonTop}><Pill>{lesson.level}</Pill><Text style={styles.lessonMeta}>{lesson.word_count || 0} words</Text></View><Text style={styles.lessonTitle}>{lesson.title}</Text><Text style={styles.body} numberOfLines={2}>{lesson.description}</Text><Text style={styles.openText}>Open lesson  →</Text></Card></Pressable>;
}
function ExerciseCard({ exercise, index, selected, result, onSelect, onSubmit, busy }) {
  const options = Array.isArray(exercise.options) ? exercise.options : [];
  return <Card style={styles.exerciseCard}><Text style={styles.label}>QUESTION {index + 1}</Text><Text style={styles.exerciseQuestion}>{exercise.question}</Text>{options.map((option, i) => <Pressable key={`${exercise.id}-${i}`} onPress={() => onSelect(option)} style={[styles.option, selected === option && styles.optionSelected]}><Text style={[styles.optionText, selected === option && styles.optionTextSelected]}>{String.fromCharCode(65 + i)}.  {option}</Text></Pressable>)}<Button title={busy ? "Submitting..." : "Check answer"} onPress={onSubmit} disabled={busy || Boolean(result)} style={{ marginTop: 10 }} />{result ? <View style={[styles.feedback, result.correct ? styles.feedbackCorrect : styles.feedbackWrong]}><Text style={styles.feedbackTitle}>{result.correct ? "Correct! Well done." : "Not quite. Keep practising."}</Text><Text style={styles.feedbackText}>Correct answer: {result.correct_answer}</Text>{result.explanation ? <Text style={styles.feedbackText}>{result.explanation}</Text> : null}</View> : null}</Card>;
}
function SignInPrompt({ onPress }) { return <Card><Text style={styles.cardTitle}>Sign in to see your learning data</Text><Text style={styles.body}>Your progress and certificates are connected to your account.</Text><Button title="Go to sign in" onPress={onPress} style={{ marginTop: 12 }} /></Card>; }
function CertificateCard({ item }) {
  return <Card><View style={styles.progressTop}><Text style={styles.cardTitle}>{item.lesson_title || "Course certificate"}</Text><Pill tone={item.is_on_chain ? "green" : "gold"}>{item.is_on_chain ? "On-chain verified" : "Prepared"}</Pill></View><Text style={styles.body}>Level {item.lesson_level || "—"}</Text><Text style={styles.label}>CERTIFICATE HASH</Text><Text style={styles.hash}>{item.certificate_hash || "—"}</Text>{item.transaction_hash ? <><Text style={styles.label}>TRANSACTION</Text><Text style={styles.hash}>{item.transaction_hash}</Text></> : null}</Card>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.paper },
  topbar: { backgroundColor: C.ink, paddingHorizontal: 20, paddingTop: Platform.OS === "android" ? 12 : 8, paddingBottom: 14, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  logo: { color: C.white, fontSize: 25, fontWeight: "800", letterSpacing: -0.8 }, topCaption: { color: "#A9C6AA", fontSize: 8, letterSpacing: 2, marginTop: 1 },
  profileBadge: { width: 38, height: 38, borderRadius: 19, backgroundColor: C.forest2, alignItems: "center", justifyContent: "center" }, profileInitial: { color: C.white, fontWeight: "800", fontSize: 16 },
  notice: { backgroundColor: "#EAF2E8", paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderColor: C.line }, noticeText: { color: C.forest, fontSize: 12 },
  content: { flex: 1 }, contentInner: { padding: 17, paddingBottom: 34 },
  hero: { backgroundColor: C.ink, padding: 22, borderRadius: 20, marginBottom: 15 }, eyebrow: { color: "#A9C6AA", fontSize: 9, fontWeight: "700", letterSpacing: 2 }, heroTitle: { color: C.white, fontSize: 27, fontWeight: "800", lineHeight: 33, marginTop: 17 }, heroText: { color: "#CFDCD2", fontSize: 13, lineHeight: 20, marginTop: 9 }, heroActions: { flexDirection: "row", gap: 8, marginTop: 18, flexWrap: "wrap" },
  button: { backgroundColor: C.forest, borderRadius: 11, paddingHorizontal: 16, paddingVertical: 13, alignItems: "center", justifyContent: "center" }, buttonSecondary: { backgroundColor: C.mint, borderWidth: 1, borderColor: "#D3E2D5" }, buttonText: { color: C.white, fontSize: 13, fontWeight: "700" }, buttonTextSecondary: { color: C.forest }, disabled: { opacity: 0.45 },
  statsRow: { flexDirection: "row", gap: 9, marginBottom: 21 }, stat: { flex: 1, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: 14, paddingVertical: 14, paddingHorizontal: 10, alignItems: "center" }, statValue: { color: C.ink, fontSize: 21, fontWeight: "800" }, statLabel: { color: C.muted, fontSize: 10, marginTop: 4 },
  sectionRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 4, marginBottom: 11 }, sectionTitle: { color: C.ink, fontSize: 17, fontWeight: "800" }, actionText: { color: C.forest2, fontSize: 12, fontWeight: "700" },
  card: { backgroundColor: C.white, borderRadius: 15, borderWidth: 1, borderColor: C.line, padding: 16, marginBottom: 12 }, cardTitle: { color: C.ink, fontSize: 16, fontWeight: "800", marginBottom: 6 }, body: { color: C.muted, fontSize: 12, lineHeight: 19 }, tutorCard: { backgroundColor: "#EEF4EC", marginTop: 4 }, tutorIcon: { color: C.gold, fontSize: 25, marginBottom: 5 },
  pill: { alignSelf: "flex-start", backgroundColor: C.mint, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 20 }, pillText: { color: C.forest, fontSize: 10, fontWeight: "800" }, pillGold: { backgroundColor: "#F8F0DF" }, pillGoldText: { color: "#8B682A" }, pillGrey: { backgroundColor: "#EEF1EF" }, pillGreyText: { color: C.muted },
  lessonCard: { marginBottom: 10 }, lessonTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 11 }, lessonMeta: { color: C.muted, fontSize: 10 }, lessonTitle: { color: C.ink, fontSize: 17, fontWeight: "800", marginBottom: 6 }, openText: { color: C.forest2, fontWeight: "800", fontSize: 11, marginTop: 12 },
  pageHeading: { marginTop: 4, marginBottom: 18 }, pageTitle: { color: C.ink, fontSize: 27, fontWeight: "800" }, pageSubtitle: { color: C.muted, fontSize: 12, lineHeight: 18, marginTop: 5 }, back: { color: C.forest2, fontSize: 13, fontWeight: "700", marginBottom: 14 },
  detailHero: { backgroundColor: C.ink, borderRadius: 18, padding: 19, marginBottom: 13 }, detailTitle: { color: C.white, fontSize: 24, fontWeight: "800", marginTop: 15, marginBottom: 7 }, bodyLight: { color: "#CFDCD2", fontSize: 12, lineHeight: 19 }, lessonContent: { color: "#475A50", fontSize: 13, lineHeight: 21 },
  label: { color: C.muted, fontSize: 9, letterSpacing: 1.1, fontWeight: "800", marginTop: 8, marginBottom: 8 }, input: { backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: 11, paddingHorizontal: 13, paddingVertical: 12, color: C.ink, fontSize: 13, marginBottom: 12 }, multiline: { minHeight: 82, textAlignVertical: "top" },
  wordCard: { marginBottom: 9 }, wordTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" }, word: { color: C.ink, fontSize: 18, fontWeight: "800" }, translation: { color: C.forest2, fontSize: 14, fontWeight: "700", marginTop: 6 }, example: { color: C.muted, fontSize: 11, fontStyle: "italic", marginTop: 8, lineHeight: 17 },
  levelCard: { paddingBottom: 12 }, levelRow: { flexDirection: "row", gap: 7 }, levelOption: { flex: 1, borderRadius: 9, backgroundColor: C.pale, paddingVertical: 10, alignItems: "center" }, levelActive: { backgroundColor: C.forest }, levelOptionText: { color: C.forest, fontWeight: "800", fontSize: 12 }, levelActiveText: { color: C.white }, chatBox: { minHeight: 230, marginBottom: 12 }, bubble: { padding: 13, borderRadius: 14, marginBottom: 9, maxWidth: "91%" }, userBubble: { alignSelf: "flex-end", backgroundColor: C.forest }, aiBubble: { alignSelf: "flex-start", backgroundColor: C.white, borderWidth: 1, borderColor: C.line }, bubbleText: { color: C.ink, fontSize: 12, lineHeight: 19 }, userBubbleText: { color: C.white }, modeText: { fontSize: 8, color: C.muted, marginTop: 7, fontWeight: "800", letterSpacing: 1 },
  exerciseCard: { marginBottom: 12 }, exerciseQuestion: { color: C.ink, fontSize: 15, fontWeight: "700", lineHeight: 21, marginBottom: 12 }, option: { padding: 12, borderRadius: 10, borderWidth: 1, borderColor: C.line, marginBottom: 7, backgroundColor: C.white }, optionSelected: { borderColor: C.forest2, backgroundColor: C.mint }, optionText: { color: C.ink, fontSize: 12 }, optionTextSelected: { color: C.forest, fontWeight: "800" }, feedback: { borderRadius: 10, padding: 12, marginTop: 10 }, feedbackCorrect: { backgroundColor: "#E8F4E9" }, feedbackWrong: { backgroundColor: "#F9ECEB" }, feedbackTitle: { color: C.ink, fontWeight: "800", fontSize: 12, marginBottom: 5 }, feedbackText: { color: C.muted, fontSize: 11, lineHeight: 17, marginTop: 3 },
  progressTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 6 }, progressTrack: { height: 7, backgroundColor: C.pale, borderRadius: 5, overflow: "hidden", marginTop: 12 }, progressFill: { height: 7, borderRadius: 5, backgroundColor: C.forest2 }, chainCard: { backgroundColor: "#EEF4EC" }, contract: { color: C.forest2, fontSize: 10, marginTop: 6 }, hash: { color: C.muted, fontSize: 9, lineHeight: 14, marginTop: 4, marginBottom: 10 }, hint: { color: C.muted, fontSize: 10, lineHeight: 16, marginTop: 11 },
  empty: { alignItems: "center", padding: 25, backgroundColor: C.white, borderRadius: 15, borderWidth: 1, borderColor: C.line, marginBottom: 12 }, emptyIcon: { color: C.gold, fontSize: 24 }, emptyTitle: { color: C.ink, fontWeight: "800", fontSize: 14, marginTop: 9, textAlign: "center" }, emptyText: { color: C.muted, fontSize: 11, lineHeight: 17, textAlign: "center", marginTop: 5 },
  bottomNav: { flexDirection: "row", backgroundColor: C.white, borderTopColor: C.line, borderTopWidth: 1, paddingTop: 8, paddingBottom: Platform.OS === "android" ? 32 : 4, justifyContent: "space-around" }, tab: { flex: 1, alignItems: "center", paddingVertical: 2 }, tabIcon: { color: C.muted, fontSize: 20, fontWeight: "700" }, tabActive: { color: C.forest2 }, tabLabel: { color: C.muted, fontSize: 10, marginTop: 4 }, tabLabelActive: { color: C.forest2, fontWeight: "800" },
});
