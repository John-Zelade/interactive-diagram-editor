import type { UserCredentials } from "@/types/auth.type";
import fetchAPI from "./index";

//api for login
export const authLogin = ({ username, password }: UserCredentials) => {
  return fetchAPI.post("auth/login/", { username, password });
};
