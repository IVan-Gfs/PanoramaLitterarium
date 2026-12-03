import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export const ProtectedRoute = () => {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    // "from" permite o login devolver a pessoa para a página que ela tentou acessar
    return <Navigate to="/user/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
};
