import {deserialize,serialize} from "./game.js";
export const SAVE_CODE_PREFIX="POKETREE6:";
export const LEGACY_SAVE_CODE_PREFIX="POKETREE4:";
export const PREVIOUS_SAVE_CODE_PREFIX="POKETREE5:";
export const MAX_SAVE_BYTES=1048576;
export const MAX_CODE_CHARS=1500000;
export function encodeSaveCode(json){
 if(typeof json!=="string")throw new TypeError("Save JSON required");
 const bytes=new TextEncoder().encode(json);
 if(bytes.length>MAX_SAVE_BYTES)throw new Error("세이브 데이터가 너무 큽니다.");
 let binary="";
 for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
 return SAVE_CODE_PREFIX+btoa(binary);
}
export function decodeSaveCode(input){
 if(typeof input!=="string"||input.length>MAX_CODE_CHARS)throw new Error("세이브 코드가 너무 큽니다.");
 const code=input.trim().replace(/\s+/g,"");
 const prefix=[SAVE_CODE_PREFIX,PREVIOUS_SAVE_CODE_PREFIX,LEGACY_SAVE_CODE_PREFIX].find(p=>code.startsWith(p));
 if(!prefix)throw new Error("PokeTree 세이브 코드가 아닙니다.");
 const base64=code.slice(prefix.length);
 if(!base64||base64.length%4!==0||!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(base64))
  throw new Error("Base64 코드가 손상되었습니다.");
 let binary;
 try{binary=atob(base64);}catch{throw new Error("Base64 코드를 읽을 수 없습니다.");}
 if(binary.length>MAX_SAVE_BYTES)throw new Error("세이브 데이터가 너무 큽니다.");
 try{return new TextDecoder("utf-8",{fatal:true}).decode(Uint8Array.from(binary,c=>c.charCodeAt(0)));}
 catch{throw new Error("세이브 데이터가 올바른 UTF-8 형식이 아닙니다.");}
}
export function parseSaveCode(code){
 const state=deserialize(decodeSaveCode(code));
 return {state,json:serialize(state)};
}
export function validateLocalSave(json){
 if(typeof json!=="string"||new TextEncoder().encode(json).length>MAX_SAVE_BYTES)throw new Error("로컬 세이브 크기가 올바르지 않습니다.");
 return deserialize(json);
}
