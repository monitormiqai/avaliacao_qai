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
const state = {index:0,answers:{},interest:null,submitted:false};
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
  few_signs:{tag:"POUCOS SINAIS RELATADOS",title:"Poucos sinais de atenção percebidos",copy:"Pelas suas respostas, poucos sinais ambientais foram percebidos no cotidiano desse ambiente. Mesmo quando poucos sinais são percebidos, podem existir condições que não são identificadas pelos sentidos.",monitor:"O monitoramento pode acompanhar temperatura, umidade e partículas em suspensão, além de outros parâmetros ambientais."},
  some_conditions:{tag:"ALGUNS SINAIS RELATADOS",title:"Algumas condições merecem atenção",copy:"Suas respostas indicam alguns sinais ambientais que merecem ser observados com mais cuidado. O acompanhamento contínuo ajuda a identificar variações que uma observação ocasional pode não revelar.",monitor:relevantMonitoring(state.answers)},
  several_signs:{tag:"DIVERSOS SINAIS RELATADOS",title:"Diversos sinais ambientais merecem investigação",copy:"Suas respostas indicam diferentes sinais ambientais recorrentes ou ocasionais. Vale compreender melhor o que está acontecendo nesse ambiente.",monitor:relevantMonitoring(state.answers)}
 };
 const c=content[category];$("result-tag").textContent=c.tag;$("result-title").textContent=c.title;$("result-copy").textContent=c.copy;$("monitoring-copy").textContent=c.monitor;
 $("interest-options").replaceChildren();
 [["yes","Sim, gostaria de conhecer."],["maybe","Talvez, quero saber mais."],["no","Não tenho interesse no momento."]].forEach(([v,l])=>{const b=document.createElement("button");b.type="button";b.className="answer"+(state.interest===v?" selected":"");b.textContent=l;b.addEventListener("click",()=>{state.interest=v;renderInterest();saveResponses(classify(state.answers))});$("interest-options").append(b)});
 show("result");$("save-status").textContent="Escolha uma opção ou pule a pergunta para concluir.";
}
function relevantMonitoring(a){
 const items=[];
 if(a.stuffy_frequency!=="never")items.push("CO₂, temperatura e umidade");
 if(a.moisture_signs!=="no"&&a.moisture_signs!=="unknown")items.push("umidade e temperatura");
 if(a.persistent_odors!=="no")items.push("compostos orgânicos voláteis (TVOC)");
 if(a.dust_accumulation!=="no"&&a.dust_accumulation!=="unknown")items.push("partículas em suspensão");
 return items.length?items.join("; ")+".":"O MIQAI acompanha parâmetros como temperatura, umidade, CO₂ e partículas em suspensão.";
}
async function saveResponses(category){
 if(state.submitted)return;
 const payload={questionnaire_version:"v1",...state.answers,result_category:category,commercial_interest:state.interest};
 $("save-status").textContent="Registrando sua avaliação…";
 try{
  const response=await fetch(`${SUPABASE_URL}/rest/v1/assessment_responses`,{method:"POST",headers:{"Content-Type":"application/json","apikey":SUPABASE_PUBLISHABLE_KEY,"Authorization":`Bearer ${SUPABASE_PUBLISHABLE_KEY}`,"Prefer":"return=minimal"},body:JSON.stringify(payload)});
  if(!response.ok)throw new Error(`HTTP ${response.status}`);
  state.submitted=true;
  document.querySelectorAll("#interest-options .answer").forEach(b=>b.disabled=true);
  $("skip-interest").disabled=true;
  $("save-status").textContent="Avaliação registrada. Obrigado por participar.";
 }catch(error){console.error("Falha ao registrar avaliação:",error);$("save-status").textContent="Não foi possível registrar as respostas agora. Seu resultado continua disponível.";}
}
function renderInterest(){
 document.querySelectorAll("#interest-options .answer").forEach((b,i)=>{const value=["yes","maybe","no"][i];b.classList.toggle("selected",state.interest===value)});
}
$("start").addEventListener("click",()=>{show("quiz");renderQuestion()});
$("back").addEventListener("click",()=>{if(state.index>0){state.index--;renderQuestion()}});
$("next").addEventListener("click",()=>{if(!state.answers[questions[state.index].key])return;if(state.index<questions.length-1){state.index++;renderQuestion()}else renderResult()});
$("skip-interest").addEventListener("click",()=>saveResponses(classify(state.answers)));
$("restart").addEventListener("click",()=>{state.index=0;state.answers={};state.interest=null;state.submitted=false;show("intro")});
