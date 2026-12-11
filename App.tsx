import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import { isConfigured } from "./lib/supabase";
import Layout from "./components/Layout";
import { Spinner } from "./components/Ui";
import Landing from "./pages/Landing";
import AuthPage from "./pages/AuthPage";
import Dashboard from "./pages/Dashboard";
import Discover from "./pages/Discover";
import ProfilePage from "./pages/ProfilePage";
import Requests from "./pages/Requests";

function Protected() {
  const { session, loading } = useAuth();
  if (loading) return <div className="p-8"><Spinner /></div>;
  return session ? <Layout /> : <Navigate to="/login" replace />;
}
export default function App() {
  return (<>
    {!isConfigured && <div role="alert" className="bg-amber-100 p-2 text-center text-sm text-amber-900">
      Supabase is not configured. Copy .env.example to .env and add your keys (see README). No data will be saved until then.</div>}
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<AuthPage />} />
      <Route path="/app" element={<Protected />}>
        <Route index element={<Dashboard />} />
        <Route path="discover" element={<Discover />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="requests" element={<Requests />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes></>);
}
