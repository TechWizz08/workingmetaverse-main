const express = require('express')
const app = express()
//socket.io setup
const http =require('http')
const server = http.createServer(app);
const { v4: uuidv4 } = require('uuid')
const { Server } = require('socket.io');
const io = new Server(server);

const port = 3001


app.use(express.static('public'))

app.get('/', (req, res) => {
  res.sendFile(__dirname + '/index.html')
})

const players = {
}

io.on('connection', (socket) => {
  console.log('a user connected');
  players[socket.id] =
   { x: 1200 + Math.random() * 100,
     y: 700 + Math.random() * 100 };

  io.emit('updatePlayers',players)
  console.log(players)

  socket.on('move', (data) => {
    if (players[socket.id]) {
        players[socket.id].x = data.x;
        players[socket.id].y = data.y;
        io.emit('updatePlayers', players); // Send updated player data to all clients
    }
});

  socket.on('disconnect', () => {
    console.log('user disconnected');
    delete players[socket.id];
        io.emit('updatePlayers', players);
  })
});


server.listen(port, () => {

  console.log(`Example app listening on port ${port}`)
})

console.log("server loaded")
