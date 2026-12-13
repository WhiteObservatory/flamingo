import { Scene, OrthographicCamera, BoxGeometry, Mesh, MeshBasicMaterial } from 'three'
import { SVGRenderer } from 'three/addons/renderers/SVGRenderer.js'

const renderer=new SVGRenderer()
renderer.setSize(300,300)
const camera=new OrthographicCamera(-5.4,5.4,5.4,-5.4,0.1,100)
camera.position.set(0,7,14)
camera.lookAt(0,0,0)
const unit=new BoxGeometry(.93,.93,.93)
const colors=getComputedStyle(document.documentElement)
const faces=[500,500,200,200,300,300].map(i=>new MeshBasicMaterial({
  color:colors.getPropertyValue('--fl-coral-'+i).trim()
}))
export function render(target,n,angle){
  const scene=new Scene()
  scene.rotation.y=angle*Math.PI/180
  const d=(n-1)/2
  for(let x=0;x<n;x++)for(let y=0;y<n;y++)for(let z=0;z<n;z++){
    const cube=new Mesh(unit,faces)
    cube.position.set(x-d,y-d,z-d)
    scene.add(cube)
  }
  renderer.render(scene,camera)
  target.replaceChildren(renderer.domElement)
}
