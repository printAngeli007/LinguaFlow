import { useEffect, useState } from "react";
import { BrowserProvider, Contract, JsonRpcProvider, toBeHex } from "ethers";
import certificateAbi from "./contracts/CourseCertificate.abi.json";
import { BookOpen, Brain, ChartNoAxesColumn, CheckCircle2, ChevronRight, Languages, LogOut, Menu, Send, Sparkles, Target, Trophy, X, GraduationCap, Plus, Pencil, Trash2, Save, Award, ShieldCheck, ExternalLink } from "lucide-react";

const API = import.meta.env.VITE_API_BASE || "";
async function api(path, options = {}) {
  const token = localStorage.getItem("linguaflow_token");
  const response = await fetch(`${API}/api${path}`, {
    ...options, headers: {"Content-Type":"application/json", ...(token ? {Authorization:`Token ${token}`} : {}), ...(options.headers || {})}
  });
  const data = await response.json().catch(()=>({}));
  if (!response.ok) throw new Error(data.detail || "Request failed");
  return data;
}

const nav = [["Overview","overview",ChartNoAxesColumn],["Lessons","lessons",BookOpen],["Vocabulary","vocabulary",Languages],["AI Tutor","tutor",Brain],["Progress","progress",Target],["Certificates","certificates",Award]];

const lessonImages = [
  {
    src: "https://images.unsplash.com/photo-1759984782106-4b56d0aa05b8?auto=format&fit=crop&w=1000&q=82",
    alt: "Student wearing headphones while studying at a desk"
  },
  {
    src: "https://images.unsplash.com/photo-1756032433560-56547efed550?auto=format&fit=crop&w=1000&q=82",
    alt: "Learner studying with books in a library"
  },
  {
    src: "https://images.unsplash.com/photo-1769794371055-54436b54577e?auto=format&fit=crop&w=1000&q=82",
    alt: "Open book, laptop and study materials on a desk"
  }
];

