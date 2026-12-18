const SUPABASE_URL = "https://zbqvhothvzmbtichjlzv.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_AxB0eazHWKjkO3ZLUX58cQ_rSH8e-aJ";

const questions = [
 {key:"environment_type",text:"Qual tipo de ambiente você deseja avaliar?",options:[["residence","Residência"],["office","Escritório"],["school_university","Escola ou universidade"],["clinic_hospital","Clínica ou hospital"],["hotel","Hotel"],["retail","Comércio"],["other","Outro"]]},
 {key:"occupants_range",text:"Quantas pessoas costumam ocupar esse ambiente?",options:[["1_2","1 a 2 pessoas"],["3_5","3 a 5 pessoas"],["6_10","6 a 10 pessoas"],["11_20","11 a 20 pessoas"],["more_than_20","Mais de 20 pessoas"]]},
 {key:"air_renewal",text:"Como acontece a renovação do ar nesse ambiente?",options:[["openings","Principalmente por janelas e portas"],["mechanical","Principalmente por ar-condicionado ou ventilação mecânica"],["both","Por ambos"],["unknown","Não sei informar"]]},
 {key:"stuffy_frequency",text:"O ambiente costuma ficar abafado ou com sensação de ar parado?",options:[["never","Nunca"],["sometimes","Às vezes"],["frequently","Frequentemente"]]},
 {key:"moisture_signs",text:"Você percebe sinais de umidade, como manchas, infiltrações ou cheiro de mofo?",options:[["no","Não"],["occasionally","Ocasionalmente"],["frequently","Frequentemente"],["unknown","Não sei informar"]]},
 {key:"persistent_odors",text:"Você percebe odores persistentes e incomuns nesse ambiente?",options:[["no","Não"],["occasionally","Ocasionalmente"],["frequently","Frequentemente"]]},
 {key:"dust_accumulation",text:"Você percebe acúmulo frequente de poeira nesse ambiente?",options:[["no","Não"],["sometimes","Às vezes"],["frequently","Frequentemente"],["unknown","Não sei informar"]]}
];
const state = {index:0,answers:{},interest:null,submitted:false,submitting:false};
const $ = id => document.getElementById(id);
const sections = ["intro","quiz","result"];
function show(id){sections.forEach(x=>$(x).hidden=x!==id)}
function renderQuestion(){
 const q=questions[state.index], selected=state.answers[q.key];
 $("step-label").textContent=`Pergunta ${state.index+1} de ${questions.length}`;
 $("percent").textContent=`${Math.round((state.index+1)/questions.length*100)}%`;
 $("progress-fill").style.width=`${(state.index+1)/questions.length*100}%`;
 $("question").textContent=q.text;
 $("answers").replaceChildren();
 q.options.forEach(([value,label])=>{
  const b=document.createElement("button");b.type="button";b.className="answer"+(selected===value?" selected":"");b.textContent=label;b.setAttribute("aria-pressed",selected===value);
  b.addEventListener("click",()=>{state.answers[q.key]=value;renderQuestion()});$("answers").append(b);
 });
 $("back").hidden=state.index===0;
 $("next").disabled=!selected;
 $("next").textContent=state.index===questions.length-1?"Ver resultado":"Continuar";
}
function classify(a){
 const vals=[a.stuffy_frequency,a.moisture_signs,a.persistent_odors,a.dust_accumulation];
 const recurring=vals.filter(v=>v==="frequently").length;
 const occasional=vals.filter(v=>v==="sometimes"||v==="occasionally").length;
 if(recurring>=2||(recurring===1&&occasional>=2)||occasional>=3)return "several_signs";
 if(recurring===1||occasional>=2)return "some_conditions";
 return "few_signs";
}
function renderResult(){
 const category=classify(state.answers);
 const content={
  few_signs:{
   tag:"POUCOS SINAIS RELATADOS",
   title:"Poucos sinais de atenção percebidos",
   copy:"Pelo que você contou, poucos sinais de atenção aparecem na rotina desse ambiente. Isso é uma percepção positiva, mas não significa que todas as condições do ar estejam sempre adequadas: alguns fatores não são percebidos pelos sentidos e também podem variar ao longo do dia.",
   interpretation:"No momento, suas respostas não apontam um conjunto expressivo de sinais recorrentes. Ainda assim, vale observar se essa percepção se mantém em diferentes horários, situações de uso e níveis de ocupação."
  },
  some_conditions:{
   tag:"ALGUNS SINAIS RELATADOS",
   title:"Algumas condições merecem atenção",
   copy:"Pelas suas respostas, há aspectos desse ambiente que chamaram sua atenção, mesmo que não estejam presentes o tempo todo. Vale olhar para esses sinais com um pouco mais de cuidado e entender em quais situações eles aparecem.",
   interpretation:"Sensação de ar parado, sinais de umidade, odores persistentes ou poeira podem ter diferentes origens. Sozinhos, eles não identificam a causa, mas ajudam a indicar quais condições do ambiente vale investigar melhor."
  },
  several_signs:{
   tag:"DIVERSOS SINAIS RELATADOS",
   title:"Diversos sinais ambientais merecem investigação",
   copy:"Pelo que você relatou, diferentes sinais fazem parte da rotina desse ambiente. Quando eles aparecem juntos ou se repetem, vale compreender melhor o que pode estar contribuindo para essa percepção e como as condições do espaço mudam ao longo do dia.",
   interpretation:"Abafamento pode estar relacionado à renovação do ar e à ocupação; sinais de umidade merecem atenção às condições de temperatura e umidade; odores persistentes podem justificar a investigação de compostos no ar; e poeira pode estar associada a partículas em suspensão. Esses relatos orientam a investigação, mas não comprovam uma causa específica."
  }
 };
 const c=content[category];
 $("result-tag").textContent=c.tag;
 $("result-title").textContent=c.title;
 $("result-copy").textContent=c.copy;
 $("interpretation-copy").textContent=category==="few_signs"?c.interpretation:contextualInterpretation(state.answers,c.interpretation);
 $("monitoring-copy").textContent=monitoringGuidance(state.answers,category);
 $("interest-options").replaceChildren();
 [["yes","Sim, gostaria de conhecer."],["maybe","Talvez, quero saber mais."],["no","Não tenho interesse no momento."]].forEach(([v,l])=>{
  const b=document.createElement("button");b.type="button";b.className="answer"+(state.interest===v?" selected":"");b.textContent=l;
  b.addEventListener("click",()=>{if(state.submitted||state.submitting)return;state.interest=v;renderInterest();saveResponses(category)});
  $("interest-options").append(b);
 });
 show("result");
 $("save-status").textContent="Se preferir, você pode pular esta pergunta. Sua avaliação continua válida.";
}
function contextualInterpretation(a,fallback){
 const points=[];
 if(a.stuffy_frequency==="sometimes"||a.stuffy_frequency==="frequently")points.push("A sensação de abafamento pode estar relacionada à renovação do ar, à quantidade de pessoas no espaço e às condições de temperatura e umidade");
 if(a.moisture_signs==="occasionally"||a.moisture_signs==="frequently")points.push("Os sinais de umidade merecem ser observados junto às condições de temperatura e umidade do ambiente");
 if(a.persistent_odors==="occasionally"||a.persistent_odors==="frequently")points.push("Odores persistentes podem justificar uma investigação de compostos presentes no ar, mas o cheiro, por si só, não identifica a substância");
 if(a.dust_accumulation==="sometimes"||a.dust_accumulation==="frequently")points.push("O acúmulo de poeira pode indicar a necessidade de observar partículas em suspensão e as fontes de poeira no espaço");
 return points.length?points.join(". ")+".":fallback;
}
function monitoringGuidance(a,category){
 const items=[];
 if(a.stuffy_frequency==="sometimes"||a.stuffy_frequency==="frequently")items.push("CO₂, para acompanhar aspectos relacionados à renovação do ar e à ocupação, além de temperatura e umidade");
 if(a.moisture_signs==="occasionally"||a.moisture_signs==="frequently")items.push("temperatura e umidade, para observar as condições que favorecem a presença de umidade");
 if(a.persistent_odors==="occasionally"||a.persistent_odors==="frequently")items.push("TVOC, que permite acompanhar a variação de compostos orgânicos voláteis no ar, sem identificar individualmente cada substância");
 if(a.dust_accumulation==="sometimes"||a.dust_accumulation==="frequently")items.push("material particulado, para acompanhar partículas em suspensão de diferentes tamanhos");
 if(!items.length)return "O MIQAI acompanha continuamente parâmetros como CO₂, temperatura, umidade, compostos orgânicos voláteis (TVOC) e material particulado. Assim, ajuda a observar mudanças que nem sempre são percebidas no dia a dia.";
 return "O monitoramento contínuo do MIQAI pode ajudar a observar "+items.join("; ")+". As medições acrescentam informações objetivas à percepção de quem utiliza o ambiente.";
}
async function saveResponses(category){
 if(state.submitted||state.submitting)return;
 state.submitting=true;
 $("save-status").textContent="Registrando sua avaliação…";
 document.querySelectorAll("#interest-options .answer").forEach(b=>b.disabled=true);
 $("skip-interest").disabled=true;
 const payload={questionnaire_version:"v1",...state.answers,result_category:category,commercial_interest:state.interest};
 try{
  const response=await fetch(`${SUPABASE_URL}/rest/v1/assessment_responses`,{method:"POST",headers:{"Content-Type":"application/json","apikey":SUPABASE_PUBLISHABLE_KEY,"Authorization":`Bearer ${SUPABASE_PUBLISHABLE_KEY}`,"Prefer":"return=minimal"},body:JSON.stringify(payload)});
  if(!response.ok)throw new Error(`HTTP ${response.status}`);
  state.submitted=true;
  $("save-status").textContent="Avaliação registrada. Obrigado por compartilhar sua percepção.";
 }catch(error){
  console.error("Falha ao registrar avaliação:",error);
  $("save-status").textContent="Não foi possível registrar as respostas agora. Seu resultado continua disponível; tente novamente ou pule esta pergunta.";
  document.querySelectorAll("#interest-options .answer").forEach(b=>b.disabled=false);
  $("skip-interest").disabled=false;
 }finally{state.submitting=false;}
}
function renderInterest(){
 document.querySelectorAll("#interest-options .answer").forEach((b,i)=>{const value=["yes","maybe","no"][i];b.classList.toggle("selected",state.interest===value)});
}
$("start").addEventListener("click",()=>{show("quiz");renderQuestion()});
$("back").addEventListener("click",()=>{if(state.index>0){state.index--;renderQuestion()}});
$("next").addEventListener("click",()=>{if(!state.answers[questions[state.index].key])return;if(state.index<questions.length-1){state.index++;renderQuestion()}else renderResult()});
$("skip-interest").addEventListener("click",()=>saveResponses(classify(state.answers)));
$("restart").addEventListener("click",()=>{state.index=0;state.answers={};state.interest=null;state.submitted=false;state.submitting=false;show("intro")});
