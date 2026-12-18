import { customAlphabet } from "nanoid";

const alphabet = "0123456789abcdefghijklmnopqrstuvwxyz";
export const newId = customAlphabet(alphabet, 14);
/** 사람이 읽기 쉬운 코드 (헷갈리는 0/O/1/I/l 제외) */
export const newCode = customAlphabet("23456789ABCDEFGHJKLMNPQRSTUVWXYZ", 6);
export const newPrefix = customAlphabet("abcdefghjkmnpqrstuvwxyz", 4);
export const newToken = customAlphabet(alphabet + "ABCDEFGHIJKLMNOPQRSTUVWXYZ", 24);