export default function App() {
  const [token,setToken] = useState(localStorage.getItem("linguaflow_token") || "");
  const [user,setUser] = useState(localStorage.getItem("linguaflow_user") || "");
  const [page,setPage] = useState("overview");
  const [lessons,setLessons] = useState([]);
  const [words,setWords] = useState([]);
  const [progress,setProgress] = useState([]);
  const [certificates,setCertificates] = useState([]);
  const [blockchainConfig,setBlockchainConfig] = useState({configured:false,chain_id:11155111,contract_address:"",rpc_url:"https://ethereum-sepolia-rpc.publicnode.com"});
  const [notice,setNotice] = useState("");
  const [loading,setLoading] = useState(true);
  const [auth,setAuth] = useState(false);
  const [authMode,setAuthMode] = useState("login");
  const [menu,setMenu] = useState(false);
  const [isTeacher,setIsTeacher] = useState(false);

  const visibleNav = isTeacher ? [...nav, ["Teacher Studio", "teacher", GraduationCap]] : nav;

  useEffect(() => {
    if (!token) { setIsTeacher(false); return; }
    api("/auth/me/").then(profile => setIsTeacher(Boolean(profile.is_teacher))).catch(() => setIsTeacher(false));
  }, [token]);

  async function refresh() {
    setLoading(true);
    try {
      const [l,w,bc] = await Promise.all([api("/lessons/"),api("/vocabulary/"),api("/blockchain/config/")]);
      setLessons(l.results || l); setWords(w.results || w); setBlockchainConfig(bc);
      if (token) {
        const [p,c] = await Promise.all([api("/progress/"),api("/certificates/")]);
        setProgress(p); setCertificates(c);
      } else { setProgress([]); setCertificates([]); }
    } catch(e) { setNotice(e.message); }
    finally { setLoading(false); }
  }
  useEffect(()=>{refresh();},[token]);
  useEffect(()=>{
    if (!token || page !== "certificates") return;
    Promise.all([api("/progress/"), api("/certificates/")])
      .then(([p,c])=>{setProgress(p);setCertificates(c);})
      .catch(error=>setNotice(error.message));
  },[token,page]);

  async function authSubmit(e) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const username = String(f.get("username")).trim();
    const isRegister = authMode === "register";
    try {
      const data = await api(isRegister?"/auth/register/":"/auth/login/",{method:"POST",body:JSON.stringify({
        username, password:f.get("password"), ...(isRegister?{email:f.get("email")}:{})
      })});
      localStorage.setItem("linguaflow_token",data.token);
      localStorage.setItem("linguaflow_user",username);
      setToken(data.token); setUser(username); setAuth(false); setNotice("Welcome to LinguaFlow!");
    } catch(err) { setNotice(err.message); }
  }
  function logout() {
    localStorage.removeItem("linguaflow_token"); localStorage.removeItem("linguaflow_user");
    setToken(""); setUser(""); setProgress([]); setCertificates([]); setNotice("Signed out.");
  }


  async function issueCourseCertificate(lessonId) {
    if (!token) { setAuthMode("login"); setAuth(true); return; }
    if (!blockchainConfig.configured || !blockchainConfig.contract_address) {
      setNotice("Blockchain is not configured yet. Deploy CourseCertificate to Sepolia and set BLOCKCHAIN_CONTRACT_ADDRESS in the backend .env.");
      return;
    }
    try {
      const prepared = await api("/certificates/", {method:"POST", body:JSON.stringify({lesson_id:lessonId})});
      if (!window.ethereum) throw new Error("Install MetaMask to issue a certificate on Sepolia.");
      let provider = new BrowserProvider(window.ethereum);
      await provider.send("eth_requestAccounts", []);
      const expectedChain = Number(blockchainConfig.chain_id || 11155111);
      const currentNetwork = await provider.getNetwork();
      if (Number(currentNetwork.chainId) !== expectedChain) {
        try {
          await window.ethereum.request({method:"wallet_switchEthereumChain", params:[{chainId:toBeHex(expectedChain)}]});
        } catch (switchError) {
          if (switchError.code !== 4902) throw switchError;
          await window.ethereum.request({method:"wallet_addEthereumChain", params:[{
            chainId:toBeHex(expectedChain), chainName:"Ethereum Sepolia",
            nativeCurrency:{name:"Sepolia Ether",symbol:"ETH",decimals:18},
            rpcUrls:[blockchainConfig.rpc_url], blockExplorerUrls:["https://sepolia.etherscan.io"]
          }]});
        }
        provider = new BrowserProvider(window.ethereum);
      }
      const activeNetwork = await provider.getNetwork();
      if (Number(activeNetwork.chainId) !== expectedChain) throw new Error("Please switch MetaMask to Ethereum Sepolia (chain ID 11155111).");
      const signer = await provider.getSigner();
      const signerAddress = await signer.getAddress();
      const contract = new Contract(blockchainConfig.contract_address, certificateAbi, signer);
      const owner = await contract.owner();
      if (owner.toLowerCase() !== signerAddress.toLowerCase()) {
        throw new Error("This wallet is not the contract owner. Deploy CourseCertificate on Sepolia using this MetaMask account, then set its address in the backend .env.");
      }
      const already = await contract.verifyCertificate(prepared.certificate_hash);
      if (already[0]) {
        setNotice("This certificate hash is already registered on-chain.");
        await refresh();
        return;
      }
      setNotice("Confirm the certificate transaction in MetaMask...");
      const tx = await contract.issueCertificate(prepared.certificate_hash);
      setNotice("Transaction sent. Waiting for Sepolia confirmation...");
      await tx.wait();
      await api(`/certificates/${prepared.id}/confirm/`, {method:"POST", body:JSON.stringify({transaction_hash:tx.hash, contract_address:blockchainConfig.contract_address, chain_id:expectedChain})});
      await refresh();
      setNotice("Blockchain certificate issued successfully on Sepolia.");
    } catch (error) {
      setNotice(error.shortMessage || error.reason || error.message || "Certificate issue failed.");
    }
  }

  async function verifyCourseCertificate(certificateHash) {
    if (!blockchainConfig.contract_address) { setNotice("Set the Sepolia contract address in the backend .env first."); return; }
    try {
      const provider = new JsonRpcProvider(blockchainConfig.rpc_url);
      const contract = new Contract(blockchainConfig.contract_address, certificateAbi, provider);
      const result = await contract.verifyCertificate(certificateHash);
      if (result[0]) {
        setNotice(`Certificate is VALID on Sepolia. Issued at ${new Date(Number(result[1]) * 1000).toLocaleString()}.`);
      } else if (result[2] !== 0n) {
        setNotice(`Certificate was REVOKED on Sepolia at ${new Date(Number(result[2]) * 1000).toLocaleString()}.`);
      } else {
        setNotice("No valid on-chain certificate was found for this hash.");
      }
    } catch (error) {
      setNotice(error.shortMessage || error.message || "Could not verify certificate on Sepolia.");
    }
  }

  const completed = progress.filter(p=>p.completed).length;
  const average = progress.length ? Math.round(progress.reduce((a,p)=>a+p.best_score,0)/progress.length) : 0;

  return <div className="shell">
    <aside className={`sidebar ${menu?"open":""}`}>
      <div className="brand"><div className="brand-icon">L</div><div><b>lingua<span>flow</span></b><small>LEARN WITH CONFIDENCE</small></div><button className="mobile-close" onClick={()=>setMenu(false)}><X/></button></div>
      <div className="nav-label">WORKSPACE</div>
      {visibleNav.map(([label,key,Icon])=><button key={key} className={`nav-link ${page===key?"active":""}`} onClick={()=>{setPage(key);setMenu(false);}}><Icon size={18}/>{label}{key==="tutor"&&<i>AI</i>}</button>)}
      <div className="side-bottom"><div className="tip"><Sparkles/><b>Small steps, big progress.</b><p>15 minutes of English every day can make a difference.</p></div><div className="user"><div className="avatar">{user?user[0].toUpperCase():"G"}</div><div><b>{user||"Guest learner"}</b><small>{token?(isTeacher?"Teacher account":"Learner account"):"Preview mode"}</small></div>{token&&<button onClick={logout}><LogOut size={16}/></button>}</div></div>
    </aside>
    <main>
      <header><button className="mobile-menu" onClick={()=>setMenu(true)}><Menu/></button><span>Workspace <b>/ {visibleNav.find(x=>x[1]===page)?.[0]}</b></span><div className="header-right"><small>YOUR ENGLISH JOURNEY</small>{token?<button className="outline" onClick={logout}>Sign out</button>:<button className="outline" onClick={()=>{setAuthMode("login");setAuth(true);}}>Sign in</button>}<div className="avatar">{user?user[0].toUpperCase():"G"}</div></div></header>
      <section className="content">
        {notice&&<div className="notice">{notice}<button onClick={()=>setNotice("")}><X size={15}/></button></div>}
        {page==="overview"&&<Overview lessons={lessons} words={words} loading={loading} completed={completed} average={average} go={setPage}/>}
        {page==="lessons"&&<Lessons lessons={lessons} loading={loading} token={token} notice={setNotice}/>}
        {page==="vocabulary"&&<Vocabulary words={words}/>}
        {page==="tutor"&&<Tutor token={token} notice={setNotice}/>}
        {page==="progress"&&<Progress data={progress} token={token} completed={completed} average={average}/> }
        {page==="certificates"&&<Certificates data={progress} certificates={certificates} config={blockchainConfig} token={token} onIssue={issueCourseCertificate} onVerify={verifyCourseCertificate}/> }
        {page==="teacher"&&isTeacher&&<TeacherStudio notice={setNotice} onChanged={refresh}/>}
      </section>
    </main>
    {auth&&<div className="overlay" onClick={()=>setAuth(false)}><div className="modal" onClick={e=>e.stopPropagation()}>
      <button className="modal-x" onClick={()=>setAuth(false)}><X/></button><div className="eyebrow">YOUR LEARNING JOURNEY</div><h2>{authMode==="login"?"Welcome back":"Create your account"}</h2><p>Sign in to save your progress and talk to your AI tutor.</p>
      <form onSubmit={authSubmit}><input name="username" placeholder="Username" required/>{authMode==="register"&&<input name="email" type="email" placeholder="Email" required/>}<input name="password" type="password" minLength="8" placeholder="Password (min 8 characters)" required/><button className="primary">{authMode==="login"?"Sign in":"Create account"}</button></form>
      <button className="switch" onClick={()=>setAuthMode(authMode==="login"?"register":"login")}>{authMode==="login"?"Create an account":"Already registered? Sign in"}</button><small className="demo">Demo: demo / LearnEnglish123!</small>
    </div></div>}
  </div>;
}

