import React, { useEffect, useState } from "react";
import { SafeAreaView, ScrollView, View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, Alert, StatusBar } from "react-native";

// Android emulator: 10.0.2.2. For a physical phone, replace with your PC's LAN IP.
const API_BASE_URL = "http://10.0.2.2:8000/api";

export default function App() {
  const [lessons, setLessons] = useState([]);
  const [message, setMessage] = useState("");
  const [reply, setReply] = useState("Hello! Sign in to use your LinguaFlow tutor.");
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(true);
  const [username, setUsername] = useState("demo");
  const [password, setPassword] = useState("LearnEnglish123!");

  useEffect(() => {
    fetch(`${API_BASE_URL}/lessons/`)
      .then(r => r.json())
      .then(data => setLessons(data.results || data))
      .catch(() => Alert.alert("Connection", "Could not connect. Check the backend and API_BASE_URL."))
      .finally(() => setLoading(false));
  }, []);

  async function signIn() {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/login/`, {
        method: "POST", headers: {"Content-Type": "application/json"},
        body: JSON.stringify({username, password})
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Login failed");
      setToken(data.token);
      Alert.alert("Welcome", "You are signed in.");
    } catch (error) { Alert.alert("Sign in failed", error.message); }
  }

  async function askTutor() {
    if (!token) return Alert.alert("Sign in", "Sign in to use the AI tutor.");
    if (!message.trim()) return;
    try {
      const response = await fetch(`${API_BASE_URL}/tutor/chat/`, {
        method: "POST",
        headers: {"Content-Type": "application/json", "Authorization": `Token ${token}`},
        body: JSON.stringify({message, level: "A2"})
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Tutor request failed");
      setReply(data.reply); setMessage("");
    } catch (error) { Alert.alert("Tutor error", error.message); }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" backgroundColor="#102c2a"/>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <Text style={styles.brand}>linguaflow</Text>
          <Text style={styles.tagline}>LEARN WITH CONFIDENCE</Text>
          <Text style={styles.headline}>Your English journey starts here.</Text>
          <Text style={styles.subhead}>Lessons, vocabulary and a personal tutor.</Text>
        </View>
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Your learning account</Text>
          <TextInput style={styles.input} value={username} onChangeText={setUsername} placeholder="Username" autoCapitalize="none"/>
          <TextInput style={styles.input} value={password} onChangeText={setPassword} placeholder="Password" secureTextEntry/>
          <TouchableOpacity style={styles.button} onPress={signIn}><Text style={styles.buttonText}>{token ? "Signed in" : "Sign in"}</Text></TouchableOpacity>
        </View>
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Explore lessons</Text>
          {loading ? <ActivityIndicator color="#729d7a"/> : lessons.map(lesson => (
            <View key={lesson.id} style={styles.lesson}>
              <Text style={styles.level}>{lesson.level}</Text>
              <View style={{flex:1}}>
                <Text style={styles.lessonTitle}>{lesson.title}</Text>
                <Text style={styles.lessonDescription}>{lesson.description}</Text>
              </View>
            </View>
          ))}
        </View>
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>AI English Tutor</Text>
          <Text style={styles.reply}>{reply}</Text>
          <TextInput style={[styles.input,styles.messageInput]} value={message} onChangeText={setMessage} placeholder="Ask a grammar question..." multiline/>
          <TouchableOpacity style={styles.button} onPress={askTutor}><Text style={styles.buttonText}>Ask tutor</Text></TouchableOpacity>
        </View>
        <Text style={styles.footer}>LinguaFlow · Learn a little every day.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:{flex:1,backgroundColor:"#f5f7f4"}, container:{padding:18,paddingBottom:40},
  header:{backgroundColor:"#102c2a",borderRadius:18,padding:23,marginBottom:16},
  brand:{color:"#eaf4e8",fontSize:27,fontWeight:"800"},tagline:{color:"#a9c6aa",fontSize:9,letterSpacing:2,marginTop:2},
  headline:{color:"white",fontSize:27,fontWeight:"700",marginTop:31,lineHeight:34},subhead:{color:"#c2d2c7",fontSize:13,marginTop:8},
  card:{backgroundColor:"white",borderRadius:15,padding:17,marginBottom:14,borderWidth:1,borderColor:"#e5ebe4"},
  sectionTitle:{color:"#24433a",fontSize:17,fontWeight:"700",marginBottom:13},
  input:{borderWidth:1,borderColor:"#dfe8df",borderRadius:9,padding:12,marginBottom:9,color:"#24433a"},
  messageInput:{minHeight:70,textAlignVertical:"top"},
  button:{backgroundColor:"#214c40",borderRadius:9,padding:13,alignItems:"center"},buttonText:{color:"white",fontWeight:"700"},
  lesson:{flexDirection:"row",gap:12,paddingVertical:12,borderBottomWidth:1,borderBottomColor:"#edf0ec"},
  level:{color:"#598261",backgroundColor:"#eaf3e7",padding:8,borderRadius:7,overflow:"hidden",fontWeight:"700",alignSelf:"flex-start"},
  lessonTitle:{color:"#24433a",fontWeight:"700"},lessonDescription:{color:"#829188",fontSize:11,marginTop:4,lineHeight:16},
  reply:{color:"#5f7167",lineHeight:21,marginBottom:13},footer:{color:"#91a097",textAlign:"center",fontSize:11,marginTop:6}
});
