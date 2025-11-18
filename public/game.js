let canvas = document.querySelector('canvas')
const c = canvas.getContext('2d')
let myId = null
const socket =io()



// canvas.width = window.innerWidth
// canvas.height = window.innerHeight
canvas.width = 2560  // Standard 2K resolution width
canvas.height = 1440 // Standard 2K resolution height

const bgimg = new Image();
const playerdown = new Image();
const playerup = new Image();
const playerright = new Image();
const playerleft = new Image();
bgimg.src = './img/FInaalOffice.png'; // path is relative to public/
playerdown.src = './Sprites/playerDown.png';
playerup.src= './Sprites/playerUp.png';
playerleft.src='./Sprites/playerLeft.png';
playerright.src='./Sprites/playerRight.png';


let collisionsMap = []

for (let i = 0; i < collisions.length; i += 113) {
  collisionsMap.push(collisions.slice(i, i + 113));
}

const players ={}

socket.on('updatePlayers', (backendPlayers)=>{
  const activeIds = new Set(Object.keys(backendPlayers))

  for (const id in backendPlayers){
    if ((socket.id && id === socket.id) || (myId && id === myId)) {
      continue
    }

    const backendPlayer= backendPlayers[id];
    if(!players[id]){
      const worldX = backendPlayer.x ?? 1200
      const worldY = backendPlayer.y ?? 700

      players[id] = new Sprite({
        position: {
          x:  worldX,
          y:  worldY
        },
        image: playerdown,
        frames: { max: 4 },
        sprites: {
          up: playerup,
          down: playerdown,
          right: playerright,
          left: playerleft
        }
      })
      // store world position separately (server coordinates)
      players[id].world = {
        x: worldX,
        y: worldY
      }
      
    } else {
      // update existing remote player's world position (do NOT overwrite screen-center)
      const prevX = players[id].world.x
      const prevY = players[id].world.y
      const nextX = backendPlayer.x ?? prevX
      const nextY = backendPlayer.y ?? prevY
      const dx = nextX - prevX
      const dy = nextY - prevY

      players[id].world.x = nextX
      players[id].world.y = nextY
      players[id].moving = dx !== 0 || dy !== 0

      if (players[id].moving) {
        if (Math.abs(dx) > Math.abs(dy)) {
          players[id].image = dx > 0 ? players[id].sprites.right : players[id].sprites.left
        } else if (Math.abs(dy) > 0) {
          players[id].image = dy > 0 ? players[id].sprites.down : players[id].sprites.up
        }
      }
    }
    // console.log("players are ",players[id])
  }

  for (const id in players) {
    if (!activeIds.has(id)) {
      delete players[id]
    }
  }
})
  

const player = new Sprite({
  position: {
    x: 1200,
    y: 700
  },
  image: playerdown,
  frames: {
    max: 4
  },
  sprites:{
    up:playerup,
    down:playerdown,
    right:playerright,
    left:playerleft
  }
})

const offset={
  x:-1000,
  y:-2500

}

const background = new Sprite({
  position: {
    x: offset.x,
    y: offset.y
  },
  image: bgimg
})
let lastkey = ''

const keys = {
  w: {
    pressed: false
  },
  a: {
    pressed: false
  },
  s: {
    pressed: false
  },
  d: {
    pressed: false
  }
}
const handleKeyDown = (e) => {

  switch (e.key) {
    case 'w':
      keys.w.pressed = true
      lastkey = 'w'
      break
    case 'd':
      keys.d.pressed = true
      lastkey = 'd'

      break
    case 'a':
      keys.a.pressed = true
      lastkey = 'a'

      break
    case 's':
      keys.s.pressed = true
      lastkey = 's'
      break
  }
};
const handleKeyUp = (e) => {
  switch (e.key) {
    case 'w':
      keys.w.pressed = false
      break
    case 'd':
      keys.d.pressed = false
      break
    case 'a':
      keys.a.pressed = false
      break
    case 's': 
      keys.s.pressed = false
      break
  }
};

window.addEventListener('keydown', handleKeyDown);
window.addEventListener('keyup', handleKeyUp);

const boundaries = []

