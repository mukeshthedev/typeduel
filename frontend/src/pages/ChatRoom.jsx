import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useTheme } from '../context/ThemeContext';

export default function ChatRoom() {
  const { roomId } = useParams();
  const { user, token } = useAuth();
  const socket = useSocket();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  
  // Game State
  const [gameState, setGameState] = useState(null); 
  const [countdown, setCountdown] = useState(null);
  const [typedChars, setTypedChars] = useState('');
  const [startTime, setStartTime] = useState(null);
  
  // Advanced Stats
  const [totalKeystrokes, setTotalKeystrokes] = useState(0);
  
  // Chat State
  const [messages, setMessages] = useState([]);
  const [newMsg, setNewMsg] = useState('');
  const [typingUser, setTypingUser] = useState(null);
  const scrollRef = useRef(null);
  let typingTimeout = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    fetchMessages();
    if (socket) {
      socket.emit('join_room', roomId);
      socket.on('game_state', setGameState);
      socket.on('countdown', setCountdown);
      socket.on('game_start', () => {
        setCountdown(null);
        setTypedChars('');
        setTotalKeystrokes(0);
        setStartTime(Date.now());
        setTimeout(() => inputRef.current?.focus(), 100);
      });
      socket.on('new_message', (msg) => setMessages(prev => [...prev, msg]));
      socket.on('user_typing', (userName) => {
        setTypingUser(userName);
        if (typingTimeout.current) clearTimeout(typingTimeout.current);
        typingTimeout.current = setTimeout(() => setTypingUser(null), 2000);
      });
    }
    return () => {
      if (socket) {
        socket.emit('leave_room', roomId);
        socket.off('game_state'); socket.off('countdown'); socket.off('game_start');
        socket.off('new_message'); socket.off('user_typing');
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId, socket]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingUser]);

  const fetchMessages = async () => {
    try {
      const res = await fetch(`http://localhost:5000/api/rooms/${roomId}/messages`, {
         headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setMessages(data);
    } catch (err) {}
  };

  const handleSendChat = (e) => {
    e.preventDefault();
    if (!newMsg.trim() || !socket) return;
    socket.emit('send_message', { roomId, senderId: user._id, text: newMsg });
    setNewMsg('');
  };

  const handleTypingChat = (e) => {
    setNewMsg(e.target.value);
    if (socket) socket.emit('typing', { roomId, userName: user.name });
  };

  const handleKeyDown = (e) => {
    // Track pure keystrokes for accuracy (ignore system keys like Shift, Ctrl)
    if (e.key.length === 1 || e.key === 'Backspace') {
      setTotalKeystrokes(prev => prev + 1);
    }
  };

  const handleTypingGame = (e) => {
    if (!gameState || gameState.status !== 'playing') return;
    const val = e.target.value;
    const targetText = gameState.text;
    
    let correctChars = 0;
    for (let i = 0; i < val.length; i++) {
        if (val[i] === targetText[i]) correctChars++;
    }

    if (val === targetText) {
        setTypedChars(val);
        socket.emit('update_progress', { roomId, progress: 100, wpm: calculateWPM(correctChars) });
        return;
    }

    if (val.length <= targetText.length) {
      setTypedChars(val);
      socket.emit('update_progress', { roomId, progress: (val.length / targetText.length) * 100, wpm: calculateWPM(correctChars) });
    }
  };

  const calculateWPM = (correctChars) => {
    if (!startTime) return 0;
    const elapsedMinutes = (Date.now() - startTime) / 60000;
    return elapsedMinutes > 0 ? Math.round((correctChars / 5) / elapsedMinutes) : 0;
  };

  const renderMonkeyTypeText = () => {
    if (!gameState) return null;
    const target = gameState.text;
    const words = target.split(' ');
    let globalCharIndex = 0;
    
    return words.map((word, wordIdx) => {
      const wordSpan = (
        <div key={wordIdx} className="inline-block mr-[0.5em] mb-2 leading-relaxed">
          {word.split('').map((char, charIdx) => {
            const index = globalCharIndex++;
            let statusClass = "text-mt-sub"; 
            if (index < typedChars.length) {
              statusClass = typedChars[index] === char ? "text-mt-text" : "text-mt-error";
            }
            return (
              <span key={index} className={`transition-colors duration-75 relative ${statusClass}`}>
                {char}
                {index === typedChars.length && gameState.status === 'playing' && (
                  <span className="absolute left-0 w-[2px] h-[1.2em] bg-mt-primary animate-pulse" style={{top: '-0.1em'}} />
                )}
              </span>
            );
          })}
        </div>
      );
      
      const spaceIndex = globalCharIndex++;
      let spaceStatusClass = "";
      if (spaceIndex < typedChars.length) {
         spaceStatusClass = typedChars[spaceIndex] !== ' ' ? "bg-mt-error-extra" : "";
      }
      
      return (
        <span key={`word-${wordIdx}`}>
          {wordSpan}
          <span className={`inline-block w-[0.5em] relative ${spaceStatusClass}`}>
             {spaceIndex === typedChars.length && gameState.status === 'playing' && (
                  <span className="absolute left-0 w-[2px] h-[1.2em] bg-mt-primary animate-pulse" style={{top: '-0.1em'}} />
              )}
          </span>
        </span>
      );
    });
  };

  const playersList = gameState ? Object.values(gameState.players) : [];
  const myPlayer = gameState?.players[user._id];

  // Stat Calcs
  const correctCharsFinal = myPlayer?.progress === 100 ? gameState.text.length : typedChars.length; 
  const accuracy = totalKeystrokes > 0 ? Math.round((correctCharsFinal / totalKeystrokes) * 100) : 100;
  const isMultiplayer = playersList.length > 1;

  return (
    <div className="flex flex-col min-h-screen bg-mt-bg text-mt-sub p-8 max-w-5xl mx-auto cursor-default transition-colors duration-500 ease-in-out" onClick={() => inputRef.current?.focus()}>
      
      <header className="flex justify-between items-center mb-12">
        <div className="flex gap-4 items-center">
          <button onClick={() => navigate('/')} className="text-mt-sub hover:text-mt-text transition-colors">
            &larr; back
          </button>
        </div>
        <div className="flex gap-4 items-center text-sm">
          <button onClick={toggleTheme} className="text-mt-sub hover:text-mt-text transition-colors capitalize">
            [{theme === 'dark' ? 'sun' : 'moon'}]
          </button>
          <span className="text-mt-text">{user?.name}</span>
        </div>
      </header>

      {/* Multiplayer Progress Info */}
      <div className="w-full mb-8 flex flex-col gap-2">
        {playersList.map((p) => (
          <div key={p.id} className="relative h-6 flex items-center">
            <div className="absolute top-1/2 left-0 right-0 h-[2px] bg-mt-sub/20 transform -translate-y-1/2 rounded-full" />
            <div 
              className={`absolute top-0 bottom-0 flex flex-col justify-center transition-all duration-100 ease-linear ${p.id === user._id ? 'text-mt-primary' : 'text-mt-sub/80'}`}
              style={{ left: `calc(${p.progress}% - ${p.progress === 100 ? '20px' : '0px'})` }}
            >
              <span className="text-xs bg-mt-bg px-1 font-bold whitespace-nowrap">
                {p.name} {p.finished && `[${p.wpm} WPM]`}
                {gameState?.winnerId === p.id && " 👑"}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Core Typing Engine */}
      <div className="flex-1 relative flex flex-col justify-center py-10 min-h-[300px]">
        
        {countdown !== null && (
          <div className="absolute inset-0 z-10 flex items-center justify-center text-mt-primary text-9xl font-bold opacity-80 pointer-events-none">
            {countdown}
          </div>
        )}

        {gameState?.status === 'finished' && (
           <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-mt-bg/90 backdrop-blur-sm animate-in fade-in duration-500">
             {isMultiplayer ? (
               <>
                 <h2 className="text-4xl font-bold text-mt-primary mb-2">Race Finished!</h2>
                 <p className="text-2xl text-mt-text font-bold mb-8">Winner: {gameState.players[gameState.winnerId]?.name} 👑</p>
                 <div className="grid grid-cols-2 gap-8 text-center bg-mt-sub/10 p-6 rounded-lg">
                    <div>
                      <p className="text-sm text-mt-sub">your wpm</p>
                      <p className="text-3xl text-mt-primary font-bold">{myPlayer?.wpm}</p>
                    </div>
                    <div>
                      <p className="text-sm text-mt-sub">your accuracy</p>
                      <p className="text-3xl text-mt-text font-bold">{accuracy}%</p>
                    </div>
                 </div>
               </>
             ) : (
               <>
                 <h2 className="text-2xl text-mt-sub mb-8 tracking-widest uppercase">Test Complete</h2>
                 <div className="grid grid-cols-3 gap-12 text-center">
                    <div>
                      <p className="text-sm text-mt-sub">wpm</p>
                      <p className="text-6xl text-mt-primary font-black">{myPlayer?.wpm}</p>
                    </div>
                    <div>
                      <p className="text-sm text-mt-sub">accuracy</p>
                      <p className="text-6xl text-mt-text font-black">{accuracy}%</p>
                    </div>
                    <div>
                       <p className="text-sm text-mt-sub">keystrokes</p>
                       <p className="text-2xl text-mt-text font-bold mt-4">{correctCharsFinal} / {totalKeystrokes}</p>
                    </div>
                 </div>
               </>
             )}
           </div>
        )}

        <div className={`text-[1.35rem] leading-[1.8] text-mt-sub w-full select-none ${gameState?.status === 'finished' ? 'opacity-0' : 'opacity-100'} transition-opacity`} style={{ wordBreak: 'break-word', fontFamily: 'var(--font-typewriter)' }}>
          {renderMonkeyTypeText()}
        </div>

        <textarea 
          ref={inputRef}
          className="absolute z-[-1] opacity-0"
          value={typedChars}
          onChange={handleTypingGame}
          onKeyDown={handleKeyDown}
          disabled={gameState?.status !== 'playing'}
          autoCapitalize="off" autoComplete="off" autoCorrect="off" spellCheck="false"
        />

        {/* Game Status Overlay */}
        <div className="mt-12 flex justify-center text-mt-text text-xl z-30">
          {gameState?.status === 'waiting' && myPlayer && (
            <button onClick={() => socket.emit('toggle_ready', roomId)} className="text-mt-sub hover:text-mt-text transition-colors">
              {myPlayer.ready ? '> waiting for others...' : '> press tab to ready up <'}
            </button>
          )}
          {gameState?.status === 'finished' && (
            <button onClick={() => socket.emit('restart_game', roomId)} className="text-mt-primary hover:text-mt-text transition-colors mt-8">
              &gt; {isMultiplayer ? 'next race' : 'next text'} &lt;
            </button>
          )}
        </div>
      </div>

      {/* Chat Box Element (unchanged) */}
      <div className="w-full max-w-2xl mx-auto mt-auto border border-mt-sub/20 rounded-md p-4 bg-mt-bg/50 backdrop-blur-sm flex flex-col gap-4 transition-colors duration-500">
        <div className="h-32 overflow-y-auto pr-2 flex flex-col gap-1 text-sm">
          {messages.map((msg, idx) => (
             <div key={idx}>
               <span className="text-mt-sub font-bold">{msg.senderId?.name}: </span>
               <span className="text-mt-text">{msg.text}</span>
             </div>
          ))}
          {typingUser && <div className="text-mt-sub/50">{typingUser} is typing...</div>}
          <div ref={scrollRef} />
        </div>
        
        <form onSubmit={handleSendChat} className="flex">
           <span className="text-mt-primary mr-2">&gt;</span>
           <input 
             className="bg-transparent border-none w-full text-mt-text text-sm focus:outline-none"
             placeholder="chat here..."
             value={newMsg}
             onChange={handleTypingChat}
           />
        </form>
      </div>
    </div>
  );
}
