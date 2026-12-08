import { redirect } from "next/navigation";

// The map now lives on the home page; keep old links working.
export default function Mapa() {
  redirect("/#mapa");
}
