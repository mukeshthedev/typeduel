import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export default function Dashboard() {
  const { user, token, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [rooms, setRooms] = useState([]);
  const [newRoomName, setNewRoomName] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchRooms();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchRooms = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/rooms', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setRooms(data);
    } catch (err) {
      console.error(err);
    }
  };

  const createRoom = async (e) => {
    e.preventDefault();
    if (!newRoomName.trim()) return;
    try {
      const res = await fetch('http://localhost:5000/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: newRoomName })
      });
      if (res.ok) {
        setNewRoomName('');
        fetchRooms();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const deleteRoom = async (e, roomId) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const res = await fetch(`http://localhost:5000/api/rooms/${roomId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        fetchRooms();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-mt-bg text-mt-sub p-8 max-w-5xl mx-auto flex flex-col gap-12">
      <header className="flex justify-between items-center text-mt-text">
        <h1 className="text-3xl font-bold tracking-tight">TYPEDUEL</h1>
        <div className="flex gap-4 items-center">
          <button onClick={toggleTheme} className="text-mt-sub hover:text-mt-text transition-colors capitalize">
            [{theme === 'dark' ? 'sun' : 'moon'}]
          </button>
          <span className="text-sm">{user?.name}</span>
          <button onClick={handleLogout} className="text-mt-sub hover:text-mt-primary transition-colors">logout</button>
        </div>
      </header>

      <div className="flex flex-col gap-4">
        <h2 className="text-xl text-mt-text">create room</h2>
        <form onSubmit={createRoom} className="flex gap-4">
          <input
            value={newRoomName}
            onChange={e => setNewRoomName(e.target.value)}
            placeholder="room name..."
            className="flex-1 bg-transparent border-b-2 border-mt-sub focus:border-mt-primary text-mt-text py-2 transition-colors duration-200"
          />
          <button type="submit" className="bg-mt-sub hover:bg-mt-primary text-mt-bg font-bold px-6 rounded-sm transition-colors">
            create
          </button>
        </form>
      </div>

      <div className="flex flex-col gap-4">
        <h2 className="text-xl text-mt-text border-b border-mt-sub/30 pb-2">active rooms</h2>
        {rooms.length === 0 ? (
          <p className="text-mt-sub py-8 text-center bg-mt-bg border border-dashed border-mt-sub/20 rounded">no active races. start one!</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {rooms.map(room => (
              <Link key={room._id} to={`/room/${room._id}`} className="relative group p-6 border border-mt-sub/30 rounded-md hover:border-mt-primary hover:bg-mt-text/5 transition-all block">
                <div className="flex justify-between items-start">
                   <div>
                     <h3 className="text-lg text-mt-text group-hover:text-mt-primary transition-colors font-bold mb-1">{room.name}</h3>
                     <p className="text-sm opacity-80">host: {room.createdBy?.name || 'unknown'}</p>
                   </div>
                   {room.createdBy?._id === user?._id && (
                     <button onClick={(e) => deleteRoom(e, room._id)} className="text-mt-sub opacity-0 group-hover:opacity-100 transition-opacity hover:text-mt-error font-bold px-2 py-1">
                       [x]
                     </button>
                   )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