collisionsMap.forEach((row, i) => {
  row.forEach((symbol, j) => {
    if (symbol === 6976)
      boundaries.push(
        new Boundary({
          position: {
            x: j * Boundary.width +offset.x,
            y: i * Boundary.height+ offset.y
          }
        })
      )
  })
})


function rectangularCollision({ rectangle1, rectangle2 }) {
  // Add safety checks
  if (!rectangle1?.position || !rectangle2?.position) return false
  if (!rectangle1?.width || !rectangle2?.width) return false
  if (!rectangle1?.height || !rectangle2?.height) return false

  return (
    rectangle1.position.x + rectangle1.width >= rectangle2.position.x &&
    rectangle1.position.x <= rectangle2.position.x + rectangle2.width &&
    rectangle1.position.y <= rectangle2.position.y + rectangle2.height &&
    rectangle1.position.y + rectangle1.height >= rectangle2.position.y
  )
}
function sendMovement() {
  const worldX = player.position.x - background.position.x
  const worldY = player.position.y - background.position.y

  if (!myId && socket.id) {
    myId = socket.id
  }

  socket.emit('move', {
    x: worldX,
    y: worldY
  })
}

socket.on('connect', () => {
  myId = socket.id
  sendMovement()
})


const movables = [...boundaries, background]

function translateWorld(deltaX, deltaY) {
  movables.forEach((movable) => {
    movable.position.x += deltaX
    movable.position.y += deltaY
  })
}

function animate() {
  window.requestAnimationFrame(animate)
  // console.log("animate")
  background.draw()
  for (const id in players) {
    if (id === myId) continue; // skip self
    const remote = players[id];
    remote.position.x = remote.world.x + background.position.x;
    remote.position.y = remote.world.y + background.position.y;
    remote.draw();
  }
    
  player.draw();
  
  boundaries.forEach(boundary => {
    boundary.draw()
  })
  
  let moving = true
  let movedThisFrame = false
  player.moving=false
  if (keys.w.pressed && lastkey === 'w') {
    player.moving=true
    player.image=playerup

    for (let i = 0; i < boundaries.length; i++) {
      const boundary = boundaries[i]

      if (
        rectangularCollision({
          rectangle1: player,
          rectangle2: {
            ...boundary,
            position: {
              x: boundary.position.x,
              y: boundary.position.y + 3
            }
          }
        })) {
        console.log('collided')
        moving=false
        break
      }
    }


    if(moving) {
      translateWorld(0, 3)
      movedThisFrame = true
    }
  }
  else if (keys.s.pressed && lastkey === 's') {
     player.moving=true
    player.image=playerdown
    for (let i = 0; i < boundaries.length; i++) {
      const boundary = boundaries[i]

      if (
        rectangularCollision({
          rectangle1: player,
          rectangle2: {
            ...boundary,
            position: {
              x: boundary.position.x,
              y: boundary.position.y - 3
            }
          }
        })) {
        moving=false
        break
      }
    }
      if(moving) {
        translateWorld(0, -3)
        movedThisFrame = true
      }
  }
  else if (keys.a.pressed && lastkey === 'a') {
     player.moving=true
     player.image=playerleft
    for (let i = 0; i < boundaries.length; i++) {
      const boundary = boundaries[i]

      if (
        rectangularCollision({
          rectangle1: player,
          rectangle2: {
            ...boundary,
            position: {
              x: boundary.position.x +3,
              y: boundary.position.y 
            }
          }
        })) {
      moving=false
        break
      }
    }
    if(moving) {
      translateWorld(3, 0)
      movedThisFrame = true
    }
  }
  else if (keys.d.pressed && lastkey === 'd') {
     player.moving=true
     player.image=playerright
    for (let i = 0; i < boundaries.length; i++) {
      const boundary = boundaries[i]

      if (
        rectangularCollision({
          rectangle1: player,
          rectangle2: {
            ...boundary,
            position: {
              x: boundary.position.x -3,
              y: boundary.position.y 
            }
          }
        })) {
        moving=false
        break
      }
    }
    if(moving) {
      translateWorld(-3, 0)
      movedThisFrame = true
    }
  }

  if (movedThisFrame) {
    sendMovement()
  }


}

animate()