// import { useEffect, useState } from "react";
// import { supabase } from "./supabase";

// export default function App() {
//   const [status, setStatus] = useState("Checking the connection...");

//   useEffect(() => {
//     supabase.auth
//       .signInWithPassword({ email: "connection-test@example.com", password: "not-a-real-password" })
//       .then(({ error }) => {
//         if (error?.message === "Invalid login credentials") setStatus("Connected to Supabase");
//         else setStatus("Problem: " + (error?.message ?? "unexpected result"));
//       });
//   }, []);

//   return <h1 style={{ fontFamily: "sans-serif", padding: 24 }}>{status}</h1>;
// }

import { useState } from "react";
import AdminSysLog from "./AdminSysLog";
import AdminSys from "./AdminSys";

export default function App() {
  const [email, setEmail] = useState<string | null>(null);

  if (!email) return <AdminSysLog onLogin={setEmail} />;
  return <AdminSys email={email} onLogout={() => setEmail(null)} />;
}