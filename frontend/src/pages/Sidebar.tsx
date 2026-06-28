import { Link } from "react-router-dom";
import { useAuth } from "@/App";
export default function Sidebar() {

  const {user} =  useAuth()
  const role = user?.role

  return (
    <aside className="w-46 border-r p-4">

      <div className="p-3 text-2xl font-bold text-center m-1">Dashboard</div>

      <Link to="/">
        <div className="mb-4 border rounded-lg p-2 text-center">
          Overview
        </div>
      </Link>

    
      <Link to="/domains">
        <div className="mb-4 border rounded-lg p-2 text-center">
          Domains
        </div>
      </Link>

      <Link to="/new-vps">
        <div className="mb-4 border rounded-lg p-2 text-center">
          New VPS
        </div>
      </Link>

      <Link to="/my-vps">
        <div className="mb-4 border rounded-lg p-2 text-center">
          Your VPS
        </div>
      </Link>



      {role === "ADMIN" && (
        <div>
          <Link to="/admin/stats">
            <div className="mb-4 border rounded-lg p-2 text-center">
              Stats
            </div>
          </Link>

          

          <Link to="/admin/users">
            <div className="mb-4 border rounded-lg p-2 text-center">
              Users
            </div>
          </Link>
        </div>
      )}

      <Link to="/account">
        <div className="mb-4 border rounded-lg p-2 text-center">
          Account
        </div>
      </Link>

    </aside>
  );
}