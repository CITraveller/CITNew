import { API_BASE_URL } from "../app/config";

export function uploadUrl(filename) {
  if (!filename) return "";
  if (/^https?:\/\//i.test(filename)) return filename;
  if (filename.startsWith("/uploads/")) return `${API_BASE_URL}${filename}`;
  return `${API_BASE_URL}/uploads/${filename}`;
}