function Heading({tag,title,desc,action}) { return <div className="heading"><div><div className="eyebrow">{tag}</div><h1>{title}</h1><p>{desc}</p></div>{action}</div>; }
function Stat({icon:Icon,label,value,detail}) { return <div className="stat"><div className="stat-top"><span><Icon size={17}/></span><small>{detail}</small></div><b>{value}</b><p>{label}</p></div>; }
function Overview({lessons,words,loading,completed,average,go}) {
  return <>
    <Heading tag="YOUR LEARNING SPACE" title={<>Make English part of <em>your story.</em></>} desc="Build confidence one lesson, one word and one conversation at a time." action={<button className="primary" onClick={()=>go("lessons")}><BookOpen size={16}/> Explore lessons</button>}/>
    <div className="hero">
      <div className="hero-copy">
        <div className="eyebrow light">✦ YOUR PERSONAL LEARNING SPACE</div>
        <h2>Progress is built<br/>one <em>small step</em> at a time.</h2>
        <p>Learn at your own pace with structured lessons, practical exercises and your AI English tutor.</p>
        <button className="hero-btn" onClick={()=>go("tutor")}>Meet your AI tutor <ChevronRight size={16}/></button>
      </div>
      <div className="hero-photo">
        <img src="https://images.unsplash.com/photo-1769794371055-54436b54577e?auto=format&fit=crop&w=1400&q=85" alt="A calm study desk with an open book, laptop and learning materials" />
      </div>
    </div>
    <div className="stats"><Stat icon={BookOpen} label="Available lessons" value={loading?"—":lessons.length} detail="Ready to explore"/><Stat icon={Languages} label="Vocabulary words" value={loading?"—":words.length} detail="Grow your word bank"/><Stat icon={Trophy} label="Completed lessons" value={completed} detail="Your achievements"/><Stat icon={Target} label="Average score" value={`${average}%`} detail="Across your attempts"/></div>
    <div className="section-title"><div className="eyebrow">START LEARNING</div><h2>Choose your next step</h2></div>
    <div className="cards">{lessons.slice(0,3).map((l,i)=><LessonCard key={l.id} lesson={l} index={i} onClick={()=>go("lessons")}/>)}</div>
    {!lessons.length&&!loading&&<Empty text="No lessons available. Check the backend and seed_demo command."/>}
  </>;
}
function LessonCard({lesson,index,onClick}) {
  const photo = lessonImages[index % lessonImages.length];
  return <button className="lesson-card" onClick={onClick}>
    <div className={`lesson-cover c${index%3}`}>
      <img src={photo.src} alt={photo.alt} loading="lazy" />
      <div className="lesson-cover-shade" />
      <span>{lesson.level}</span>
      <BookOpen className="lesson-cover-icon" size={30}/>
      <b>0{index+1}</b>
    </div>
    <div className="lesson-body"><small>{lesson.level} COURSE · {lesson.word_count||0} WORDS</small><h3>{lesson.title}</h3><p>{lesson.description}</p><footer>Explore lesson <ChevronRight size={15}/></footer></div>
  </button>;
}
function Lessons({lessons,loading,token,notice}) {
  const [selected,setSelected]=useState(null),[q,setQ]=useState("");
  if(selected)return <LessonDetail lesson={selected} token={token} back={()=>setSelected(null)} notice={notice}/>;
  const shown=lessons.filter(l=>(l.title+l.description+l.level).toLowerCase().includes(q.toLowerCase()));
  return <><Heading tag="YOUR CURRICULUM" title="Lessons that move you forward." desc="Structured English practice from beginner to advanced."/><input className="search" placeholder="Search lessons..." value={q} onChange={e=>setQ(e.target.value)}/><div className="cards">{shown.map((l,i)=><LessonCard key={l.id} lesson={l} index={i} onClick={()=>setSelected(l)}/>)}</div>{!shown.length&&!loading&&<Empty text="No lessons match your search."/>}</>;
}
function LessonDetail({lesson,token,back,notice}) {
  const [answers,setAnswers]=useState({}),[results,setResults]=useState({});
  return <><button className="back" onClick={back}>← Back to lessons</button><Heading tag={`${lesson.level} LESSON`} title={lesson.title} desc={lesson.description}/><div className="panel"><h3>Lesson notes</h3><p>{lesson.content}</p></div>{lesson.resources?.length>0&&<div className="panel"><h3>Learning materials</h3>{lesson.resources.map(resource=><p key={resource.id}><a href={resource.file} target="_blank" rel="noreferrer">{resource.title} ↗</a> — {resource.description}</p>)}</div>}{!token&&<div className="notice">Sign in to save answers. Demo: demo / LearnEnglish123!</div>}
    {lesson.exercises?.map((ex,i)=><div className="panel" key={ex.id}><small>QUESTION {i+1}</small><h3>{ex.question}</h3><div className="options">{ex.options.map(x=><button className={answers[ex.id]===x?"chosen":""} onClick={()=>setAnswers({...answers,[ex.id]:x})} key={x}>{x}</button>)}</div><button className="primary" disabled={!token||!answers[ex.id]} onClick={async()=>{try{setResults({...results,[ex.id]:await api(`/exercises/${ex.id}/submit/`,{method:"POST",body:JSON.stringify({answer:answers[ex.id]})})});}catch(e){notice(e.message);}}}>Check answer</button>{results[ex.id]&&<p className={results[ex.id].correct?"success":"wrong"}>{results[ex.id].correct?"Correct!":"Not quite."} {results[ex.id].explanation} Score: {results[ex.id].score}%</p>}</div>)}
  </>;
}
function Vocabulary({words}) {
  const [q,setQ]=useState("");const list=words.filter(w=>(w.word+w.translation).toLowerCase().includes(q.toLowerCase()));
  return <><Heading tag="BUILD YOUR WORD BANK" title="Words worth remembering." desc="Explore useful vocabulary and learn it in context."/><input className="search" placeholder="Search vocabulary..." value={q} onChange={e=>setQ(e.target.value)}/><div className="cards">{list.map(w=><div className="word panel" key={w.id}><small>{w.level}</small><h3>{w.word}</h3><b>{w.translation}</b><p>{w.example}</p></div>)}</div></>;
}
function Tutor({token,notice}) {
  const [msgs,setMsgs]=useState([{role:"assistant",text:"Hello! I'm your LinguaFlow English tutor. Ask me about grammar, vocabulary or start a conversation."}]);
  const [input,setInput]=useState(""),[level,setLevel]=useState("A2"),[busy,setBusy]=useState(false);
  async function send(e){
    e.preventDefault();
    if(!input.trim())return;
    if(!token){notice("Please sign in first. Demo: demo / LearnEnglish123!");return;}
    const text=input.trim();
    const history=msgs.filter(m=>m.role==="user"||m.role==="assistant").slice(-8).map(m=>({role:m.role,content:m.text}));
    setMsgs(m=>[...m,{role:"user",text}]);setInput("");setBusy(true);
    try{
      const r=await api("/tutor/chat/",{method:"POST",body:JSON.stringify({message:text,level,history})});
      setMsgs(m=>[...m,{role:"assistant",text:r.reply,mode:r.mode,model:r.model}]);
      if(r.mode==="ollama_unavailable") notice("Cannot reach Ollama. Check that Ollama is running and OLLAMA_HOST is set to 0.0.0.0:11434.");
      else if(r.mode==="ollama_error") notice("Ollama returned an error. Check the model name and backend logs.");
      else if(r.mode==="demo") notice("Tutor is using the demo fallback, not the local language model.");
    }catch(err){notice(err.message);}finally{setBusy(false);}
  }
  return <><Heading tag="YOUR AI LEARNING PARTNER" title="Practise with your AI tutor." desc="Ask questions, practise conversations and get helpful explanations."/><div className="tutor-grid"><div className="chat panel"><div className="chat-head"><Brain/><div><b>LinguaFlow Tutor</b><small>Ready to practise</small></div><span>AI TUTOR</span></div><div className="messages">{msgs.map((m,i)=><div className={`bubble ${m.role}`} key={i}><b>{m.role==="assistant"?"Tutor":"You"}</b><p>{m.text}</p>{m.mode&&<small>{m.mode==="ollama"?`Local AI · ${m.model||"Ollama"}`:`${m.mode} response`}</small>}</div>)}{busy&&<p>Thinking...</p>}</div><form className="send" onSubmit={send}><input value={input} onChange={e=>setInput(e.target.value)} placeholder="Ask something in English..."/><button disabled={busy||!input.trim()}><Send size={16}/></button></form></div><div className="panel tutor-settings">
      <div className="tutor-photo">
        <img src="https://images.unsplash.com/photo-1759984782106-4b56d0aa05b8?auto=format&fit=crop&w=900&q=82" alt="Student practising English with headphones and a notebook" loading="lazy" />
        <div className="tutor-photo-caption"><b>Practice makes progress.</b><span>Speak a little every day.</span></div>
      </div>
      <div className="eyebrow">YOUR LEVEL</div><h3>Personalise practice</h3><select value={level} onChange={e=>setLevel(e.target.value)}>{["A1","A2","B1","B2","C1"].map(x=><option key={x}>{x}</option>)}</select><p>Choose your level to adapt vocabulary and explanations.</p><div className="eyebrow">TRY ASKING</div>{["Explain Present Simple","Correct: She go to school","Let's practise a job interview"].map(x=><button className="prompt" key={x} onClick={()=>setInput(x)}>{x} →</button>)}</div></div></>;
}

