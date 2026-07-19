import Cookies from "js-cookie";

export const auth = {
  getAccessToken: () => Cookies.get("access_token"),
  setAccessToken: (token: string) => Cookies.set("access_token", token),
  removeAccessToken: () => Cookies.remove("access_token"),
  getRefreshToken: () => Cookies.get("refresh_token"),
  setRefreshToken: (token: string) => Cookies.set("refresh_token", token),
  removeRefreshToken: () => Cookies.remove("refresh_token"),
};

export const saveTokens = (accessToken: string, refreshToken: string) => {
  // Save access token (short-lived)
  Cookies.set("access_token", accessToken, { secure: true, sameSite: "lax" });

  // Save refresh token (long-lived)
  Cookies.set("refresh_token", refreshToken, { secure: true, sameSite: "lax" });
};
