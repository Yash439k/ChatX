const encryptTab=document.getElementById("encryptTab");
const decryptTab=document.getElementById("decryptTab");
const encryptSection=document.getElementById("encryptSection");
const decryptSection=document.getElementById("decryptSection");

encryptTab.addEventListener("click",()=>{
  encryptTab.classList.add("active");
  decryptTab.classList.remove("active");
  encryptSection.classList.add("active");
  decryptSection.classList.remove("active");
});

decryptTab.addEventListener("click",()=>{
  decryptTab.classList.add("active");
  encryptTab.classList.remove("active");
  decryptSection.classList.add("active");
  encryptSection.classList.remove("active");
});

const messageInput=document.getElementById("messageInput");
const charCount=document.getElementById("charCount");

messageInput.addEventListener("input",()=>{
  charCount.textContent=`${messageInput.value.length} / 2000`;
});

function bufferToBase64(buffer){
  const bytes=new Uint8Array(buffer);
  let binary="";
  bytes.forEach(byte=>binary+=String.fromCharCode(byte));
  return btoa(binary);
}

function base64ToBuffer(base64){
  const binary=atob(base64);
  const bytes=new Uint8Array(binary.length);
  for(let i=0;i<binary.length;i++){
    bytes[i]=binary.charCodeAt(i);
  }
  return bytes;
}

async function getKey(password,salt){
  const passwordKey=await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveKey"]
  );

  return crypto.subtle.deriveKey(
    {
      name:"PBKDF2",
      salt:salt,
      iterations:100000,
      hash:"SHA-256"
    },
    passwordKey,
    {
      name:"AES-GCM",
      length:256
    },
    false,
    ["encrypt","decrypt"]
  );
}

document.getElementById("encryptBtn").addEventListener("click",async()=>{
  const message=messageInput.value;
  const password=document.getElementById("encryptPassword").value;

  if(!message.trim()) return showToast("Please enter a message.");
  if(!password.trim()) return showToast("Please enter a password.");

  try{
    const salt=crypto.getRandomValues(new Uint8Array(16));
    const iv=crypto.getRandomValues(new Uint8Array(12));
    const key=await getKey(password,salt);

    const encrypted=await crypto.subtle.encrypt(
      {name:"AES-GCM",iv:iv},
      key,
      new TextEncoder().encode(message)
    );

    const finalMessage=
      bufferToBase64(salt)+"."+
      bufferToBase64(iv)+"."+
      bufferToBase64(encrypted);

    document.getElementById("encryptedOutput").value=finalMessage;
    showToast("Message encrypted successfully 🔐");
  }catch(error){
    showToast("Encryption failed.");
  }
});

document.getElementById("decryptBtn").addEventListener("click",async()=>{
  const encryptedMessage=document.getElementById("encryptedInput").value.trim();
  const password=document.getElementById("decryptPassword").value;

  if(!encryptedMessage) return showToast("Please paste encrypted message.");
  if(!password.trim()) return showToast("Please enter password.");

  try{
    const parts=encryptedMessage.split(".");
    if(parts.length!==3) throw new Error("Invalid message");

    const salt=base64ToBuffer(parts[0]);
    const iv=base64ToBuffer(parts[1]);
    const encryptedData=base64ToBuffer(parts[2]);

    const key=await getKey(password,salt);

    const decrypted=await crypto.subtle.decrypt(
      {name:"AES-GCM",iv:iv},
      key,
      encryptedData
    );

    document.getElementById("decryptedOutput").value=
      new TextDecoder().decode(decrypted);

    showToast("Message decrypted successfully 🔓");
  }catch(error){
    document.getElementById("decryptedOutput").value="";
    showToast("❌ Wrong password or invalid message.");
  }
});

async function copyText(id){
  const text=document.getElementById(id).value;

  if(!text) return showToast("Nothing to copy.");

  try{
    await navigator.clipboard.writeText(text);
    showToast("Copied 📋");
  }catch(error){
    showToast("Copy failed.");
  }
}

document.getElementById("copyEncryptBtn").addEventListener("click",()=>{
  copyText("encryptedOutput");
});

document.getElementById("copyDecryptBtn").addEventListener("click",()=>{
  copyText("decryptedOutput");
});

document.getElementById("whatsappBtn").addEventListener("click",()=>{
  const message=document.getElementById("encryptedOutput").value;

  if(!message) return showToast("First encrypt a message.");

  const url="https://wa.me/?text="+encodeURIComponent(message);
  window.open(url,"_blank");
});

function togglePassword(id,button){
  const input=document.getElementById(id);

  if(input.type==="password"){
    input.type="text";
    button.textContent="🙈";
  }else{
    input.type="password";
    button.textContent="👁";
  }
}

function showToast(message){
  const toast=document.getElementById("toast");
  toast.textContent=message;
  toast.classList.add("show");

  clearTimeout(window.toastTimer);

  window.toastTimer=setTimeout(()=>{
    toast.classList.remove("show");
  },2500);
}