function TeacherStudio({notice,onChanged}) {
  const emptyLesson={title:"",slug:"",level:"A1",description:"",content:"",order:1,is_published:true};
  const [lessons,setLessons]=useState([]);
  const [lesson,setLesson]=useState(emptyLesson);
  const [editingId,setEditingId]=useState(null);
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [exercise,setExercise]=useState({lesson:"",question:"",options:"",correct_answer:"",explanation:"",order:1});
  const [word,setWord]=useState({lesson:"",word:"",translation:"",example:"",level:"A1"});

  async function load(){
    setLoading(true);
    try{const data=await api("/teacher/lessons/");const items=data.results||data;setLessons(items);if(!exercise.lesson&&items.length)setExercise(v=>({...v,lesson:String(items[0].id)}));if(!word.lesson&&items.length)setWord(v=>({...v,lesson:String(items[0].id)}));}
    catch(e){notice(e.message);}finally{setLoading(false);}
  }
  useEffect(()=>{load();},[]);

  function setTitle(value){
    const map={а:"a",б:"b",в:"v",г:"h",ґ:"g",д:"d",е:"e",є:"ye",ж:"zh",з:"z",и:"y",і:"i",ї:"yi",й:"i",к:"k",л:"l",м:"m",н:"n",о:"o",п:"p",р:"r",с:"s",т:"t",у:"u",ф:"f",х:"kh",ц:"ts",ч:"ch",ш:"sh",щ:"shch",ь:"",ю:"yu",я:"ya"};
    const slug=value.toLowerCase().split("").map(char=>map[char]??char).join("").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
    setLesson(v=>({...v,title:value,...(!editingId?{slug}: {})}));
  }
  async function saveLesson(e){
    e.preventDefault();setSaving(true);
    try{
      const method=editingId?"PATCH":"POST";
      await api(editingId?`/teacher/lessons/${editingId}/`:"/teacher/lessons/",{method,body:JSON.stringify(lesson)});
      notice(editingId?"Lesson updated successfully.":"Lesson created successfully.");
      setLesson(emptyLesson);setEditingId(null);await load();onChanged();
    }catch(err){notice(err.message);}finally{setSaving(false);}
  }
  function editLesson(item){setLesson({title:item.title,slug:item.slug,level:item.level,description:item.description,content:item.content,order:item.order,is_published:item.is_published});setEditingId(item.id);window.scrollTo({top:0,behavior:"smooth"});}
  async function deleteLesson(id){
    if(!window.confirm("Delete this lesson and its exercises?"))return;
    try{await api(`/teacher/lessons/${id}/`,{method:"DELETE"});notice("Lesson deleted.");await load();onChanged();}
    catch(err){notice(err.message);}
  }
  async function saveExercise(e){
    e.preventDefault();
    const options=exercise.options.split("|").map(v=>v.trim()).filter(Boolean);
    try{
      await api("/teacher/exercises/",{method:"POST",body:JSON.stringify({...exercise,lesson:Number(exercise.lesson),options,order:Number(exercise.order)})});
      notice("Exercise added to lesson.");setExercise(v=>({...v,question:"",options:"",correct_answer:"",explanation:""}));await load();onChanged();
    }catch(err){notice(err.message);}
  }
  async function saveWord(e){
    e.preventDefault();
    try{
      await api("/teacher/vocabulary/",{method:"POST",body:JSON.stringify({...word,lesson:word.lesson?Number(word.lesson):null})});
      notice("Vocabulary word added.");setWord(v=>({...v,word:"",translation:"",example:""}));onChanged();
    }catch(err){notice(err.message);}
  }

  return <>
    <Heading tag="TEACHER WORKSPACE" title="Build your curriculum." desc="Create lessons, add exercises and grow the vocabulary library."/>
    <div className="teacher-intro"><GraduationCap/><div><b>Teacher Studio</b><p>Changes saved here are published to the learner catalog and become available to the AI Tutor as course context.</p></div></div>
    <div className="teacher-grid">
      <form className="panel teacher-form" onSubmit={saveLesson}>
        <div className="teacher-form-head"><div><div className="eyebrow">CURRICULUM BUILDER</div><h3>{editingId?"Edit lesson":"Create a new lesson"}</h3></div><BookOpen/></div>
        <label>Lesson title<input required value={lesson.title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Present Perfect Basics"/></label>
        <label>URL slug<input required pattern="[a-z0-9-]+" value={lesson.slug} onChange={e=>setLesson(v=>({...v,slug:e.target.value}))} placeholder="present-perfect-basics"/></label>
        <div className="form-row"><label>CEFR level<select value={lesson.level} onChange={e=>setLesson(v=>({...v,level:e.target.value}))}>{["A1","A2","B1","B2","C1"].map(x=><option key={x}>{x}</option>)}</select></label><label>Order<input type="number" min="1" value={lesson.order} onChange={e=>setLesson(v=>({...v,order:Number(e.target.value)}))}/></label></div>
        <label>Short description<textarea required rows="2" value={lesson.description} onChange={e=>setLesson(v=>({...v,description:e.target.value}))} placeholder="What will the learner practise?"/></label>
        <label>Lesson notes / teaching material<textarea rows="5" value={lesson.content} onChange={e=>setLesson(v=>({...v,content:e.target.value}))} placeholder="Explain the topic, rules, examples and useful phrases..."/></label>
        <label className="publish-check"><input type="checkbox" checked={lesson.is_published} onChange={e=>setLesson(v=>({...v,is_published:e.target.checked}))}/> Publish lesson immediately</label>
        <div className="form-actions"><button className="primary" type="submit" disabled={saving}><Save size={15}/>{saving?"Saving...":editingId?"Save changes":"Create lesson"}</button>{editingId&&<button type="button" className="outline" onClick={()=>{setLesson(emptyLesson);setEditingId(null);}}>Cancel</button>}</div>
      </form>
      <div className="teacher-side-stack">
        <form className="panel teacher-form" onSubmit={saveExercise}>
          <div className="eyebrow">PRACTICE BUILDER</div><h3>Add an exercise</h3>
          <label>Lesson<select required value={exercise.lesson} onChange={e=>setExercise(v=>({...v,lesson:e.target.value}))}><option value="">Select lesson</option>{lessons.map(l=><option key={l.id} value={l.id}>{l.level} · {l.title}</option>)}</select></label>
          <label>Question<textarea required rows="2" value={exercise.question} onChange={e=>setExercise(v=>({...v,question:e.target.value}))} placeholder="She ___ to school every day."/></label>
          <label>Options (separate with |)<input required value={exercise.options} onChange={e=>setExercise(v=>({...v,options:e.target.value}))} placeholder="go | goes | going"/></label>
          <label>Correct answer<input required value={exercise.correct_answer} onChange={e=>setExercise(v=>({...v,correct_answer:e.target.value}))} placeholder="goes"/></label>
          <label>Explanation<textarea rows="2" value={exercise.explanation} onChange={e=>setExercise(v=>({...v,explanation:e.target.value}))} placeholder="We add -s with he/she/it."/></label>
          <button className="primary" type="submit" disabled={!lessons.length}><Plus size={15}/> Add exercise</button>
        </form>
        <form className="panel teacher-form" onSubmit={saveWord}>
          <div className="eyebrow">VOCABULARY BUILDER</div><h3>Add a vocabulary word</h3>
          <label>Word<input required value={word.word} onChange={e=>setWord(v=>({...v,word:e.target.value}))} placeholder="improve"/></label>
          <label>Translation<input required value={word.translation} onChange={e=>setWord(v=>({...v,translation:e.target.value}))} placeholder="покращувати"/></label>
          <label>Example<input value={word.example} onChange={e=>setWord(v=>({...v,example:e.target.value}))} placeholder="I want to improve my English."/></label>
          <div className="form-row"><label>Level<select value={word.level} onChange={e=>setWord(v=>({...v,level:e.target.value}))}>{["A1","A2","B1","B2","C1"].map(x=><option key={x}>{x}</option>)}</select></label><label>Lesson<select value={word.lesson} onChange={e=>setWord(v=>({...v,lesson:e.target.value}))}><option value="">No lesson</option>{lessons.map(l=><option key={l.id} value={l.id}>{l.title}</option>)}</select></label></div>
          <button className="primary" type="submit"><Plus size={15}/> Add word</button>
        </form>
      </div>
    </div>
    <div className="section-title"><div className="eyebrow">CONTENT MANAGEMENT</div><h2>Existing lessons</h2></div>
    {loading?<div className="empty">Loading lessons...</div>:<div className="teacher-lesson-list">{lessons.map(item=><div className="teacher-lesson-row" key={item.id}><div><span className="level-chip">{item.level}</span><b>{item.title}</b><small>{item.slug} · {item.is_published?"Published":"Draft"}</small></div><div className="teacher-row-actions"><button className="outline" onClick={()=>editLesson(item)}><Pencil size={14}/> Edit</button><button className="danger-btn" onClick={()=>deleteLesson(item.id)}><Trash2 size={14}/> Delete</button></div></div>)}</div>}
  </>;
}

function Certificates({data,certificates,config,token,onIssue,onVerify}) {
  const [manualHash,setManualHash] = useState("");
  const validHash = /^0x[a-fA-F0-9]{64}$/.test(manualHash.trim());
  const completedCourses = token ? data.filter(item=>item.completed) : [];
  const byLesson = new Map(certificates.map(item=>[Number(item.lesson_id),item]));
  return <>
    <Heading tag="BLOCKCHAIN CREDENTIALS" title="Verifiable course certificates." desc="LinguaFlow stores certificate details privately and anchors only a Keccak-256 proof on Ethereum Sepolia."/>
    <div className="certificate-notice">
      <ShieldCheck size={20}/><div><b>Sepolia test network</b><p>Testnet transactions use Sepolia test ETH, not real funds. Issuing requires MetaMask and the wallet that deployed the CourseCertificate contract.</p></div>
    </div>
    {!config.configured&&<div className="notice">Blockchain contract is not configured yet. Deploy CourseCertificate to Sepolia and set BLOCKCHAIN_CONTRACT_ADDRESS in the backend .env.</div>}
    <div className="panel certificate-verify-panel">
      <div><div className="eyebrow">PUBLIC VERIFICATION</div><h3>Verify a certificate hash</h3><p>Paste the 0x-prefixed 32-byte certificate hash to check its status directly on Sepolia.</p></div>
      <input className="search" value={manualHash} onChange={e=>setManualHash(e.target.value)} placeholder="0x… (64 hexadecimal characters)" aria-label="Certificate hash"/>
      <button className="outline" disabled={!config.configured||!validHash} onClick={()=>onVerify(manualHash.trim())}>Verify on blockchain</button>
    </div>
    {!token&&<Empty text="Sign in to issue certificates for your completed lessons. Public hash verification is available above."/>}
    {token&&completedCourses.length===0&&<Empty text="Complete all exercises in a lesson to unlock its certificate."/>}
    {token&&<div className="certificate-list">
      {completedCourses.map(item=>{
        const certificate=byLesson.get(Number(item.lesson));
        return <div className="panel certificate-card" key={item.lesson}>
          <div className="certificate-icon"><Award size={22}/></div>
          <div className="certificate-copy"><span className="level-chip">{item.lesson_level}</span><h3>{item.lesson_title}</h3>
            {certificate?<><small className="certificate-hash">Hash: {certificate.certificate_hash}</small><p>{certificate.is_on_chain?"Registered on blockchain":"Prepared — waiting for on-chain registration"}</p>{certificate.transaction_hash&&<a href={`https://sepolia.etherscan.io/tx/${certificate.transaction_hash}`} target="_blank" rel="noreferrer">View transaction <ExternalLink size={12}/></a>}</>:<p>Course completed. You can issue its verifiable certificate.</p>}</div>
          <div className="certificate-actions">{certificate?.is_on_chain?<button className="outline" onClick={()=>onVerify(certificate.certificate_hash)}>Verify on-chain</button>:<button className="primary" disabled={!config.configured} onClick={()=>onIssue(item.lesson)}>{certificate?"Continue registration":"Issue certificate"}</button>}</div>
        </div>;
      })}
    </div>}
  </>;
}

function Progress({data,token,completed,average}) {
  if(!token)return <><Heading tag="YOUR GROWTH" title="Progress that adds up." desc="Sign in to save learning activity."/><Empty text="Sign in with the demo account to view progress."/></>;
  return <><Heading tag="YOUR GROWTH" title="Look how far you've come." desc="Your activity and results in one place."/><div className="stats"><Stat icon={CheckCircle2} label="Completed lessons" value={completed} detail="Achievements"/><Stat icon={Target} label="Average score" value={`${average}%`} detail="Across attempts"/></div>{data.map(p=><div className="panel progress-row" key={p.id}><b>{p.lesson_title}</b><span>{p.lesson_level} · {p.best_score}% · {p.completed?"Completed":"In progress"}</span></div>)}</>;
}
function Empty({text}){return <div className="empty">{text}</div>}
