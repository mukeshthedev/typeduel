const Message = require('../models/Message');

const onlineUsers = new Map();
const games = new Map();

const PARAGRAPHS = [
  "the quick brown fox jumps over a lazy dog djs flock by when mtv ax quiz prog junk mtv quiz graced by fox whelps bawds jog flick quartz vex nymphs",
  "in computer science functional programming is a programming paradigm where programs are constructed by applying and composing functions it is a declarative programming paradigm",
  "to be or not to be that is the question whether tis nobler in the mind to suffer the slings and arrows of outrageous fortune or to take arms against a sea of troubles",
  "the vast expanse of the cosmos is filled with mysteries yet untold black holes supernovas and nebulas dance in the dark vacuum painting a picture of eternal creation",
  "when writing clean code the goal is to make it as simple as possible for the next developer to understand your logic without requiring excessive documentation",
  "a journey of a thousand miles begins with a single step no matter how insurmountable the mountain appears persistent forwarding moving progress guarantees you will inevitably reach the summit"
];

const getRandomQuote = () => PARAGRAPHS[Math.floor(Math.random() * PARAGRAPHS.length)];

module.exports = (io) => {
  io.on('connection', (socket) => {
    socket.on('user_connected', (user) => {
      onlineUsers.set(socket.id, user);
      io.emit('online_users', Array.from(onlineUsers.values()));
    });

    socket.on('join_room', (roomId) => {
      socket.join(roomId);
      const user = onlineUsers.get(socket.id);

      if (!games.has(roomId)) {
        games.set(roomId, {
          status: 'waiting',
          text: getRandomQuote(),
          players: {},
          winnerId: null
        });
      }

      const game = games.get(roomId);
      if (user) {
        game.players[user._id] = {
          id: user._id,
          name: user.name,
          ready: false,
          progress: 0,
          wpm: 0,
          finished: false
        };
      }
      io.to(roomId).emit('game_state', game);
    });

    socket.on('toggle_ready', (roomId) => {
      const user = onlineUsers.get(socket.id);
      const game = games.get(roomId);
      if (!user || !game) return;

      game.players[user._id].ready = !game.players[user._id].ready;
      io.to(roomId).emit('game_state', game);

      const playerList = Object.values(game.players);
      const allReady = playerList.length > 0 && playerList.every(p => p.ready);

      if (allReady && game.status === 'waiting') {
        game.status = 'starting';
        io.to(roomId).emit('game_state', game);

        let count = 3;
        const interval = setInterval(() => {
          if (count > 0) {
            io.to(roomId).emit('countdown', count);
            count--;
          } else {
            clearInterval(interval);
            game.status = 'playing';
            game.winnerId = null;
            io.to(roomId).emit('game_start');
            io.to(roomId).emit('game_state', game);
          }
        }, 1000);
      }
    });

    socket.on('update_progress', ({ roomId, progress, wpm }) => {
      const user = onlineUsers.get(socket.id);
      const game = games.get(roomId);
      if (!user || !game || game.status !== 'playing') return;

      const player = game.players[user._id];
      if (player) {
        player.progress = progress;
        player.wpm = wpm;

        if (progress >= 100) {
          player.finished = true;

          const playerList = Object.values(game.players);
          if (playerList.length > 1) {
            // MULTIPLAYER SUDDEN DEATH
            game.status = 'finished';
            game.winnerId = user._id; // First person rules
            io.to(roomId).emit('game_state', game);
          } else {
            // SINGLE PLAYER
            game.status = 'finished';
            io.to(roomId).emit('game_state', game);
          }
        } else {
          io.to(roomId).emit('game_state', game);
        }
      }
    });

    socket.on('restart_game', (roomId) => {
      const game = games.get(roomId);
      if (game) {
        game.status = 'waiting';
        game.text = getRandomQuote();
        game.winnerId = null;
        Object.values(game.players).forEach(p => {
          p.ready = false;
          p.progress = 0;
          p.wpm = 0;
          p.finished = false;
        });
        io.to(roomId).emit('game_state', game);
      }
    });

    socket.on('send_message', async (data) => {
      try {
        const msg = new Message({
          roomId: data.roomId,
          senderId: data.senderId,
          text: data.text
        });
        await msg.save();
        const populatedMsg = await msg.populate('senderId', 'name');
        io.to(data.roomId).emit('new_message', populatedMsg);
      } catch (err) { }
    });

    socket.on('typing', ({ roomId, userName }) => {
      socket.to(roomId).emit('user_typing', userName);
    });

    socket.on('leave_room', (roomId) => {
      socket.leave(roomId);
      handlePlayerLeave(roomId, socket.id);
    });

    socket.on('disconnect', () => {
      const user = onlineUsers.get(socket.id);
      if (user) {
        for (const [roomId, game] of games.entries()) {
          if (game.players[user._id]) handlePlayerLeave(roomId, socket.id);
        }
      }
      onlineUsers.delete(socket.id);
    });

    function handlePlayerLeave(roomId, socketId) {
      const user = onlineUsers.get(socketId);
      const game = games.get(roomId);
      if (user && game && game.players[user._id]) {
        delete game.players[user._id];
        if (Object.keys(game.players).length === 0) {
          games.delete(roomId);
        }
        io.to(roomId).emit('game_state', game);
      }
    }
  });
};
