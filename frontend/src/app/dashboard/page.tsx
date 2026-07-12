"use client";
import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '../../store/auth';
import { io, Socket } from 'socket.io-client';

interface PokemonSprite {
  id: number;
  url: string;
  name: string;
}

export default function DashboardPage() {
  const router = useRouter();
  const { user, token, logout } = useAuthStore();
  const [sprites, setSprites] = useState<PokemonSprite[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [isRequesting, setIsRequesting] = useState(false);
  
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!token) return;

    const socket = io(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000', {
      auth: { token },
      extraHeaders: {
        Authorization: `Bearer ${token}`
      }
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setIsConnected(true);
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    socket.on('sprite-served', (sprite: PokemonSprite) => {
      setSprites((prev) => [...prev, sprite]);
      setIsRequesting(false);
    });

    socket.on('sprite-deleted', (result: { deleted: boolean; id: number }) => {
      if (result.deleted) {
        setSprites((prev) => prev.filter(s => s.id !== result.id));
      }
    });

    socket.on('error', (error: any) => {
      console.error('Socket error:', error);
      setIsRequesting(false);
    });

    return () => {
      socket.disconnect();
    };
  }, [token]);

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  const handleRequestSprite = () => {
    if (socketRef.current && isConnected) {
      setIsRequesting(true);
      socketRef.current.emit('request-sprite');
    }
  };

  const handleDeleteSprite = (id: number) => {
    if (socketRef.current && isConnected) {
      socketRef.current.emit('delete-sprite', { id });
    }
  };

  const handleDeleteAll = () => {
    setSprites([]);
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-center mb-8 border-b border-gray-700 pb-4 gap-4">
          <h1 className="text-3xl font-bold text-indigo-400">Pokemon Real-Time Dashboard</h1>
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'} animate-pulse`}></div>
              <span className="text-sm text-gray-400 hidden sm:inline">{isConnected ? 'Connected' : 'Disconnected'}</span>
            </div>
            <span>Welcome, <span className="font-semibold text-indigo-300 capitalize">{user?.username || 'Trainer'}</span></span>
            <button 
              onClick={handleLogout}
              className="bg-red-500 hover:bg-red-600 px-4 py-2 rounded font-semibold transition"
            >
              Logout
            </button>
          </div>
        </div>

        <div className="flex justify-between items-center mb-8">
          <button
            onClick={handleRequestSprite}
            disabled={!isConnected || isRequesting}
            className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold py-3 px-6 rounded-full shadow-lg transition-transform transform active:scale-95 flex items-center gap-2"
          >
            {isRequesting ? 'Catching...' : 'Request Random Pokemon'}
          </button>
          
          {sprites.length > 0 && (
            <button
              onClick={handleDeleteAll}
              className="bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded transition shadow text-sm"
            >
              Delete All
            </button>
          )}
        </div>

        {sprites.length === 0 ? (
          <div className="text-center py-20 text-gray-500 bg-gray-800 rounded-xl border border-dashed border-gray-700">
            <p className="text-xl">No Pokemon caught yet!</p>
            <p className="mt-2">Click the button above to request a random sprite.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-6">
            {sprites.map((sprite) => (
              <div 
                key={sprite.id} 
                className="bg-gray-800 rounded-xl p-4 flex flex-col items-center justify-center shadow-lg border border-gray-700 relative group animate-in fade-in zoom-in duration-300"
              >
                <button
                  onClick={() => handleDeleteSprite(sprite.id)}
                  className="absolute top-2 right-2 bg-red-500 hover:bg-red-600 w-6 h-6 rounded-full flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                  title="Release Pokemon"
                >
                  ✕
                </button>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img 
                  src={sprite.url} 
                  alt={sprite.name} 
                  className="w-24 h-24 object-contain group-hover:scale-110 transition-transform"
                  style={{ imageRendering: 'pixelated' }}
                />
                <h3 className="mt-3 capitalize font-semibold text-gray-200">{sprite.name}</h3>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
