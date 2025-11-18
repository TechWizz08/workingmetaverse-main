class Sprite {
  constructor({ position, velocity, image, frames = { max: 1 } ,sprites}) {
    this.position = position
    this.image = image
    this.frames = {...frames,val:0,elapsed:0}
    this.moving=false
    this.sprites=sprites
    
    const setDimensions = () => {
      this.width = this.image.width / this.frames.max
      this.height = this.image.height
    }
    
    if (this.image.complete && this.image.naturalWidth !== 0) {
      setDimensions()
    } else {
      this.image.onload = () => {
        setDimensions()
      }
    }
  }
  draw() {
    c.drawImage(
      this.image,
      this.frames.val*this.width,
      0,
      this.image.width / this.frames.max,
      this.image.height,
      this.position.x,
      this.position.y,
      this.image.width / this.frames.max,
      this.image.height
    )
    if(!this.moving) return
    if(this.frames.max >1){
      this.frames.elapsed++
    }
    if(this.frames.elapsed%10==0){

      if(this.frames.val<this.frames.max-1) this.frames.val++
      else this.frames.val=0
    }
  }
}
class Boundary {
  static width = 8*5
  static height = 8*5
  constructor({ position }) {
    this.position = position
    this.width = 8*5
    this.height = 8*5
  }
  draw() {
    c.fillStyle = "rgba(255, 0, 0, 0)"
    c.fillRect(this.position.x, this.position.y, this.width, this.height)
  }
}




